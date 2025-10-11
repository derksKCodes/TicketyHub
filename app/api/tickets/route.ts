// Get user tickets
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")

    const where: any = { userId: sessionOrResponse.userId }

    if (status) {
      where.status = status
    }

    const tickets = await db.ticket.findMany({
      where,
      include: {
        event: {
          select: {
            title: true,
            slug: true,
            startDateTime: true,
            endDateTime: true,
            venueName: true,
            venueAddress: true,
            coverImageUrl: true,
          },
        },
        ticketType: {
          select: {
            name: true,
            description: true,
          },
        },
        order: {
          select: {
            orderNumber: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return NextResponse.json({ tickets })
  } catch (error) {
    console.error("Get tickets error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
