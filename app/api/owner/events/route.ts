// Event creation and listing API for owners
import { type NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth/middleware"
import { db } from "@/lib/db"
import { generateSlug, generateUniqueSlug } from "@/lib/utils/slug"

export async function GET(request: NextRequest) {
  const sessionOrResponse = await requireRole(request, ["OWNER", "ADMIN"])

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")

    // Get owner ID
    const owner = await db.owner.findUnique({
      where: { userId: sessionOrResponse.userId },
      select: { id: true },
    })

    if (!owner) {
      return NextResponse.json({ error: "Owner profile not found" }, { status: 404 })
    }

    const where: any = { ownerId: owner.id }

    if (status) {
      where.status = status
    }

    const events = await db.event.findMany({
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

    return NextResponse.json({ events })
  } catch (error) {
    console.error("Get events error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const sessionOrResponse = await requireRole(request, ["OWNER"])

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const body = await request.json()
    const {
      title,
      description,
      venueName,
      venueAddress,
      latitude,
      longitude,
      startDateTime,
      endDateTime,
      currency = "USD",
      coverImageUrl,
      category,
      tags = [],
      requirements,
      ticketTypes,
    } = body

    // Validate required fields
    if (!title || !description || !venueName || !venueAddress || !startDateTime || !endDateTime) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Validate dates
    const start = new Date(startDateTime)
    const end = new Date(endDateTime)

    if (start >= end) {
      return NextResponse.json({ error: "End date must be after start date" }, { status: 400 })
    }

    if (start < new Date()) {
      return NextResponse.json({ error: "Start date must be in the future" }, { status: 400 })
    }

    // Get owner
    const owner = await db.owner.findUnique({
      where: { userId: sessionOrResponse.userId },
      select: { id: true, isApproved: true },
    })

    if (!owner) {
      return NextResponse.json({ error: "Owner profile not found" }, { status: 404 })
    }

    if (!owner.isApproved) {
      return NextResponse.json({ error: "Your account must be approved to create events" }, { status: 403 })
    }

    // Generate unique slug
    const baseSlug = generateSlug(title)
    const existingSlugs = await db.event.findMany({
      select: { slug: true },
    })
    const slug = generateUniqueSlug(
      baseSlug,
      existingSlugs.map((e) => e.slug),
    )

    // Create event with ticket types
    const event = await db.event.create({
      data: {
        ownerId: owner.id,
        title,
        description,
        slug,
        venueName,
        venueAddress,
        latitude: latitude ? Number.parseFloat(latitude) : null,
        longitude: longitude ? Number.parseFloat(longitude) : null,
        startDateTime: start,
        endDateTime: end,
        currency,
        coverImageUrl,
        category,
        tags,
        requirements,
        status: "DRAFT",
        ticketTypes: ticketTypes
          ? {
              create: ticketTypes.map((tt: any, index: number) => ({
                name: tt.name,
                description: tt.description,
                price: Number.parseFloat(tt.price),
                quantityTotal: Number.parseInt(tt.quantityTotal),
                isRefundable: tt.isRefundable || false,
                perks: tt.perks || [],
                sortOrder: index,
                salesStartAt: tt.salesStartAt ? new Date(tt.salesStartAt) : null,
                salesEndAt: tt.salesEndAt ? new Date(tt.salesEndAt) : null,
              })),
            }
          : undefined,
      },
      include: {
        ticketTypes: true,
      },
    })

    // Create audit log
    await db.auditLog.create({
      data: {
        entityType: "event",
        entityId: event.id,
        action: "created",
        performedBy: sessionOrResponse.userId,
        metadata: { title: event.title },
      },
    })

    return NextResponse.json({ event }, { status: 201 })
  } catch (error) {
    console.error("Create event error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
