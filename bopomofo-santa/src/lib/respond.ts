import "server-only";

import { NextResponse } from "next/server";

import { AppError } from "@/lib/event";

export function fail(message: string, status: number): NextResponse {
  return NextResponse.json({ message }, { status });
}

/** Turns a thrown error into a response, never leaking internals to the browser. */
export function failure(error: unknown): NextResponse {
  if (error instanceof AppError) return fail(error.message, error.status);
  // Only the message: a driver error object can carry the statement and its values.
  console.error("unhandled request error:", error instanceof Error ? error.message : "unknown");
  return fail("伺服器忙線中，請稍後再試。", 500);
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return {};
    return body as Record<string, unknown>;
  } catch {
    return {};
  }
}

export const noStore = { "Cache-Control": "no-store" } as const;
