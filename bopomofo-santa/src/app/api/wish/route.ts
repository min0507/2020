import { NextResponse } from "next/server";

import { addWish, publicState } from "@/lib/event";
import { allow, callerKey } from "@/lib/rate-limit";
import { fail, failure, noStore, readJson } from "@/lib/respond";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  if (!allow(`wish:${callerKey(request)}`, 12, 60_000)) {
    return fail("送出太頻繁了，請稍候再試。", 429);
  }
  try {
    const body = await readJson(request);
    await addWish({ name: body.name, adjective: body.adjective, gift: body.gift });
    return NextResponse.json(await publicState(), { headers: noStore });
  } catch (error) {
    return failure(error);
  }
}
