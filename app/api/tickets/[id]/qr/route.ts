// Generate QR code for ticket
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"
import { generateQRData, generateQRCodeImage } from "@/lib/utils/qr"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const ticket = await db.ticket.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        ticketNumber: true,
        eventId: true,
        userId: true,
        status: true,
        qrCode: true,
      },
    })

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    // Check ownership
    if (ticket.userId !== sessionOrResponse.userId && sessionOrResponse.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Generate or retrieve QR code
    let qrData = ticket.qrCode

    if (!qrData || !qrData.includes(".")) {
      // Generate new QR data
      qrData = generateQRData(ticket.id, ticket.ticketNumber, ticket.eventId, ticket.userId)

      // Update ticket with QR data
      await db.ticket.update({
        where: { id: params.id },
        data: { qrCode: qrData },
      })
    }

    // Generate QR code image
    const qrImage = await generateQRCodeImage(qrData)

    return NextResponse.json({
      qrCode: qrImage,
      qrData,
    })
  } catch (error) {
    console.error("Generate QR code error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
