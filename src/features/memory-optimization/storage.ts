import { readJson, writeJson } from "../../lib/storage.ts";
import { normalizeMemoryOptimization } from "./model.ts";

export const MEMORY_OPTIMIZATION_KEY = "skerry-memory-optimization";

export const loadMemoryOptimization = () => normalizeMemoryOptimization(readJson(MEMORY_OPTIMIZATION_KEY));
export const saveMemoryOptimization = (enabled: boolean) => writeJson(MEMORY_OPTIMIZATION_KEY, enabled);
