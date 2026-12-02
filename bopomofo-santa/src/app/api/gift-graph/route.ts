import { NextResponse } from "next/server";

import { giftGraph } from "@/lib/event";
import { failure, noStore } from "@/lib/respond";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    return NextResponse.json(await giftGraph(), { headers: noStore });
  } catch (error) {
    return failure(error);
  }
}
