import "server-only";

import { randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { sql } from "@/lib/db";
import type {
  Clue,
  EventDetails,
  GiftEdge,
  HostCode,
  PublicState,
  RevealPage,
  Stage,
} from "@/lib/types";
import { PHASES } from "@/lib/types";
import { clueOf, validWord } from "@/lib/zhuyin";

export type { Clue, EventDetails, GiftEdge, HostCode, PublicState, RevealPage, Stage };
export { PHASES };

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

export const MIN_PARTICIPANTS = 3;
export const MAX_PARTICIPANTS = 120;
export const MAX_NAME_LENGTH = 40;
/** Soft cap against abuse; the form itself is otherwise unlimited. */
export const MAX_WORD_LENGTH = 40;
export const MIN_PASSCODE_LENGTH = 8;

export type EventRow = {
  title: string;
  tagline: string;
  deadline: string;
  draw_date: string;
  exchange_date: string;
  budget: string;
  stage: Stage;
  locked: boolean;
  signup_closed: boolean;
  draw_id: string | null;
  step: number;
  revision: number;
  host_secret: string | null;
};

export class AppError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

async function loadEvent(): Promise<EventRow> {
  const [row] = await sql<EventRow>("select * from event where id = 1");
  if (!row) throw new AppError("活動尚未初始化。", 500);
  return row;
}

function details(row: EventRow): EventDetails {
  return {
    title: row.title,
    tagline: row.tagline,
    deadline: row.deadline,
    drawDate: row.draw_date,
    exchangeDate: row.exchange_date,
    budget: row.budget,
  };
}

export async function publicState(): Promise<PublicState> {
  const row = await loadEvent();
  const names = (
    await sql<{ name: string }>("select name from wish order by created_at, name")
  ).map((entry) => entry.name);

  let numbers: { number: number; name: string }[] = [];
  if (row.draw_id) {
    numbers = await sql<{ number: number; name: string }>(
      `select a.number, w.name
         from assignment a
         join wish w on w.id = a.giver_id
        where a.draw_id = $1
        order by a.number`,
      [row.draw_id],
    );
  }

  return {
    revision: row.revision,
    stage: row.stage,
    locked: row.locked,
    signupClosed: row.signup_closed,
    drawId: row.draw_id,
    step: row.step,
    pageCount: numbers.length * PHASES.length,
    names,
    numbers,
    event: details(row),
    hostClaimed: Boolean(row.host_secret) || envPasscode() !== null,
  };
}

async function bumpRevision(): Promise<void> {
  await sql("update event set revision = revision + 1 where id = 1");
}

// ---------------------------------------------------------------- wishes

function cleanName(input: unknown): string {
  const name = typeof input === "string" ? input.trim().replace(/\s+/g, " ") : "";
  if (name.length < 1 || name.length > MAX_NAME_LENGTH) {
    throw new AppError(`姓名請在 1–${MAX_NAME_LENGTH} 個字之間。`);
  }
  return name;
}

function cleanWord(input: unknown, label: string): string {
  const word = typeof input === "string" ? input.trim() : "";
  if (word.length > MAX_WORD_LENGTH) throw new AppError(`${label}請在 ${MAX_WORD_LENGTH} 字以內。`);
  if (!validWord(word)) throw new AppError(`${label}請填可辨讀的中文字。`);
  return word;
}

export async function addWish(input: {
  name: unknown;
  adjective: unknown;
  gift: unknown;
}): Promise<void> {
  const row = await loadEvent();
  if (row.stage !== "wish") throw new AppError("願望收集已經結束了。");
  if (row.signup_closed) throw new AppError("願望填寫已截止。");
  if (row.locked) throw new AppError("主辦已暫停收願望。");

  const name = cleanName(input.name);
  const adjective = cleanWord(input.adjective, "用途");
  const gift = cleanWord(input.gift, "禮物名稱");
  const clue = clueOf(adjective, gift);
  if (!clue) throw new AppError("這兩個詞沒辦法轉成注音，換個說法試試。");

  const [{ count }] = await sql<{ count: string }>("select count(*)::text as count from wish");
  if (Number(count) >= MAX_PARTICIPANTS) {
    throw new AppError(`人數已達上限 ${MAX_PARTICIPANTS} 人。`);
  }

  const inserted = await sql(
    `insert into wish (id, name, adjective, gift, clue)
     values ($1, $2, $3, $4, $5)
     on conflict (name) do nothing
     returning id`,
    [randomUUID(), name, adjective, gift, clue],
  );
  if (inserted.length === 0) {
    throw new AppError("這個名字已經送過願望了，換個暱稱或請主辦協助修改。");
  }
  await bumpRevision();
}

// ---------------------------------------------------------------- host auth

function envPasscode(): string | null {
  const value = process.env.HOST_PASSCODE?.trim();
  return value ? value : null;
}

function equals(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

async function hashPasscode(passcode: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scryptAsync(passcode, salt, 32);
  return `scrypt:${salt.toString("base64url")}:${derived.toString("base64url")}`;
}

async function matchesHash(passcode: string, stored: string): Promise<boolean> {
  const [scheme, salt, digest] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !digest) return false;
  const derived = await scryptAsync(passcode, Buffer.from(salt, "base64url"), 32);
  const expected = Buffer.from(digest, "base64url");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

/** Verifies the host passcode, claiming it on first use when no passcode exists yet. */
export async function authenticateHost(input: unknown): Promise<void> {
  const passcode = typeof input === "string" ? input : "";
  const fromEnv = envPasscode();
  if (fromEnv !== null) {
    if (!equals(passcode, fromEnv)) throw new AppError("主辦密碼不正確。", 401);
    return;
  }

  const row = await loadEvent();
  if (!row.host_secret) {
    if (passcode.length < MIN_PASSCODE_LENGTH) {
      throw new AppError(`第一次登入會設定主辦密碼，請至少輸入 ${MIN_PASSCODE_LENGTH} 個字元。`, 401);
    }
    const claimed = await sql(
      "update event set host_secret = $1 where id = 1 and host_secret is null returning id",
      [await hashPasscode(passcode)],
    );
    if (claimed.length === 0) throw new AppError("主辦密碼不正確。", 401);
    return;
  }

  if (!(await matchesHash(passcode, row.host_secret))) {
    throw new AppError("主辦密碼不正確。", 401);
  }
}

// ---------------------------------------------------------------- draw

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newCode(): string {
  let code = "";
  for (let index = 0; index < 10; index += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    if (index === 4) code += "-";
  }
  return code;
}

function shuffled<T>(items: readonly T[]): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Arranges everyone into one random cycle, so each person gives to the next and
 * nobody ever draws themselves.
 */
export async function runDraw(): Promise<void> {
  const row = await loadEvent();
  if (row.stage !== "wish") throw new AppError("已經抽過籤了。");
  if (!row.locked) throw new AppError("請先鎖定填寫再抽籤。");

  const people = await sql<{ id: string }>("select id from wish");
  if (people.length < MIN_PARTICIPANTS) {
    throw new AppError(`至少要 ${MIN_PARTICIPANTS} 位參加者才能抽籤。`);
  }

  const cycle = shuffled(people);
  const drawId = randomUUID();
  for (let index = 0; index < cycle.length; index += 1) {
    const giver = cycle[index];
    const receiver = cycle[(index + 1) % cycle.length];
    await sql(
      `insert into assignment (draw_id, number, giver_id, receiver_id, code)
       values ($1, $2, $3, $4, $5)`,
      [drawId, index + 1, giver.id, receiver.id, newCode()],
    );
  }
  await sql(
    "update event set stage = 'draw', draw_id = $1, step = 0, signup_closed = true, revision = revision + 1 where id = 1",
    [drawId],
  );
}

export async function resetDraw(): Promise<void> {
  const row = await loadEvent();
  if (!row.draw_id) throw new AppError("還沒有抽籤結果。");
  await sql("delete from assignment where draw_id = $1", [row.draw_id]);
  await sql(
    "update event set stage = 'wish', draw_id = null, step = 0, locked = true, revision = revision + 1 where id = 1",
  );
}

// ---------------------------------------------------------------- lookup

export async function lookupClue(input: unknown): Promise<Clue> {
  const code = (typeof input === "string" ? input : "").trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,24}$/.test(code)) throw new AppError("代號格式不正確。", 404);

  const row = await loadEvent();
  if (!row.draw_id) throw new AppError("還沒有公布抽籤結果。", 404);

  const [found] = await sql<{ number: number; giver: string; clue: string }>(
    `select a.number, giver.name as giver, receiver.clue as clue
       from assignment a
       join wish giver on giver.id = a.giver_id
       join wish receiver on receiver.id = a.receiver_id
      where a.draw_id = $1 and a.code = $2`,
    [row.draw_id, code],
  );
  if (!found) throw new AppError("查不到這組代號，請跟主辦確認。", 404);
  return found;
}

