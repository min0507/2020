import { NextResponse } from "next/server";

import { lookupClue } from "@/lib/event";
import { allow, callerKey } from "@/lib/rate-limit";
import { fail, failure, noStore, readJson } from "@/lib/respond";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  // Codes are drawn from a 32-character alphabet, but keep guessing slow anyway.
  if (!allow(`clue:${callerKey(request)}`, 10, 60_000)) {
    return fail("查詢太頻繁了，請稍候再試。", 429);
  }
  try {
    const body = await readJson(request);
    return NextResponse.json(await lookupClue(body.code), { headers: noStore });
  } catch (error) {
    return failure(error);
  }
}
