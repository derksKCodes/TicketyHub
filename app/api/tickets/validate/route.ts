// Validate ticket QR code
import { type NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth/middleware"
import { db } from "@/lib/db"
import { verifyQRData } from "@/lib/utils/qr"

export async function POST(request: NextRequest) {
  const sessionOrResponse = await requireRole(request, ["OWNER", "ADMIN"])

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const body = await request.json()
    const { qrData, eventId } = body

    if (!qrData) {
      return NextResponse.json({ error: "QR data is required" }, { status: 400 })
    }

    // Verify QR data signature
    const decodedData = verifyQRData(qrData)

    if (!decodedData) {
      return NextResponse.json(
        {
          valid: false,
          error: "Invalid or expired QR code",
        },
        { status: 400 },
      )
    }

    // Verify event matches
    if (eventId && decodedData.eventId !== eventId) {
      return NextResponse.json(
        {
          valid: false,
          error: "QR code is for a different event",
        },
        { status: 400 },
      )
    }

    // Get ticket from database
    const ticket = await db.ticket.findUnique({
      where: { id: decodedData.ticketId },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            startDateTime: true,
            endDateTime: true,
            ownerId: true,
          },
        },
        ticketType: {
          select: {
            name: true,
          },
        },
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    })

    if (!ticket) {
      return NextResponse.json(
        {
          valid: false,
          error: "Ticket not found",
        },
        { status: 404 },
      )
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

    // Check ticket status
    if (ticket.status === "USED") {
      return NextResponse.json({
        valid: false,
        error: "Ticket has already been used",
        ticket: {
          ticketNumber: ticket.ticketNumber,
          holderName: ticket.user.name,
          ticketType: ticket.ticketType.name,
          usedAt: ticket.usedAt,
        },
      })
    }

    if (ticket.status === "CANCELLED") {
      return NextResponse.json({
        valid: false,
        error: "Ticket has been cancelled",
      })
    }

    if (ticket.status === "REFUNDED") {
      return NextResponse.json({
        valid: false,
        error: "Ticket has been refunded",
      })
    }

    // Check if event has started
    const now = new Date()
    const eventStart = new Date(ticket.event.startDateTime)
    const eventEnd = new Date(ticket.event.endDateTime)

    if (now < eventStart) {
      return NextResponse.json({
        valid: false,
        error: "Event has not started yet",
        ticket: {
          ticketNumber: ticket.ticketNumber,
          holderName: ticket.user.name,
          ticketType: ticket.ticketType.name,
          eventTitle: ticket.event.title,
          eventStart: ticket.event.startDateTime,
        },
      })
    }

    if (now > eventEnd) {
      return NextResponse.json({
        valid: false,
        error: "Event has already ended",
      })
    }

    // Ticket is valid
    return NextResponse.json({
      valid: true,
      ticket: {
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        holderName: ticket.user.name,
        holderEmail: ticket.user.email,
        ticketType: ticket.ticketType.name,
        eventTitle: ticket.event.title,
        price: ticket.price,
      },
    })
  } catch (error) {
    console.error("Validate ticket error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