// ---------------------------------------------------------------- reveal

export async function revealPage(step: number): Promise<RevealPage> {
  const row = await loadEvent();
  if (row.stage !== "reveal") throw new AppError("還沒開始揭曉。", 404);
  if (!Number.isInteger(step) || step < 0 || step > row.step) {
    throw new AppError("這一頁還沒公布。", 404);
  }

  const order = Math.floor(step / PHASES.length);
  const phase = PHASES[step % PHASES.length];
  const [page] = await sql<{
    number: number;
    giver: string;
    clue: string;
    receiver: string;
    adjective: string;
    gift: string;
  }>(
    `select a.number,
            giver.name as giver,
            receiver.clue as clue,
            receiver.name as receiver,
            receiver.adjective as adjective,
            receiver.gift as gift
       from assignment a
       join wish giver on giver.id = a.giver_id
       join wish receiver on receiver.id = a.receiver_id
      where a.draw_id = $1 and a.number = $2`,
    [row.draw_id, order + 1],
  );
  if (!page) throw new AppError("這一頁還沒公布。", 404);

  const base = {
    step,
    number: page.number,
    giver: page.giver,
    clue: page.clue,
    phase,
  };
  if (phase === "clue") return base;
  if (phase === "recipient") return { ...base, receiver: page.receiver };
  return { ...base, receiver: page.receiver, adjective: page.adjective, gift: page.gift };
}

