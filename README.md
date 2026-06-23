# bunutils ⚡

A high-performance collection of modular utilities for the Bun runtime. Built for speed, minimalism, and TypeScript first-class support.

Currently, it features a **Go-style benchmarking library** to easily run, measure, and analyze performance with dynamic scaling and memory tracking.

---

## Features

- 🏎️ **Dynamic Scaling:** Automatically adjusts the number of iterations ($N$) to meet a target duration (like Go's testing runner).
- 💾 **Memory Allocation Tracking:** Measures bytes/op and allocations/op using Bun's internal heap statistics.
- 📊 **Throughput Reporting:** Track MB/s by setting processed bytes per operation.
- 🛠️ **Go-Style CLI Flags:** Supports standard CLI options like `-bench`, `-benchtime`, and `-benchmem`.
- 💻 **TypeScript First:** Complete type definitions out of the box.

---

## Installation

Install using Bun:

```bash
bun add bunutils
```

Or NPM / Yarn / PNPM:

```bash
npm install bunutils
```

---

## Quick Start (Benchmarking)

Create an `examples/demo.ts` file:

```typescript
import { benchmark } from "bunutils/benchmark";

// 1. A simple JSON parse benchmark
benchmark("BenchmarkJSONParse", (b) => {
  const jsonStr = '{"ok":true}';
  b.resetTimer();
  for (let i = 0; i < b.N; i++) {
    JSON.parse(jsonStr);
  }
});

// 2. A benchmark measuring throughput (MB/s)
benchmark("BenchmarkStringify", (b) => {
  const obj = { name: "bunutils", active: true };
  const serialized = JSON.stringify(obj);
  
  b.setBytes(serialized.length); // Track throughput
  b.resetTimer();
  for (let i = 0; i < b.N; i++) {
    JSON.stringify(obj);
  }
});

// 3. A benchmark reporting memory allocations (B/op, allocs/op)
benchmark("BenchmarkArrayCreation", (b) => {
  b.reportAllocs(); // Enable memory tracking
  b.resetTimer();
  for (let i = 0; i < b.N; i++) {
    const arr = new Array(100);
    for (let j = 0; j < 100; j++) {
      arr[j] = { index: j };
    }
  }
});

// Run all registered benchmarks
benchmark.run();
```

Run it using Bun:

```bash
bun run examples/demo.ts
```

Output:

```text
goos: linux
goarch: x64
cpu: AMD Ryzen 5 5600X 6-Core Processor
Benchmark                 Iterations       Speed
BenchmarkJSONParse-12      5000000   148 ns/op
BenchmarkStringify-12      5000000   172 ns/op   954.6 MB/s
BenchmarkArrayCreation-12  2000000   584 ns/op      2 B/op   0 allocs/op
```

---

## CLI Flags

You can control the benchmark execution via standard CLI flags:

| Flag | Type | Description | Example |
| :--- | :--- | :--- | :--- |
| `-bench` / `--bench` | `string` | Regex pattern to filter which benchmarks to run. | `bun run demo.ts -bench=JSON` |
| `-benchtime` / `--benchtime` | `duration` | Target duration for benchmarks (default: `1s`). | `bun run demo.ts -benchtime=500ms` |
| `-benchmem` / `--benchmem` | `boolean` | Enable memory allocation tracking globally. | `bun run demo.ts -benchmem` |

> [!NOTE]
> Supported durations for `-benchtime` are `s` (seconds), `ms` (milliseconds), `us` (microseconds), and `ns` (nanoseconds).

---

## API Reference

### `benchmark(name: string, fn: (b: B) => void | Promise<void>): void`
Registers a benchmark function. The runner will call this function multiple times with increasing values of `b.N` until the benchmark runs for at least the target `-benchtime`.

### `benchmark.run(options?: BenchmarkOptions): Promise<BenchmarkResult[]>`
Runs all registered benchmarks. If `options` are passed, they override CLI flags.

### Class `B` (Benchmark Context)
An instance of this class is passed to every benchmark function:
* **`b.N`**: The number of iterations to perform in the loop.
* **`b.resetTimer()`**: Resets the timer and memory allocation counters. Useful to discard setup time.
* **`b.stopTimer()`**: Stops timing. Useful to pause during expensive setup inside the iteration loop.
* **`b.startTimer()`**: Resumes timing.
* **`b.setBytes(bytes: number)`**: Sets the number of bytes processed per op. Enables `MB/s` throughput reporting.
* **`b.reportAllocs()`**: Enables memory allocation tracking (`B/op` and `allocs/op`).

---

## Quality Tooling

The repository is pre-configured with:
- **TypeScript** for full type-safety.
- **Biome** for lightning-fast formatting and linting.
- **GitHub Actions** for CI pipeline execution.

To lint or format code:
```bash
bun run lint
bun run format
```

---

## License

[MIT](LICENSE)
