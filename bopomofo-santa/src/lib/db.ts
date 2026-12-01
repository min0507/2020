import "server-only";

import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

/**
 * Each route handler is bundled separately, so a module-level cache would give
 * every route its own pool and its own in-memory database. Hanging the handles
 * off the process keeps one of each for the whole server.
 */
const handles = globalThis as typeof globalThis & {
  __santaPool?: pg.Pool;
  __santaLocal?: Promise<PGlite>;
};

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    handles.__santaPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await handles.__santaPool.query(text, params)).rows as T[];
  }
  handles.__santaLocal ??= startLocal().catch((error: unknown) => {
    handles.__santaLocal = undefined;
    throw error;
  });
  return (await (await handles.__santaLocal).query<T>(text, params)).rows;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir("migrations").catch(() => []))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}
