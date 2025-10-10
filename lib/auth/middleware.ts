// Authentication middleware for API routes
import { type NextRequest, NextResponse } from "next/server"
import { getSession, type SessionData } from "./session"
import type { UserRole } from "@/lib/types"

export interface AuthenticatedRequest extends NextRequest {
  user?: SessionData
}

/**
 * Middleware to require authentication
 */
export async function requireAuth(request: NextRequest): Promise<SessionData | NextResponse> {
  const token = request.cookies.get("session")?.value

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const session = await getSession(token)

  if (!session) {
    return NextResponse.json({ error: "Invalid or expired session" }, { status: 401 })
  }

  return session
}

/**
 * Middleware to require specific role
 */
export async function requireRole(request: NextRequest, allowedRoles: UserRole[]): Promise<SessionData | NextResponse> {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  if (!allowedRoles.includes(sessionOrResponse.role as UserRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  return sessionOrResponse
}

/**
 * Get current user from request (optional)
 */
export async function getCurrentUser(request: NextRequest): Promise<SessionData | null> {
  const token = request.cookies.get("session")?.value

  if (!token) {
    return null
  }

  return getSession(token)
}
