import { benchmark } from "../src/index";

// A simple JSON parse benchmark
benchmark("BenchmarkJSONParse", (b) => {
  const jsonStr =
    '{"name":"bunutils","version":"1.0.0","description":"utilities for bun","license":"MIT"}';

  b.resetTimer();
  for (let i = 0; i < b.N; i++) {
    JSON.parse(jsonStr);
  }
});

// A benchmark that measures throughput (bytes/sec)
benchmark("BenchmarkJSONStringify", (b) => {
  const obj = {
    name: "bunutils",
    version: "1.0.0",
    description: "utilities for bun",
    license: "MIT",
    tags: ["bun", "benchmark", "utility", "rapid", "golang-style"],
    active: true,
    stars: 42,
  };

  const serialized = JSON.stringify(obj);
  b.setBytes(serialized.length); // Track throughput

  b.resetTimer();
  for (let i = 0; i < b.N; i++) {
    JSON.stringify(obj);
  }
});

// A benchmark that reports allocations and object creation
benchmark("BenchmarkArrayCreation", (b) => {
  b.reportAllocs(); // Enable memory tracking for this benchmark

  b.resetTimer();
  for (let i = 0; i < b.N; i++) {
    const arr = new Array(100);
    for (let j = 0; j < 100; j++) {
      arr[j] = { index: j, name: `item-${j}` };
    }
  }
});

// Execute the benchmark runner
benchmark.run();
