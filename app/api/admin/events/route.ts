import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth/session"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
  const session = await getSession()

  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const status = searchParams.get("status")
    const search = searchParams.get("search")

    let sql = `
      SELECT e.*, o.business_name, u.name as owner_name,
        (SELECT COUNT(*) FROM tickets WHERE event_id = e.id AND purchase_status = 'paid') as tickets_sold,
        (SELECT SUM(purchase_amount) FROM tickets WHERE event_id = e.id AND purchase_status = 'paid') as revenue
      FROM events e
      JOIN owners o ON e.owner_id = o.id
      JOIN users u ON o.user_id = u.id
      WHERE 1=1
    `

    const params: any[] = []
    let paramCount = 1

    if (status) {
      sql += ` AND e.status = $${paramCount++}`
      params.push(status)
    }

    if (search) {
      sql += ` AND (e.title ILIKE $${paramCount++} OR e.venue_name ILIKE $${paramCount++})`
      params.push(`%${search}%`, `%${search}%`)
    }

    sql += " ORDER BY e.created_at DESC LIMIT 100"

    const events = await query(sql, params)

    return NextResponse.json({ events })
  } catch (error) {
    console.error("Error fetching events:", error)
    return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 })
  }
}
