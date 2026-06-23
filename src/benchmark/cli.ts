import type { BenchmarkOptions } from "./types";

/**
 * Helper to parse Go-style duration strings (e.g., "1s", "500ms", "1.5s") into milliseconds.
 */
export function parseDuration(val: string): number {
  const match = val.match(/^(\d+(?:\.\d+)?)(s|ms|us|ns)$/);
  if (!match?.[1] || !match[2]) return 1000; // fallback to 1s (1000ms)

  const num = parseFloat(match[1]);
  const unit = match[2];

  switch (unit) {
    case "s":
      return num * 1000;
    case "ms":
      return num;
    case "us":
      return num / 1000;
    case "ns":
      return num / 1e6;
    default:
      return 1000;
  }
}

/**
 * Parses Go-style testing flags from process.argv.
 * Supported flags:
 *   -bench=<pattern> / --bench=<pattern>
 *   -benchtime=<duration> / --benchtime=<duration>
 *   -benchmem / --benchmem
 */
export function parseCliArgs(): Required<BenchmarkOptions> {
  const args = process.argv;
  let benchTimeMs = 1000;
  let benchMem = false;
  let filterPattern: string | undefined;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg) continue;

    // Parse -bench / --bench
    if (arg.startsWith("-bench=") || arg.startsWith("--bench=")) {
      filterPattern = arg.split("=")[1] ?? "";
    } else if (arg === "-bench" || arg === "--bench") {
      const nextArg = args[i + 1];
      if (nextArg !== undefined && !nextArg.startsWith("-")) {
        filterPattern = nextArg;
        i++;
      }
    }

    // Parse -benchtime / --benchtime
    if (arg.startsWith("-benchtime=") || arg.startsWith("--benchtime=")) {
      const val = arg.split("=")[1] ?? "";
      benchTimeMs = parseDuration(val);
    } else if (arg === "-benchtime" || arg === "--benchtime") {
      const nextArg = args[i + 1];
      if (nextArg !== undefined && !nextArg.startsWith("-")) {
        benchTimeMs = parseDuration(nextArg);
        i++;
      }
    }

    // Parse -benchmem / --benchmem
    if (arg === "-benchmem" || arg === "--benchmem") {
      benchMem = true;
    } else if (arg.startsWith("-benchmem=") || arg.startsWith("--benchmem=")) {
      benchMem = (arg.split("=")[1] ?? "") === "true";
    }
  }

  return {
    benchTimeMs,
    benchMem,
    filterPattern: filterPattern ?? "",
  };
}
