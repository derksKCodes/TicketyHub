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

    let sql = `
      SELECT o.*, u.name, u.email, u.phone_number, u.is_active,
        (SELECT COUNT(*) FROM events WHERE owner_id = o.id) as event_count,
        (SELECT COUNT(*) FROM tickets t 
         JOIN events e ON t.event_id = e.id 
         WHERE e.owner_id = o.id AND t.purchase_status = 'paid') as tickets_sold
      FROM owners o
      JOIN users u ON o.user_id = u.id
    `

    const params: any[] = []

    if (status) {
      sql += " WHERE o.status = $1"
      params.push(status)
    }

    sql += " ORDER BY o.created_at DESC"

    const owners = await query(sql, params)

    return NextResponse.json({ owners })
  } catch (error) {
    console.error("Error fetching owners:", error)
    return NextResponse.json({ error: "Failed to fetch owners" }, { status: 500 })
  }
}
