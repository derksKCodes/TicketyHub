// Public events listing API
import { type NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const category = searchParams.get("category")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")

    const where: any = {
      status: "PUBLISHED",
      startDateTime: {
        gte: new Date(),
      },
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ]
    }

    if (category) {
      where.category = category
    }

    if (startDate) {
      where.startDateTime = {
        ...where.startDateTime,
        gte: new Date(startDate),
      }
    }

    if (endDate) {
      where.startDateTime = {
        ...where.startDateTime,
        lte: new Date(endDate),
      }
    }

    const [events, total] = await Promise.all([
      db.event.findMany({
        where,
        include: {
          ticketTypes: {
            select: {
              id: true,
              name: true,
              price: true,
              quantityTotal: true,
              quantitySold: true,
            },
            orderBy: { sortOrder: "asc" },
          },
          owner: {
            select: {
              businessName: true,
            },
          },
        },
        orderBy: {
          startDateTime: "asc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.event.count({ where }),
    ])

    return NextResponse.json({
      events,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Get events error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
