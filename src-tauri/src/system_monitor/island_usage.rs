//! The island's own resource use: its process, its WebView2 processes and its plugins,
//! for Settings → Advanced. Sampled only while that page asks, so it costs nothing otherwise.

use std::{
    collections::{HashMap, HashSet},
    sync::{Mutex, OnceLock, PoisonError},
    thread,
    time::{Duration, Instant},
};
use serde::Serialize;
use sysinfo::{Pid, ProcessRefreshKind, ProcessesToUpdate, System};
use crate::{plugin_host, win32::process_memory::private_working_set};

const WEBVIEW_IMAGE: &str = "msedgewebview2.exe";
/// A processor figure covers the time since the sample before it. Older than this, that sample
/// is no longer "right now", so a new starting point is taken first.
const STALE_AFTER: Duration = Duration::from_secs(5);
/// How long a new starting point is measured over.
const PRIME_FOR: Duration = Duration::from_millis(500);

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct IslandUsage {
    /// Processes counted: the island, its web view processes and its plugins.
    pub process_count: usize,
    /// Private working set of all of them together, the figure Task Manager shows per process.
    pub memory_bytes: u64,
    /// Share of the whole CPU (all cores) in 0 to 100, over the time since the previous read, or
    /// over a short wait when there is no recent one.
    pub cpu_percent: f32,
}

/// What deciding whose a process is needs to know about it.
pub(super) struct Candidate {
    pub id: u32,
    pub parent: u32,
    pub started: u64,
    pub is_webview: bool,
}

/// The processes that make up the island: `root`, the web view processes below it, and each
/// plugin below it with everything that plugin started. Other programs the island launched (a
/// browser for a link, a player for a shelf file) are its children too, but not its cost. A
/// child that started before its parent only carries a reused parent id.
pub(super) fn own_ids(processes: &[Candidate], root: u32, plugins: &HashSet<u32>) -> HashSet<u32> {
    let mut children: HashMap<u32, Vec<&Candidate>> = HashMap::new();
    for process in processes {
        children.entry(process.parent).or_default().push(process);
    }
    let started: HashMap<u32, u64> = processes.iter().map(|process| (process.id, process.started)).collect();
    let mut found = HashSet::from([root]);
    let mut pending = vec![(root, false)];
    while let Some((id, in_plugin)) = pending.pop() {
        let parent_started = started.get(&id).copied().unwrap_or(0);
        for child in children.get(&id).into_iter().flatten() {
            let plugin = in_plugin || plugins.contains(&child.id);
            if (plugin || child.is_webview) && child.started >= parent_started && found.insert(child.id) {
                pending.push((child.id, plugin));
            }
        }
    }
    found
}

/// A process's CPU is a share of one core; the whole machine's share is that over the core count.
pub(super) fn machine_cpu_percent(per_core_total: f32, cores: usize) -> f32 {
    (per_core_total / cores.max(1) as f32).clamp(0.0, 100.0)
}

#[derive(Default)]
struct Sampler {
    system: System,
    /// The processes whose processor time has a recent starting point.
    measured: HashSet<u32>,
    at: Option<Instant>,
}

static SAMPLER: OnceLock<Mutex<Sampler>> = OnceLock::new();

pub fn read() -> IslandUsage {
    let sampler = SAMPLER.get_or_init(Mutex::default);
    let mut sampler = sampler.lock().unwrap_or_else(PoisonError::into_inner);
    let Sampler { system, measured, at } = &mut *sampler;
    // Only the list first: reading every process on the PC in full each time would itself show
    // up in the processor figure below.
    system.refresh_processes_specifics(ProcessesToUpdate::All, true, ProcessRefreshKind::nothing());
    let candidates: Vec<Candidate> = system
        .processes()
        .iter()
        .filter_map(|(id, process)| {
            Some(Candidate {
                id: id.as_u32(),
                parent: process.parent()?.as_u32(),
                started: process.start_time(),
                is_webview: process.name().eq_ignore_ascii_case(WEBVIEW_IMAGE),
            })
        })
        .collect();
    let ours = own_ids(&candidates, std::process::id(), &plugin_host::running_process_ids());
    let pids: Vec<Pid> = ours.iter().map(|id| Pid::from_u32(*id)).collect();
    if at.is_none_or(|at| at.elapsed() > STALE_AFTER) {
        // A process's first processor reading is its average since it started, not its use now.
        system.refresh_processes_specifics(ProcessesToUpdate::Some(&pids), false, ProcessRefreshKind::nothing().with_cpu());
        thread::sleep(PRIME_FOR);
        measured.clone_from(&ours);
    }
    system.refresh_processes_specifics(
        ProcessesToUpdate::Some(&pids),
        false,
        ProcessRefreshKind::nothing().with_cpu().with_memory(),
    );
    let (mut count, mut memory, mut cpu) = (0usize, 0u64, 0f32);
    for id in &ours {
        if let Some(process) = system.process(Pid::from_u32(*id)) {
            count += 1;
            // Not `process.memory()`: that is the working set, which counts the pages the WebView2
            // processes share once in each of them. It is the fallback for a process Windows
            // will not report on.
            memory = memory.saturating_add(private_working_set(*id).unwrap_or_else(|| process.memory()));
            // A process seen for the first time is left out until the next read.
            if measured.contains(id) {
                cpu += process.cpu_usage();
            }
        }
    }
    *measured = ours;
    *at = Some(Instant::now());
    let cores = thread::available_parallelism().map_or(1, |cores| cores.get());
    IslandUsage { process_count: count, memory_bytes: memory, cpu_percent: machine_cpu_percent(cpu, cores) }
}

#[cfg(test)]
mod tests {
    use super::{machine_cpu_percent, own_ids, Candidate};
    use std::collections::HashSet;

    fn process(id: u32, parent: u32, started: u64, is_webview: bool) -> Candidate {
        Candidate { id, parent, started, is_webview }
    }

    fn sorted(ids: HashSet<u32>) -> Vec<u32> {
        let mut ids: Vec<u32> = ids.into_iter().collect();
        ids.sort_unstable();
        ids
    }

    #[test]
    fn only_web_views_and_plugins_count_besides_the_island() {
        // 10 is the island; 11 and 12 are web views; 13 is a plugin and 14 its helper;
        // 15 is a browser the island opened, with a web view of its own (16).
        let processes = [
            process(10, 1, 100, false),
            process(11, 10, 101, true),
            process(12, 11, 102, true),
            process(13, 10, 103, false),
            process(14, 13, 104, false),
            process(15, 10, 105, false),
            process(16, 15, 106, true),
            process(20, 1, 107, true),
        ];
        let ids = own_ids(&processes, 10, &HashSet::from([13]));
        assert_eq!(sorted(ids), vec![10, 11, 12, 13, 14]);
    }

    #[test]
    fn a_reused_parent_id_is_not_a_child() {
        let processes = [process(10, 1, 100, false), process(11, 10, 50, true)];
        assert_eq!(sorted(own_ids(&processes, 10, &HashSet::new())), vec![10]);
    }

    #[test]
    fn a_parent_loop_does_not_hang() {
        let processes = [process(1, 2, 5, true), process(2, 1, 5, true)];
        assert_eq!(own_ids(&processes, 1, &HashSet::new()).len(), 2);
    }

    #[test]
    fn cpu_is_a_share_of_the_whole_machine() {
        assert_eq!(machine_cpu_percent(200.0, 8), 25.0);
        assert_eq!(machine_cpu_percent(900.0, 8), 100.0, "never above the whole");
        assert_eq!(machine_cpu_percent(5.0, 0), 5.0);
    }
}
