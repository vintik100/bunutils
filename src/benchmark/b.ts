import { heapStats } from "bun:jsc";
import type { BenchmarkResult } from "./types";

export class B {
  readonly name: string;
  N: number = 0;

  private startTime: number = 0;
  private duration: number = 0;
  private timerRunning: boolean = false;

  private bytes: number = 0;
  private trackAllocs: boolean = false;

  private startAllocBytes: number = 0;
  private totalAllocBytes: number = 0;
  private startAllocCount: number = 0;
  private totalAllocCount: number = 0;

  constructor(name: string) {
    this.name = name;
  }

  /**
   * Resets the timer and the allocation counters.
   * This is useful to exclude setup time from the benchmark results.
   */
  resetTimer(): void {
    if (this.timerRunning) {
      this.startTime = Bun.nanoseconds();
    }
    this.duration = 0;
    this.totalAllocBytes = 0;
    this.totalAllocCount = 0;
    if (this.trackAllocs) {
      this.snapshotAllocs();
    }
  }

  /**
   * Starts timing a test.
   * This is called automatically before the benchmark runs, but can also be used
   * to resume timing after a call to stopTimer.
   */
  startTimer(): void {
    if (!this.timerRunning) {
      this.startTime = Bun.nanoseconds();
      this.timerRunning = true;
      if (this.trackAllocs) {
        this.snapshotAllocs();
      }
    }
  }

  /**
   * Stops timing a test.
   * This can be used to pause the timer while performing expensive setup
   * that you don't want to measure.
   */
  stopTimer(): void {
    if (this.timerRunning) {
      this.duration += Bun.nanoseconds() - this.startTime;
      this.timerRunning = false;
      if (this.trackAllocs) {
        this.accumulateAllocs();
      }
    }
  }

  /**
   * Sets the number of bytes processed per iteration.
   * If set, the benchmark will report throughput in MB/s.
   */
  setBytes(bytes: number): void {
    this.bytes = bytes;
  }

  /**
   * Enables tracking of memory allocations and object counts.
   */
  reportAllocs(): void {
    this.trackAllocs = true;
  }

  private snapshotAllocs(): void {
    try {
      const stats = heapStats();
      this.startAllocBytes = stats.heapSize;
      this.startAllocCount = stats.objectCount || 0;
    } catch {
      // Fallback if bun:jsc is not available
      this.startAllocBytes = 0;
      this.startAllocCount = 0;
    }
  }

  private accumulateAllocs(): void {
    try {
      const stats = heapStats();
      const diffBytes = Math.max(0, stats.heapSize - this.startAllocBytes);
      const diffCount = Math.max(
        0,
        (stats.objectCount || 0) - this.startAllocCount,
      );
      this.totalAllocBytes += diffBytes;
      this.totalAllocCount += diffCount;
    } catch {
      // Fallback
    }
  }

  /**
   * Internal method to calculate and return the final benchmark result.
   */
  getResults(): BenchmarkResult {
    let finalDuration = this.duration;
    if (this.timerRunning) {
      finalDuration += Bun.nanoseconds() - this.startTime;
      if (this.trackAllocs) {
        try {
          const stats = heapStats();
          const diffBytes = Math.max(0, stats.heapSize - this.startAllocBytes);
          const diffCount = Math.max(
            0,
            (stats.objectCount || 0) - this.startAllocCount,
          );
          this.totalAllocBytes += diffBytes;
          this.totalAllocCount += diffCount;
        } catch {
          // Fallback
        }
      }
    }

    const timePerOpNs = this.N > 0 ? finalDuration / this.N : 0;
    const result: BenchmarkResult = {
      name: this.name,
      iterations: this.N,
      totalTimeNs: finalDuration,
      timePerOpNs,
    };

    if (this.bytes > 0 && finalDuration > 0) {
      const durationSeconds = finalDuration / 1e9;
      const totalBytes = this.bytes * this.N;
      result.bytesPerOp = this.bytes;
      result.mbPerSec = totalBytes / durationSeconds / (1024 * 1024);
    }

    if (this.trackAllocs) {
      result.allocBytesPerOp = this.N > 0 ? this.totalAllocBytes / this.N : 0;
      result.allocsPerOp = this.N > 0 ? this.totalAllocCount / this.N : 0;
    }

    return result;
  }
}
