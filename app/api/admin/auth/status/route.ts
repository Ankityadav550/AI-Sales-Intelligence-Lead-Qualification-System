import { NextRequest, NextResponse } from "next/server";
import {
  isAdminAuthConfigured,
  isAdminRequest,
} from "@/lib/security/adminAuth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const configured = isAdminAuthConfigured();
  const authenticated = await isAdminRequest(request);
  return NextResponse.json(
    { configured, authenticated },
    { headers: { "Cache-Control": "no-store" } }
  );
}
