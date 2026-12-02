import { NextResponse } from "next/server";

import { revealPage } from "@/lib/event";
import { failure, noStore } from "@/lib/respond";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const raw = new URL(request.url).searchParams.get("step") ?? "";
    const step = Number.parseInt(raw, 10);
    return NextResponse.json(await revealPage(step), { headers: noStore });
  } catch (error) {
    return failure(error);
  }
}
