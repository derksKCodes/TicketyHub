// Public event details API
import { type NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: { slug: string } }) {
  try {
    const event = await db.event.findUnique({
      where: { slug: params.slug },
      include: {
        ticketTypes: {
          where: {
            OR: [{ salesStartAt: null }, { salesStartAt: { lte: new Date() } }],
            AND: [{ OR: [{ salesEndAt: null }, { salesEndAt: { gte: new Date() } }] }],
          },
          orderBy: { sortOrder: "asc" },
        },
        owner: {
          select: {
            businessName: true,
            user: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    if (event.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Event not available" }, { status: 404 })
    }

    return NextResponse.json({ event })
  } catch (error) {
    console.error("Get event error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
