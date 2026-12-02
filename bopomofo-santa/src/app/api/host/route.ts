import { NextResponse } from "next/server";

import {
  advanceReveal,
  authenticateHost,
  AppError,
  editWish,
  exportCsv,
  hostCodes,
  publicState,
  removeWish,
  resetDraw,
  runDraw,
  setLocked,
  setSignupClosed,
  startReveal,
  updateDetails,
} from "@/lib/event";
import { allow, callerKey } from "@/lib/rate-limit";
import { fail, failure, noStore, readJson } from "@/lib/respond";

export const dynamic = "force-dynamic";

const ACTIONS = [
  "status",
  "lock",
  "unlock",
  "close-signup",
  "reopen-signup",
  "draw",
  "reset-draw",
  "start",
  "next",
  "edit-wish",
  "remove-wish",
  "details",
  "export",
] as const;

type Action = (typeof ACTIONS)[number];

function isAction(value: unknown): value is Action {
  return typeof value === "string" && (ACTIONS as readonly string[]).includes(value);
}

async function perform(action: Action, body: Record<string, unknown>): Promise<void> {
  switch (action) {
    case "status":
    case "export":
      return;
    case "lock":
      return setLocked(true);
    case "unlock":
      return setLocked(false);
    case "close-signup":
      return setSignupClosed(true);
    case "reopen-signup":
      return setSignupClosed(false);
    case "draw":
      return runDraw();
    case "reset-draw":
      return resetDraw();
    case "start":
      return startReveal();
    case "next":
      return advanceReveal();
    case "edit-wish":
      return editWish({ name: body.name, adjective: body.adjective, gift: body.gift });
    case "remove-wish":
      return removeWish(body.name);
    case "details":
      return updateDetails(body);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  // Throttle passcode guessing; the first login also sets the passcode.
  if (!allow(`host:${callerKey(request)}`, 30, 60_000)) {
    return fail("操作太頻繁了，請稍候再試。", 429);
  }
  try {
    const body = await readJson(request);
    await authenticateHost(body.key);

    const action = body.action;
    if (!isAction(action)) throw new AppError("不支援的操作。", 400);

    await perform(action, body);

    const state = await publicState();
    if (action === "export") {
      return NextResponse.json({ ...state, csv: await exportCsv() }, { headers: noStore });
    }
    return NextResponse.json({ ...state, codes: await hostCodes() }, { headers: noStore });
  } catch (error) {
    return failure(error);
  }
}
