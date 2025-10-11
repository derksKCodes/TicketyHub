// Create order API endpoint
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"
import { generateOrderNumber, calculatePlatformFee } from "@/lib/utils/order"

export async function POST(request: NextRequest) {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const body = await request.json()
    const { eventId, items, paymentMethod } = body

    // Validate items
    if (!items || items.length === 0) {
      return NextResponse.json({ error: "No items in order" }, { status: 400 })
    }

    // Get event
    const event = await db.event.findUnique({
      where: { id: eventId },
      include: {
        ticketTypes: true,
      },
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    if (event.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Event is not available for purchase" }, { status: 400 })
    }

    // Validate ticket types and availability
    const orderItems = []
    let subtotal = 0

    for (const item of items) {
      const ticketType = event.ticketTypes.find((tt) => tt.id === item.ticketTypeId)

      if (!ticketType) {
        return NextResponse.json({ error: `Ticket type ${item.ticketTypeId} not found` }, { status: 400 })
      }

      const availableQuantity = ticketType.quantityTotal - ticketType.quantitySold

      if (item.quantity > availableQuantity) {
        return NextResponse.json(
          {
            error: `Only ${availableQuantity} tickets available for ${ticketType.name}`,
          },
          { status: 400 },
        )
      }

      const itemTotal = ticketType.price * item.quantity
      subtotal += itemTotal

      orderItems.push({
        ticketTypeId: ticketType.id,
        quantity: item.quantity,
        pricePerTicket: ticketType.price,
        subtotal: itemTotal,
      })
    }

    const platformFee = calculatePlatformFee(subtotal)
    const total = subtotal + platformFee

    // Create order
    const orderNumber = generateOrderNumber()

    const order = await db.order.create({
      data: {
        orderNumber,
        userId: sessionOrResponse.userId,
        eventId: event.id,
        subtotal,
        platformFee,
        total,
        currency: event.currency,
        status: "PENDING",
        paymentMethod,
        items: {
          create: orderItems,
        },
      },
      include: {
        items: {
          include: {
            ticketType: true,
          },
        },
        event: {
          select: {
            title: true,
            startDateTime: true,
            venueName: true,
          },
        },
      },
    })

    // Create audit log
    await db.auditLog.create({
      data: {
        entityType: "order",
        entityId: order.id,
        action: "created",
        performedBy: sessionOrResponse.userId,
        metadata: { orderNumber: order.orderNumber, total: order.total },
      },
    })

    return NextResponse.json({ order }, { status: 201 })
  } catch (error) {
    console.error("Create order error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
