import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import type { Pages } from "./types";

// A scheduled GitHub Actions job (.github/workflows/web-data.yml) writes one JSON file per page to the repo's `data`
// branch every 15 minutes during market hours. The site reads them from there and refreshes its copy every 5 minutes,
// so pages are served prebuilt and never wait on Yahoo or FRED. Set DATA_DIR to read a local folder instead (dev).
const DATA_URL =
  process.env.DATA_URL ?? "https://raw.githubusercontent.com/FinnLeigland/Daily-Market-Brief/data";

const BUILDING = process.env.NEXT_PHASE === "phase-production-build";

async function fetchJson(url: string): Promise<unknown> {
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
      if (res.ok) return await res.json();
      last = new Error(`${res.status} ${res.statusText}`);
      if (res.status === 404) break; // the file isn't published (yet); retrying won't help
    } catch (e) {
      last = e;
    }
    await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
  }
  throw last;
}

/**
 * One page's data. If GitHub can't be reached during a background refresh this throws, which makes Next.js keep
 * serving the last good version of the page and retry on the next request, instead of replacing it with an empty one.
 * During the build it returns null instead, so a missing file can't fail a deploy (the page shows a placeholder and
 * fills in on its first refresh).
 */
export async function getData<K extends keyof Pages>(name: K): Promise<Pages[K] | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  try {
    if (process.env.DATA_DIR) {
      return JSON.parse(await readFile(path.join(process.env.DATA_DIR, `${name}.json`), "utf8")) as Pages[K];
    }
    return (await fetchJson(`${DATA_URL}/${name}.json`)) as Pages[K];
  } catch (e) {
    if (BUILDING || process.env.DATA_DIR) {
      console.warn(`[data] ${name}.json unavailable: ${e instanceof Error ? e.message : e}`);
      return null;
    }
    throw new Error(`Couldn't load ${name}.json`);
  }
}
