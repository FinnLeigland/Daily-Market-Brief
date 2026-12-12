import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import type { Pages } from "./types";

// A scheduled GitHub Actions job (.github/workflows/web-data.yml) writes one JSON file per page to the repo's `data`
// branch every 15 minutes during market hours. The site reads them from there and refreshes its copy every 5 minutes,
// so pages are served prebuilt and never wait on Yahoo or FRED. Set DATA_DIR to read a local folder instead (dev).
const DATA_URL =
  process.env.DATA_URL ?? "https://raw.githubusercontent.com/FinnLeigland/Daily-Market-Brief/data";

export async function getData<K extends keyof Pages>(name: K): Promise<Pages[K] | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  try {
    if (process.env.DATA_DIR) {
      const text = await readFile(path.join(process.env.DATA_DIR, `${name}.json`), "utf8");
      return JSON.parse(text) as Pages[K];
    }
    const res = await fetch(`${DATA_URL}/${name}.json`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    return (await res.json()) as Pages[K];
  } catch {
    return null;
  }
}
