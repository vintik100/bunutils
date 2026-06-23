import type { B } from "./b";

export interface BenchmarkResult {
  name: string;
  iterations: number;
  totalTimeNs: number;
  timePerOpNs: number;
  bytesPerOp?: number;
  mbPerSec?: number;
  allocsPerOp?: number;
  allocBytesPerOp?: number;
}

export type BenchmarkFn = (b: B) => void | Promise<void>;

export interface BenchmarkOptions {
  benchTimeMs?: number; // target benchmark duration, default 1000ms
  benchMem?: boolean; // track memory allocations
  filterPattern?: string; // regex pattern to filter benchmarks by name
}

export interface RegisteredBenchmark {
  name: string;
  fn: BenchmarkFn;
}
