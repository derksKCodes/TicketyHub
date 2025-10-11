// Individual event management API
import { type NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth/middleware"
import { db } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const sessionOrResponse = await requireRole(request, ["OWNER", "ADMIN"])

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const event = await db.event.findUnique({
      where: { id: params.id },
      include: {
        ticketTypes: {
          orderBy: { sortOrder: "asc" },
        },
        owner: {
          select: {
            id: true,
            businessName: true,
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            tickets: true,
          },
        },
      },
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Check ownership (unless admin)
    if (sessionOrResponse.role !== "ADMIN") {
      const owner = await db.owner.findUnique({
        where: { userId: sessionOrResponse.userId },
        select: { id: true },
      })

      if (!owner || event.ownerId !== owner.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
    }

    return NextResponse.json({ event })
  } catch (error) {
    console.error("Get event error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const sessionOrResponse = await requireRole(request, ["OWNER"])

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const body = await request.json()

    // Get owner
    const owner = await db.owner.findUnique({
      where: { userId: sessionOrResponse.userId },
      select: { id: true },
    })

    if (!owner) {
      return NextResponse.json({ error: "Owner profile not found" }, { status: 404 })
    }

    // Check ownership
    const existingEvent = await db.event.findUnique({
      where: { id: params.id },
      select: { ownerId: true, status: true },
    })

    if (!existingEvent) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    if (existingEvent.ownerId !== owner.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Prepare update data
    const updateData: any = {}

    if (body.title) updateData.title = body.title
    if (body.description) updateData.description = body.description
    if (body.venueName) updateData.venueName = body.venueName
    if (body.venueAddress) updateData.venueAddress = body.venueAddress
    if (body.latitude !== undefined) updateData.latitude = body.latitude ? Number.parseFloat(body.latitude) : null
    if (body.longitude !== undefined) updateData.longitude = body.longitude ? Number.parseFloat(body.longitude) : null
    if (body.startDateTime) updateData.startDateTime = new Date(body.startDateTime)
    if (body.endDateTime) updateData.endDateTime = new Date(body.endDateTime)
    if (body.currency) updateData.currency = body.currency
    if (body.coverImageUrl !== undefined) updateData.coverImageUrl = body.coverImageUrl
    if (body.category !== undefined) updateData.category = body.category
    if (body.tags !== undefined) updateData.tags = body.tags
    if (body.requirements !== undefined) updateData.requirements = body.requirements

    const event = await db.event.update({
      where: { id: params.id },
      data: updateData,
      include: {
        ticketTypes: true,
      },
    })

    // Create audit log
    await db.auditLog.create({
      data: {
        entityType: "event",
        entityId: event.id,
        action: "updated",
        performedBy: sessionOrResponse.userId,
        metadata: { changes: Object.keys(updateData) },
      },
    })

    return NextResponse.json({ event })
  } catch (error) {
    console.error("Update event error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const sessionOrResponse = await requireRole(request, ["OWNER", "ADMIN"])

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    // Get owner
    const owner = await db.owner.findUnique({
      where: { userId: sessionOrResponse.userId },
      select: { id: true },
    })

    if (!owner && sessionOrResponse.role !== "ADMIN") {
      return NextResponse.json({ error: "Owner profile not found" }, { status: 404 })
    }

    // Check ownership
    const event = await db.event.findUnique({
      where: { id: params.id },
      select: { ownerId: true, title: true },
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    if (sessionOrResponse.role !== "ADMIN" && owner && event.ownerId !== owner.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Delete event (cascade will handle related records)
    await db.event.delete({
      where: { id: params.id },
    })

    // Create audit log
    await db.auditLog.create({
      data: {
        entityType: "event",
        entityId: params.id,
        action: "deleted",
        performedBy: sessionOrResponse.userId,
        metadata: { title: event.title },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete event error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
