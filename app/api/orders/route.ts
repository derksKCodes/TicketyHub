// Get user orders
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const orders = await db.order.findMany({
      where: { userId: sessionOrResponse.userId },
      include: {
        event: {
          select: {
            title: true,
            slug: true,
            startDateTime: true,
            venueName: true,
            coverImageUrl: true,
          },
        },
        _count: {
          select: {
            tickets: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return NextResponse.json({ orders })
  } catch (error) {
    console.error("Get orders error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
