import { query } from "@/lib/db"

export interface PayoutCalculation {
  ownerId: string
  periodStart: Date
  periodEnd: Date
  grossAmount: number
  platformFee: number
  providerFees: number
  netAmount: number
  ticketCount: number
}

export async function calculateOwnerPayout(
  ownerId: string,
  periodStart: Date,
  periodEnd: Date,
): Promise<PayoutCalculation> {
  // Get all paid tickets for this owner in the period
  const tickets = await query(
    `SELECT t.*, p.platform_fee, p.provider_fee
     FROM tickets t
     LEFT JOIN payments p ON t.id = p.ticket_id
     JOIN events e ON t.event_id = e.id
     WHERE e.owner_id = $1
     AND t.purchase_status = 'paid'
     AND t.created_at >= $2
     AND t.created_at <= $3`,
    [ownerId, periodStart, periodEnd],
  )

  let grossAmount = 0
  let platformFee = 0
  let providerFees = 0

  for (const ticket of tickets) {
    grossAmount += Number.parseFloat(ticket.purchase_amount || 0)
    platformFee += Number.parseFloat(ticket.platform_fee || 0)
    providerFees += Number.parseFloat(ticket.provider_fee || 0)
  }

  const netAmount = grossAmount - platformFee - providerFees

  return {
    ownerId,
    periodStart,
    periodEnd,
    grossAmount,
    platformFee,
    providerFees,
    netAmount,
    ticketCount: tickets.length,
  }
}

export async function createPayout(calculation: PayoutCalculation) {
  const [payout] = await query(
    `INSERT INTO payouts (
      owner_id, period_start, period_end, gross_amount, 
      platform_fee, provider_fees, net_amount, ticket_count, 
      payout_status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      calculation.ownerId,
      calculation.periodStart,
      calculation.periodEnd,
      calculation.grossAmount,
      calculation.platformFee,
      calculation.providerFees,
      calculation.netAmount,
      calculation.ticketCount,
      "pending",
    ],
  )

  return payout
}

export async function processMpesaPayout(payout: any, phoneNumber: string, mpesaConfig: any) {
  // This would integrate with M-Pesa B2C API
  // For now, this is a placeholder implementation

  const payload = {
    InitiatorName: mpesaConfig.initiatorName,
    SecurityCredential: mpesaConfig.securityCredential,
    CommandID: "BusinessPayment",
    Amount: Math.floor(payout.net_amount),
    PartyA: mpesaConfig.shortcode,
    PartyB: phoneNumber,
    Remarks: `Payout for period ${payout.period_start} to ${payout.period_end}`,
    QueueTimeOutURL: `${process.env.NEXT_PUBLIC_APP_URL}/api/payouts/mpesa/timeout`,
    ResultURL: `${process.env.NEXT_PUBLIC_APP_URL}/api/payouts/mpesa/result`,
    Occasion: `Payout-${payout.id}`,
  }

  // In production, you would make the actual API call here
  console.log("[v0] M-Pesa B2C payout payload:", payload)

  return {
    success: true,
    transactionId: `MPESA${Date.now()}`,
  }
}
