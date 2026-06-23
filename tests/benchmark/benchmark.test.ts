import { describe, expect, test } from "bun:test";
import { B } from "../../src/benchmark/b";
import { parseCliArgs, parseDuration } from "../../src/benchmark/cli";
import { runSingleBenchmark } from "../../src/benchmark/runner";

describe("Benchmark CLI parsing", () => {
  test("parseDuration", () => {
    expect(parseDuration("1s")).toBe(1000);
    expect(parseDuration("500ms")).toBe(500);
    expect(parseDuration("250us")).toBe(0.25);
    expect(parseDuration("100ns")).toBe(0.0001);
    expect(parseDuration("invalid")).toBe(1000);
  });

  test("parseCliArgs", () => {
    const originalArgs = [...process.argv];
    process.argv = [
      "bun",
      "test",
      "-bench=JSON",
      "-benchtime=500ms",
      "-benchmem",
    ];

    const options = parseCliArgs();
    expect(options.filterPattern).toBe("JSON");
    expect(options.benchTimeMs).toBe(500);
    expect(options.benchMem).toBe(true);

    process.argv = originalArgs;
  });
});

describe("B Class", () => {
  test("timer operations", () => {
    const b = new B("test");
    b.N = 100;
    b.startTimer();

    // Busy loop to simulate some duration (at least 1ms)
    const start = Bun.nanoseconds();
    while (Bun.nanoseconds() - start < 1_000_000) {}

    b.stopTimer();
    const res = b.getResults();
    expect(res.iterations).toBe(100);
    expect(res.totalTimeNs).toBeGreaterThan(0);
    expect(res.timePerOpNs).toBe(res.totalTimeNs / 100);
  });

  test("resetTimer", () => {
    const b = new B("test");
    b.N = 10;
    b.startTimer();
    const start = Bun.nanoseconds();
    while (Bun.nanoseconds() - start < 2_000_000) {}
    b.resetTimer();

    // Timer should still be running, let's stop it immediately
    b.stopTimer();
    const res = b.getResults();
    // The duration measured should only be from resetTimer() to stopTimer() (very short, < 1ms)
    expect(res.totalTimeNs).toBeLessThan(1_000_000);
  });

  test("setBytes and throughput", () => {
    const b = new B("test");
    b.N = 1000;
    b.setBytes(1024); // 1KB per op
    b.startTimer();
    const start = Bun.nanoseconds();
    while (Bun.nanoseconds() - start < 1_000_000) {} // 1ms
    b.stopTimer();
    const res = b.getResults();
    expect(res.bytesPerOp).toBe(1024);
    expect(res.mbPerSec).toBeDefined();
    expect(res.mbPerSec!).toBeGreaterThan(0);
  });

  test("reportAllocs tracking", () => {
    const b = new B("test");
    b.N = 10;
    b.reportAllocs();
    b.startTimer();

    // Allocate some objects
    const arr: any[] = [];
    for (let i = 0; i < 1000; i++) {
      arr.push({ val: i });
    }

    b.stopTimer();
    const res = b.getResults();
    expect(res.allocsPerOp).toBeDefined();
    expect(res.allocBytesPerOp).toBeDefined();
  });
});

describe("Runner dynamic scaling", () => {
  test("scales N to meet target duration", async () => {
    let callCount = 0;
    const res = await runSingleBenchmark(
      "BenchmarkFast",
      (b) => {
        for (let i = 0; i < b.N; i++) {
          callCount++;
        }
      },
      { benchTimeMs: 10 }, // 10ms target for fast test execution
    );

    expect(res.iterations).toBeGreaterThan(1);
    expect(res.totalTimeNs).toBeGreaterThan(0);
    expect(callCount).toBeGreaterThan(1);
  });

  test("runs async benchmarks", async () => {
    const res = await runSingleBenchmark(
      "BenchmarkAsync",
      async (b) => {
        // We do a tiny async task
        for (let i = 0; i < b.N; i++) {
          await Promise.resolve();
        }
      },
      { benchTimeMs: 5 },
    );

    expect(res.iterations).toBeGreaterThanOrEqual(1);
    expect(res.totalTimeNs).toBeGreaterThan(0);
  });
});
