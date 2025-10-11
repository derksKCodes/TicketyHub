// Confirm order and generate tickets
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"
import crypto from "crypto"
import { generateQRData } from "@/lib/utils/qr"

function generateTicketNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = crypto.randomBytes(3).toString("hex").toUpperCase()
  return `TKT-${timestamp}-${random}`
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const body = await request.json()
    const { paymentIntentId, paymentProvider } = body

    // Get order
    const order = await db.order.findUnique({
      where: { id: params.id },
      include: {
        items: {
          include: {
            ticketType: true,
          },
        },
      },
    })

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    // Check ownership
    if (order.userId !== sessionOrResponse.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    if (order.status !== "PENDING") {
      return NextResponse.json({ error: "Order already processed" }, { status: 400 })
    }

    // Update order status
    const updatedOrder = await db.order.update({
      where: { id: params.id },
      data: {
        status: "CONFIRMED",
        paymentIntentId,
        paymentProvider,
        paidAt: new Date(),
      },
    })

    // Generate tickets
    const tickets = []

    for (const item of order.items) {
      // Update ticket type sold count
      await db.ticketType.update({
        where: { id: item.ticketTypeId },
        data: {
          quantitySold: {
            increment: item.quantity,
          },
        },
      })

      // Create tickets
      for (let i = 0; i < item.quantity; i++) {
        const ticketNumber = generateTicketNumber()

        const ticket = await db.ticket.create({
          data: {
            ticketNumber,
            orderId: order.id,
            eventId: order.eventId,
            ticketTypeId: item.ticketTypeId,
            userId: order.userId,
            price: item.pricePerTicket,
            status: "VALID",
            qrCode: "pending", // Temporary value
          },
        })

        const qrData = generateQRData(ticket.id, ticketNumber, order.eventId, order.userId)

        const updatedTicket = await db.ticket.update({
          where: { id: ticket.id },
          data: { qrCode: qrData },
        })

        tickets.push(updatedTicket)
      }
    }

    // Create audit log
    await db.auditLog.create({
      data: {
        entityType: "order",
        entityId: order.id,
        action: "confirmed",
        performedBy: sessionOrResponse.userId,
        metadata: {
          orderNumber: order.orderNumber,
          ticketsGenerated: tickets.length,
        },
      },
    })

    return NextResponse.json({
      order: updatedOrder,
      tickets,
    })
  } catch (error) {
    console.error("Confirm order error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