export async function startReveal(): Promise<void> {
  const row = await loadEvent();
  if (row.stage !== "draw") throw new AppError("現在還不能開始揭曉。");
  await sql("update event set stage = 'reveal', step = 0, revision = revision + 1 where id = 1");
}

export async function advanceReveal(): Promise<void> {
  const row = await loadEvent();
  if (row.stage !== "reveal") throw new AppError("現在還不能翻頁。");
  const [{ count }] = await sql<{ count: string }>(
    "select count(*)::text as count from assignment where draw_id = $1",
    [row.draw_id],
  );
  const pageCount = Number(count) * PHASES.length;
  if (row.step + 1 >= pageCount) throw new AppError("已經是最後一頁了。");
  await sql("update event set step = step + 1, revision = revision + 1 where id = 1");
}

// ---------------------------------------------------------------- gift graph

export async function giftGraph(): Promise<{ drawId: string; edges: GiftEdge[] }> {
  const row = await loadEvent();
  if (!row.draw_id) throw new AppError("還沒有抽籤結果。", 404);

  const [{ count }] = await sql<{ count: string }>(
    "select count(*)::text as count from assignment where draw_id = $1",
    [row.draw_id],
  );
  const pageCount = Number(count) * PHASES.length;
  if (row.stage !== "reveal" || pageCount === 0 || row.step < pageCount - 1) {
    throw new AppError("全部揭曉後才會公開關係圖。", 403);
  }

  const edges = await sql<{
    from_number: number;
    from_name: string;
    to_number: number;
    to_name: string;
  }>(
    `select a.number as from_number,
            giver.name as from_name,
            b.number as to_number,
            receiver.name as to_name
       from assignment a
       join wish giver on giver.id = a.giver_id
       join wish receiver on receiver.id = a.receiver_id
       join assignment b on b.draw_id = a.draw_id and b.giver_id = a.receiver_id
      where a.draw_id = $1
      order by a.number`,
    [row.draw_id],
  );

  return {
    drawId: row.draw_id,
    edges: edges.map((edge) => ({
      from: { number: edge.from_number, name: edge.from_name },
      to: { number: edge.to_number, name: edge.to_name },
    })),
  };
}

