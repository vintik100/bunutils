import os from "node:os";
import type { BenchmarkResult } from "./types";

// Get CPU count to display next to the benchmark name, mimicking Go's -GOMAXPROCS suffix
const cpuCount = os.cpus?.()?.length || navigator.hardwareConcurrency || 1;

/**
 * Prints the header line for the benchmark results table.
 */
export function printResultsHeader(showMem: boolean): void {
  const cpuInfo = os.cpus?.()?.[0]?.model || "Unknown CPU";
  console.log(`goos: ${os.platform()}`);
  console.log(`goarch: ${os.arch()}`);
  console.log(`cpu: ${cpuInfo}`);

  // Clean header matching Go's style
  let header = `${"Benchmark".padEnd(25)} ${"Iterations".padStart(8)} ${"Speed".padStart(11)}`;
  if (showMem) {
    header += ` ${"Bytes/Op".padStart(10)} ${"Allocs/Op".padStart(12)}`;
  }
  console.log(header);
}

/**
 * Formats and prints a single benchmark result.
 */
export function printResult(result: BenchmarkResult): void {
  const nameWithCpu = `${result.name}-${cpuCount}`;
  const nameCol = nameWithCpu.padEnd(25);
  const iterCol = result.iterations.toString().padStart(8);

  // Format speed (ns/op)
  let speedVal: string;
  if (result.timePerOpNs < 1) {
    speedVal = `${result.timePerOpNs.toFixed(3)} ns/op`;
  } else if (result.timePerOpNs < 10) {
    speedVal = `${result.timePerOpNs.toFixed(2)} ns/op`;
  } else if (result.timePerOpNs < 100) {
    speedVal = `${result.timePerOpNs.toFixed(1)} ns/op`;
  } else {
    speedVal = `${Math.round(result.timePerOpNs)} ns/op`;
  }

  let speedCol = speedVal.padStart(11);
  if (result.mbPerSec !== undefined) {
    speedCol += `  ${result.mbPerSec.toFixed(1).padStart(5)} MB/s`;
  }

  let line = `${nameCol} ${iterCol} ${speedCol}`;

  // Format allocations if tracked
  if (
    result.allocBytesPerOp !== undefined &&
    result.allocsPerOp !== undefined
  ) {
    const bytesCol = `${Math.round(result.allocBytesPerOp)} B/op`.padStart(10);
    const allocsCol = `${Math.round(result.allocsPerOp)} allocs/op`.padStart(
      12,
    );
    line += ` ${bytesCol} ${allocsCol}`;
  }

  console.log(line);
}
