// Publish event API
import { type NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth/middleware"
import { db } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const sessionOrResponse = await requireRole(request, ["OWNER"])

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    // Get owner
    const owner = await db.owner.findUnique({
      where: { userId: sessionOrResponse.userId },
      select: { id: true },
    })

    if (!owner) {
      return NextResponse.json({ error: "Owner profile not found" }, { status: 404 })
    }

    // Check ownership and validate event
    const event = await db.event.findUnique({
      where: { id: params.id },
      include: {
        ticketTypes: true,
      },
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    if (event.ownerId !== owner.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    if (event.status === "PUBLISHED") {
      return NextResponse.json({ error: "Event is already published" }, { status: 400 })
    }

    // Validate event has ticket types
    if (event.ticketTypes.length === 0) {
      return NextResponse.json({ error: "Event must have at least one ticket type" }, { status: 400 })
    }

    // Publish event
    const updatedEvent = await db.event.update({
      where: { id: params.id },
      data: { status: "PUBLISHED" },
      include: {
        ticketTypes: true,
      },
    })

    // Create audit log
    await db.auditLog.create({
      data: {
        entityType: "event",
        entityId: updatedEvent.id,
        action: "published",
        performedBy: sessionOrResponse.userId,
        metadata: { title: updatedEvent.title },
      },
    })

    return NextResponse.json({ event: updatedEvent })
  } catch (error) {
    console.error("Publish event error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
