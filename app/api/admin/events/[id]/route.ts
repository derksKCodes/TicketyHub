import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth/session"
import { query } from "@/lib/db"

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()

  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { status } = body

    if (!status) {
      return NextResponse.json({ error: "Status is required" }, { status: 400 })
    }

    const [event] = await query("UPDATE events SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *", [
      status,
      params.id,
    ])

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Log the action
    await query(
      `INSERT INTO audit_logs (entity_type, entity_id, action, performed_by, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      ["event", params.id, "status_change", session.userId, JSON.stringify({ status })],
    )

    return NextResponse.json({ event })
  } catch (error) {
    console.error("Error updating event:", error)
    return NextResponse.json({ error: "Failed to update event" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()

  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Check if event has tickets
    const [ticketCount] = await query("SELECT COUNT(*) as count FROM tickets WHERE event_id = $1", [params.id])

    if (Number.parseInt(ticketCount.count) > 0) {
      return NextResponse.json({ error: "Cannot delete event with existing tickets" }, { status: 400 })
    }

    // Delete event
    await query("DELETE FROM events WHERE id = $1", [params.id])

    // Log the action
    await query(
      `INSERT INTO audit_logs (entity_type, entity_id, action, performed_by)
       VALUES ($1, $2, $3, $4)`,
      ["event", params.id, "delete", session.userId],
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting event:", error)
    return NextResponse.json({ error: "Failed to delete event" }, { status: 500 })
  }
}
