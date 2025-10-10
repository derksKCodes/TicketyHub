// PayPal payment integration
interface PayPalConfig {
  clientId: string
  clientSecret: string
  mode: "sandbox" | "live"
}

export class PayPalClient {
  private config: PayPalConfig
  private baseUrl: string

  constructor() {
    this.config = {
      clientId: process.env.PAYPAL_CLIENT_ID || "",
      clientSecret: process.env.PAYPAL_CLIENT_SECRET || "",
      mode: (process.env.PAYPAL_MODE as "sandbox" | "live") || "sandbox",
    }
    this.baseUrl = this.config.mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com"
  }

  private async getAccessToken(): Promise<string> {
    const auth = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString("base64")

    const response = await fetch(`${this.baseUrl}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    })

    const data = await response.json()
    return data.access_token
  }

  async createOrder(amount: number, currency: string, orderId: string) {
    const accessToken = await this.getAccessToken()

    const response = await fetch(`${this.baseUrl}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: orderId,
            amount: {
              currency_code: currency,
              value: amount.toFixed(2),
            },
          },
        ],
      }),
    })

    return await response.json()
  }

  async captureOrder(paypalOrderId: string) {
    const accessToken = await this.getAccessToken()

    const response = await fetch(`${this.baseUrl}/v2/checkout/orders/${paypalOrderId}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    })

    return await response.json()
  }

  async refundCapture(captureId: string, amount?: number, currency?: string) {
    const accessToken = await this.getAccessToken()

    const body: any = {}
    if (amount && currency) {
      body.amount = {
        value: amount.toFixed(2),
        currency_code: currency,
      }
    }

    const response = await fetch(`${this.baseUrl}/v2/payments/captures/${captureId}/refund`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })

    return await response.json()
  }
}

export const paypalClient = new PayPalClient()
