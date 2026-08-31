import { NextRequest } from "next/server";

/**
 * Verifies that the incoming request carries a valid admin token.
 * The token must match the ADMIN_SECRET environment variable.
 * Call this at the top of every protected POST/PUT/DELETE route handler.
 */
export function verifyAdminToken(req: NextRequest): boolean {
  const token = req.headers.get("x-admin-token");
  const secret = process.env.ADMIN_SECRET;
  if (!secret || !token) return false;
  return token === secret;
}
