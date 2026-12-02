//! The island's own resource use: its process and the processes it started (the WebView2 ones),
//! for Settings → Advanced. Sampled only while that page asks, so it costs nothing otherwise.

use std::{
    collections::{HashMap, HashSet},
    sync::{Mutex, OnceLock, PoisonError},
};
use serde::Serialize;
use sysinfo::{Pid, ProcessRefreshKind, ProcessesToUpdate, System};
use crate::win32::process_memory::private_working_set;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct IslandUsage {
    /// Processes counted: the island and everything below it.
    pub process_count: usize,
    /// Private working set of all of them together, the figure Task Manager shows per process.
    pub memory_bytes: u64,
    /// Share of the whole CPU (all cores) in 0 to 100; 0 on the first read, which has nothing to compare with.
    pub cpu_percent: f32,
}

/// `root` and every process below it, given (process, parent) pairs.
pub(super) fn tree_ids(pairs: &[(u32, u32)], root: u32) -> HashSet<u32> {
    let mut children: HashMap<u32, Vec<u32>> = HashMap::new();
    for (id, parent) in pairs {
        children.entry(*parent).or_default().push(*id);
    }
    let mut found = HashSet::from([root]);
    let mut pending = vec![root];
    while let Some(id) = pending.pop() {
        for child in children.get(&id).into_iter().flatten() {
            if found.insert(*child) {
                pending.push(*child);
            }
        }
    }
    found
}

/// A process's CPU is a share of one core; the whole machine's share is that over the core count.
pub(super) fn machine_cpu_percent(per_core_total: f32, cores: usize) -> f32 {
    (per_core_total / cores.max(1) as f32).clamp(0.0, 100.0)
}

static SAMPLER: OnceLock<Mutex<System>> = OnceLock::new();

pub fn read() -> IslandUsage {
    let sampler = SAMPLER.get_or_init(|| Mutex::new(System::new()));
    let mut system = sampler.lock().unwrap_or_else(PoisonError::into_inner);
    system.refresh_processes_specifics(
        ProcessesToUpdate::All,
        true,
        ProcessRefreshKind::nothing().with_cpu().with_memory(),
    );
    let pairs: Vec<(u32, u32)> = system
        .processes()
        .iter()
        .filter_map(|(id, process)| Some((id.as_u32(), process.parent()?.as_u32())))
        .collect();
    let ours = tree_ids(&pairs, std::process::id());
    let (mut count, mut memory, mut cpu) = (0usize, 0u64, 0f32);
    for id in &ours {
        if let Some(process) = system.process(Pid::from_u32(*id)) {
            count += 1;
            // Not `process.memory()`: that is the working set, which counts the pages the WebView2
            // processes share once in each of them. It is the fallback for a process Windows
            // will not report on.
            memory = memory.saturating_add(private_working_set(*id).unwrap_or_else(|| process.memory()));
            cpu += process.cpu_usage();
        }
    }
    let cores = std::thread::available_parallelism().map_or(1, |cores| cores.get());
    IslandUsage { process_count: count, memory_bytes: memory, cpu_percent: machine_cpu_percent(cpu, cores) }
}

#[cfg(test)]
mod tests {
    use super::{machine_cpu_percent, tree_ids};

    #[test]
    fn the_tree_holds_the_root_and_everything_below_it() {
        // 10 is the island; 11 and 12 are its WebView2 processes; 13 is a child of 11; 20 is unrelated.
        let pairs = [(11, 10), (12, 10), (13, 11), (20, 1), (10, 1)];
        let mut ids: Vec<u32> = tree_ids(&pairs, 10).into_iter().collect();
        ids.sort_unstable();
        assert_eq!(ids, vec![10, 11, 12, 13]);
        assert_eq!(tree_ids(&pairs, 99).len(), 1, "a root with no children is alone");
    }

    #[test]
    fn a_parent_loop_does_not_hang() {
        assert_eq!(tree_ids(&[(1, 2), (2, 1)], 1).len(), 2);
    }

    #[test]
    fn cpu_is_a_share_of_the_whole_machine() {
        assert_eq!(machine_cpu_percent(200.0, 8), 25.0);
        assert_eq!(machine_cpu_percent(900.0, 8), 100.0, "never above the whole");
        assert_eq!(machine_cpu_percent(5.0, 0), 5.0);
    }
}
