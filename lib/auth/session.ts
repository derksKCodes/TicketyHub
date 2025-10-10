// Session management utilities
import { db } from "@/lib/db"
import crypto from "crypto"

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000 // 7 days

export interface SessionData {
  userId: string
  email: string
  role: string
  name: string
}

/**
 * Create a new session for a user
 */
export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex")
  const expiresAt = new Date(Date.now() + SESSION_DURATION)

  await db.session.create({
    data: {
      userId,
      token,
      expiresAt,
    },
  })

  return token
}

/**
 * Get session data from token
 */
export async function getSession(token: string): Promise<SessionData | null> {
  const session = await db.session.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          name: true,
          isActive: true,
        },
      },
    },
  })

  if (!session || session.expiresAt < new Date() || !session.user.isActive) {
    if (session) {
      await db.session.delete({ where: { token } })
    }
    return null
  }

  return {
    userId: session.user.id,
    email: session.user.email,
    role: session.user.role,
    name: session.user.name,
  }
}

/**
 * Delete a session
 */
export async function deleteSession(token: string): Promise<void> {
  await db.session.delete({ where: { token } }).catch(() => {
    // Session might not exist
  })
}

/**
 * Delete all sessions for a user
 */
export async function deleteUserSessions(userId: string): Promise<void> {
  await db.session.deleteMany({ where: { userId } })
}

/**
 * Clean up expired sessions
 */
export async function cleanupExpiredSessions(): Promise<void> {
  await db.session.deleteMany({
    where: {
      expiresAt: {
        lt: new Date(),
      },
    },
  })
}
