import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// ── In-memory rate limiter (5 attempts per IP per minute) ──
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60 * 1000; // 1 minute

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  );
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  // Check / update rate limit
  if (entry && now < entry.resetAt) {
    if (entry.count >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { success: false, message: "Too many attempts. Try again in 1 minute." },
        { status: 429 }
      );
    }
    entry.count++;
  } else {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  }

  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: "Username and password are required" },
        { status: 400 }
      );
    }

    // Verify credentials via Supabase RPC (pgcrypto bcrypt)
    const { data, error } = await supabaseAdmin.rpc("verify_admin", {
      p_username: username,
      p_password: password,
    });

    if (error) {
      console.error("Auth RPC error:", error);
      return NextResponse.json(
        { success: false, message: "Authentication error" },
        { status: 500 }
      );
    }

    if (data && data.length > 0) {
      // Successful login — reset rate limit
      rateLimitMap.delete(ip);
      const token = process.env.ADMIN_SECRET ?? "";
      return NextResponse.json({
        success: true,
        message: "Authenticated",
        token,
        username: data[0].username,
      });
    }

    return NextResponse.json(
      { success: false, message: "Invalid username or password" },
      { status: 401 }
    );
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { success: false, message: "Authentication error" },
      { status: 500 }
    );
  }
}
