//! Memory of a process counted the way Task Manager counts it.

use std::{mem::size_of, ptr::addr_of_mut};

use windows::Win32::System::ProcessStatus::{
    GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS, PROCESS_MEMORY_COUNTERS_EX2,
};

use super::process::open_for_limited_query;

/// Private working set of `process_id` in bytes: the memory that process alone holds in RAM,
/// without the pages it shares with other processes (system libraries, the browser engine's
/// shared memory). It is the figure in Task Manager's Memory column. The plain working set counts
/// the shared pages in every process that maps them, so a sum over several WebView2 processes
/// comes out far above Task Manager. `None` when the process cannot be opened or read.
pub(crate) fn private_working_set(process_id: u32) -> Option<u64> {
    let process = open_for_limited_query(process_id)?;
    let size = size_of::<PROCESS_MEMORY_COUNTERS_EX2>() as u32;
    let mut counters = PROCESS_MEMORY_COUNTERS_EX2 { cb: size, ..Default::default() };
    // SAFETY: `process.0` is a live handle opened with PROCESS_QUERY_LIMITED_INFORMATION;
    // PROCESS_MEMORY_COUNTERS_EX2 begins with the PROCESS_MEMORY_COUNTERS fields, so the pointer
    // is valid for `size` bytes, which is what the call is told it may write.
    unsafe { GetProcessMemoryInfo(process.0, addr_of_mut!(counters).cast::<PROCESS_MEMORY_COUNTERS>(), size) }.ok()?;
    Some(counters.PrivateWorkingSetSize as u64)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_current_process_holds_some_private_memory() {
        assert!(private_working_set(std::process::id()).is_some_and(|bytes| bytes > 0));
    }

    #[test]
    fn a_missing_process_has_no_reading() {
        assert_eq!(private_working_set(u32::MAX), None);
    }
}
