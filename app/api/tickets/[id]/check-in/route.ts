// Check in ticket (mark as used)
import { type NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth/middleware"
import { db } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const sessionOrResponse = await requireRole(request, ["OWNER", "ADMIN"])

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const ticket = await db.ticket.findUnique({
      where: { id: params.id },
      include: {
        event: {
          select: {
            ownerId: true,
          },
        },
      },
    })

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    // Check if user is owner of the event
    if (sessionOrResponse.role === "OWNER") {
      const owner = await db.owner.findUnique({
        where: { userId: sessionOrResponse.userId },
        select: { id: true },
      })

      if (!owner || ticket.event.ownerId !== owner.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
    }

    // Check if ticket is already used
    if (ticket.status === "USED") {
      return NextResponse.json({ error: "Ticket has already been checked in" }, { status: 400 })
    }

    if (ticket.status !== "VALID") {
      return NextResponse.json({ error: "Ticket is not valid for check-in" }, { status: 400 })
    }

    // Mark ticket as used
    const updatedTicket = await db.ticket.update({
      where: { id: params.id },
      data: {
        status: "USED",
        usedAt: new Date(),
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        ticketType: {
          select: {
            name: true,
          },
        },
      },
    })

    // Create audit log
    await db.auditLog.create({
      data: {
        entityType: "ticket",
        entityId: ticket.id,
        action: "checked_in",
        performedBy: sessionOrResponse.userId,
        metadata: {
          ticketNumber: ticket.ticketNumber,
          holderName: updatedTicket.user.name,
        },
      },
    })

    return NextResponse.json({
      success: true,
      ticket: {
        ticketNumber: updatedTicket.ticketNumber,
        holderName: updatedTicket.user.name,
        ticketType: updatedTicket.ticketType.name,
        checkedInAt: updatedTicket.usedAt,
      },
    })
  } catch (error) {
    console.error("Check in ticket error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
