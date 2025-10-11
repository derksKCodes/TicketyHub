// Get current user endpoint
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const user = await db.user.findUnique({
      where: { id: sessionOrResponse.userId },
      select: {
        id: true,
        email: true,
        name: true,
        phoneNumber: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
        owner: {
          select: {
            id: true,
            businessName: true,
            subscriptionTier: true,
            isApproved: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error("Get user error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
