// Core type definitions for the Ticketing Management System

export type UserRole = "ADMIN" | "OWNER" | "USER" | "SECURITY_STAFF"
export type SubscriptionTier = "FREE" | "BASIC" | "PREMIUM" | "ENTERPRISE"
export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELED" | "COMPLETED" | "EXPIRED"
export type TicketStatus = "PENDING" | "PAID" | "REFUNDED" | "CANCELED" | "EXPIRED"
export type PaymentProvider = "MPESA" | "PAYPAL" | "STRIPE" | "FLUTTERWAVE"
export type PaymentStatus = "PENDING" | "PROCESSING" | "SUCCEEDED" | "FAILED" | "REFUNDED" | "CANCELED"

export interface User {
  id: string
  email: string
  name: string
  phoneNumber?: string
  role: UserRole
  isActive: boolean
  emailVerified: boolean
  phoneVerified: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Owner {
  id: string
  userId: string
  businessName: string
  businessEmail?: string
  businessPhone?: string
  subscriptionTier: SubscriptionTier
  isApproved: boolean
  payoutDetails?: PayoutDetails
  commissionRate: number
  createdAt: Date
  updatedAt: Date
}

export interface PayoutDetails {
  mpesa?: {
    phoneNumber: string
    accountName: string
  }
  paypal?: {
    email: string
  }
  bank?: {
    accountNumber: string
    bankName: string
    accountName: string
    swiftCode?: string
  }
}

export interface Event {
  id: string
  ownerId: string
  title: string
  description: string
  slug: string
  venueName: string
  venueAddress: string
  latitude?: number
  longitude?: number
  startDateTime: Date
  endDateTime: Date
  status: EventStatus
  currency: string
  coverImageUrl?: string
  category?: string
  tags: string[]
  requirements?: EventRequirements
  createdAt: Date
  updatedAt: Date
}

export interface EventRequirements {
  ageLimit?: number
  idRequired?: boolean
  dressCode?: string
  additionalInfo?: string
}

export interface TicketType {
  id: string
  eventId: string
  name: string
  description?: string
  price: number
  quantityTotal: number
  quantitySold: number
  isRefundable: boolean
  perks?: string[]
  sortOrder: number
  salesStartAt?: Date
  salesEndAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface Ticket {
  id: string
  eventId: string
  ticketTypeId: string
  buyerUserId?: string
  buyerName: string
  buyerPhone: string
  buyerEmail: string
  purchaseAmount: number
  purchaseCurrency: string
  purchaseStatus: TicketStatus
  qrToken: string
  qrScanned: boolean
  scannedAt?: Date
  scannedBy?: string
  groupBookingId?: string
  createdAt: Date
  updatedAt: Date
}

export interface Payment {
  id: string
  ticketId: string
  amount: number
  currency: string
  provider: PaymentProvider
  providerPaymentId?: string
  status: PaymentStatus
  platformFee: number
  providerFee: number
  metadata?: Record<string, any>
  createdAt: Date
  updatedAt: Date
}

export interface ValidationResult {
  success: boolean
  message: string
  ticket?: {
    id: string
    buyerName: string
    ticketType: string
    eventTitle: string
    scannedAt?: Date
    scannedBy?: string
  }
}

export interface AnalyticsData {
  totalRevenue: number
  totalTicketsSold: number
  totalEvents: number
  revenueByEvent: Array<{
    eventId: string
    eventTitle: string
    revenue: number
    ticketsSold: number
  }>
  salesTrend: Array<{
    date: string
    sales: number
    revenue: number
  }>
}