// ---------------------------------------------------------------- host actions

export async function hostCodes(): Promise<HostCode[]> {
  const row = await loadEvent();
  if (!row.draw_id) return [];
  return sql<HostCode>(
    `select a.number, w.name, a.code
       from assignment a
       join wish w on w.id = a.giver_id
      where a.draw_id = $1
      order by a.number`,
    [row.draw_id],
  );
}

export async function setLocked(locked: boolean): Promise<void> {
  const row = await loadEvent();
  if (row.stage !== "wish") throw new AppError("現在不能更改填寫狀態。");
  await sql("update event set locked = $1, revision = revision + 1 where id = 1", [locked]);
}

export async function setSignupClosed(closed: boolean): Promise<void> {
  await sql("update event set signup_closed = $1, revision = revision + 1 where id = 1", [closed]);
}

export async function editWish(input: {
  name: unknown;
  adjective: unknown;
  gift: unknown;
}): Promise<void> {
  const name = cleanName(input.name);
  const adjective = cleanWord(input.adjective, "用途");
  const gift = cleanWord(input.gift, "禮物名稱");
  const clue = clueOf(adjective, gift);
  if (!clue) throw new AppError("這兩個詞沒辦法轉成注音，換個說法試試。");

  const updated = await sql(
    "update wish set adjective = $1, gift = $2, clue = $3 where name = $4 returning id",
    [adjective, gift, clue, name],
  );
  if (updated.length === 0) throw new AppError("找不到這位參加者。", 404);
  await bumpRevision();
}

export async function removeWish(input: unknown): Promise<void> {
  const row = await loadEvent();
  if (row.stage !== "wish") throw new AppError("抽籤後不能移除參加者，請先重抽。");
  const name = cleanName(input);
  const deleted = await sql("delete from wish where name = $1 returning id", [name]);
  if (deleted.length === 0) throw new AppError("找不到這位參加者。", 404);
  await bumpRevision();
}

export async function updateDetails(input: Record<string, unknown>): Promise<void> {
  const field = (value: unknown, fallback: string, limit = 80): string => {
    const text = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
    if (!text) return fallback;
    return text.slice(0, limit);
  };
  const row = await loadEvent();
  await sql(
    `update event
        set title = $1, tagline = $2, deadline = $3, draw_date = $4,
            exchange_date = $5, budget = $6, revision = revision + 1
      where id = 1`,
    [
      field(input.title, row.title, 40),
      field(input.tagline, row.tagline, 160),
      field(input.deadline, row.deadline),
      field(input.drawDate, row.draw_date),
      field(input.exchangeDate, row.exchange_date),
      field(input.budget, row.budget),
    ],
  );
}

export async function exportCsv(): Promise<string> {
  const rows = await sql<{
    name: string;
    adjective: string;
    gift: string;
    clue: string;
    number: number | null;
    code: string | null;
    receiver: string | null;
  }>(
    `select w.name, w.adjective, w.gift, w.clue,
            a.number, a.code, receiver.name as receiver
       from wish w
       left join assignment a
         on a.giver_id = w.id
        and a.draw_id = (select draw_id from event where id = 1)
       left join wish receiver on receiver.id = a.receiver_id
      order by a.number nulls last, w.created_at`,
  );

  const escape = (value: string | number | null): string => {
    const text = value === null ? "" : String(value);
    // Stop spreadsheets from evaluating a cell that starts like a formula.
    const guarded = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${guarded.replace(/"/g, '""')}"`;
  };

  const header = ["編號", "姓名", "用途", "禮物", "暗號", "收禮人", "代號"];
  const lines = [header.map(escape).join(",")];
  for (const row of rows) {
    lines.push(
      [row.number, row.name, row.adjective, row.gift, row.clue, row.receiver, row.code]
        .map(escape)
        .join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
