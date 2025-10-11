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
      SELECT p.*, o.business_name, u.name as owner_name, u.email
      FROM payouts p
      JOIN owners o ON p.owner_id = o.id
      JOIN users u ON o.user_id = u.id
    `

    const params: any[] = []

    if (status) {
      sql += " WHERE p.payout_status = $1"
      params.push(status)
    }

    sql += " ORDER BY p.created_at DESC LIMIT 100"

    const payouts = await query(sql, params)

    return NextResponse.json({ payouts })
  } catch (error) {
    console.error("Error fetching payouts:", error)
    return NextResponse.json({ error: "Failed to fetch payouts" }, { status: 500 })
  }
}
