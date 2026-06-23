import { B } from "./b";
import { parseCliArgs } from "./cli";
import { printResult, printResultsHeader } from "./reporter";
import type {
  BenchmarkFn,
  BenchmarkOptions,
  BenchmarkResult,
  RegisteredBenchmark,
} from "./types";

const registeredBenchmarks: RegisteredBenchmark[] = [];

/**
 * Registers a benchmark function.
 *
 * @param name The name of the benchmark.
 * @param fn The benchmark function.
 */
export function benchmark(name: string, fn: BenchmarkFn): void {
  registeredBenchmarks.push({ name, fn });
}

function roundToNiceNumber(n: number): number {
  if (n <= 1) return 1;
  const power = 10 ** Math.floor(Math.log10(n));
  const mult = n / power;
  if (mult < 1.5) return 1 * power;
  if (mult < 3.5) return 2 * power;
  if (mult < 7.5) return 5 * power;
  return 10 * power;
}

/**
 * Runs a single benchmark, scaling N dynamically until target duration is met.
 */
export async function runSingleBenchmark(
  name: string,
  fn: BenchmarkFn,
  options: BenchmarkOptions,
): Promise<BenchmarkResult> {
  const benchTimeMs = options.benchTimeMs ?? 1000;
  const targetNs = benchTimeMs * 1e6;
  const trackMem = options.benchMem ?? false;

  let n = 1;
  let lastResult: BenchmarkResult | null = null;
  const maxRuns = 15;

  for (let run = 0; run < maxRuns; run++) {
    const b = new B(name);
    b.N = n;
    if (trackMem) {
      b.reportAllocs();
    }

    if (trackMem && typeof Bun !== "undefined" && Bun.gc) {
      Bun.gc(true);
    }

    b.startTimer();
    const resultPromise = fn(b);
    if (resultPromise instanceof Promise) {
      await resultPromise;
    }
    b.stopTimer();

    const result = b.getResults();
    lastResult = result;

    // Check if the benchmark enabled allocation tracking programmatically during the run
    const actualTrackMem = trackMem || result.allocsPerOp !== undefined;

    if (result.totalTimeNs >= targetNs || n >= 1e9) {
      // If we need to report allocations but did not track them in this run,
      // perform a final run with tracking enabled.
      if (actualTrackMem && !trackMem) {
        const memB = new B(name);
        memB.N = n;
        memB.reportAllocs();
        if (typeof Bun !== "undefined" && Bun.gc) {
          Bun.gc(true);
        }
        memB.startTimer();
        const p = fn(memB);
        if (p instanceof Promise) {
          await p;
        }
        memB.stopTimer();
        return memB.getResults();
      }
      return result;
    }

    const opNs = result.totalTimeNs / n;
    let nextN: number;
    if (opNs <= 0) {
      nextN = n * 10;
    } else {
      const predictedN = targetNs / opNs;
      nextN = roundToNiceNumber(predictedN);
    }

    // Ensure progress and cap scaling per run to prevent runaway time/memory usage
    nextN = Math.max(nextN, n + 1);
    if (nextN > n * 100) {
      nextN = n * 100;
    }

    n = nextN;
  }

  return lastResult!;
}

/**
 * Runs all registered benchmarks that match the filtering options.
 */
benchmark.run = async (
  options?: BenchmarkOptions,
): Promise<BenchmarkResult[]> => {
  // Parse command line arguments to get default/override options
  const cliOptions = parseCliArgs();
  const mergedOptions: BenchmarkOptions = {
    benchTimeMs: options?.benchTimeMs ?? cliOptions.benchTimeMs,
    benchMem: options?.benchMem ?? cliOptions.benchMem,
    filterPattern: options?.filterPattern ?? cliOptions.filterPattern,
  };

  const filterRegExp = mergedOptions.filterPattern
    ? new RegExp(mergedOptions.filterPattern, "i")
    : null;

  const matchedBenchmarks = registeredBenchmarks.filter((bench) => {
    if (!filterRegExp) return true;
    return filterRegExp.test(bench.name);
  });

  if (matchedBenchmarks.length === 0) {
    console.log("No benchmarks matched the filter pattern.");
    return [];
  }

  printResultsHeader(mergedOptions.benchMem ?? false);

  const results: BenchmarkResult[] = [];
  for (const bench of matchedBenchmarks) {
    // Run garbage collection between benchmarks to ensure clean state
    if (typeof Bun !== "undefined" && Bun.gc) {
      Bun.gc(true);
    }

    // Run the benchmark
    const result = await runSingleBenchmark(
      bench.name,
      bench.fn,
      mergedOptions,
    );
    results.push(result);
    printResult(result);
  }

  return results;
};

// Also expose registered benchmarks array for internal testing/debugging
export { registeredBenchmarks };
