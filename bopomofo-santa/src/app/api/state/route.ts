import { NextResponse } from "next/server";

import { publicState } from "@/lib/event";
import { failure, noStore } from "@/lib/respond";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    return NextResponse.json(await publicState(), { headers: noStore });
  } catch (error) {
    return failure(error);
  }
}
