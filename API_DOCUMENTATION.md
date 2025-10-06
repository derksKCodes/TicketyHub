# API Documentation

## Authentication

All authenticated endpoints require a session cookie. Login via `/api/auth/login` to obtain a session.

### Headers
\`\`\`
Content-Type: application/json
Cookie: session=<session-token>
\`\`\`

## Authentication Endpoints

### POST /api/auth/signup
Create a new user account.

**Request:**
\`\`\`json
{
  "email": "user@example.com",
  "password": "securepassword",
  "name": "John Doe",
  "phone_number": "+254712345678",
  "role": "user" // or "owner"
}
\`\`\`

**Response:**
\`\`\`json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "user"
  }
}
\`\`\`

### POST /api/auth/login
Login to existing account.

**Request:**
\`\`\`json
{
  "email": "user@example.com",
  "password": "securepassword"
}
\`\`\`

**Response:**
\`\`\`json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "user"
  }
}
\`\`\`

### GET /api/auth/me
Get current user information.

**Response:**
\`\`\`json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "user"
  }
}
\`\`\`

## Event Endpoints

### GET /api/events
List all published events.

**Query Parameters:**
- `search` - Search by title or venue
- `date` - Filter by date (YYYY-MM-DD)
- `location` - Filter by location

**Response:**
\`\`\`json
{
  "events": [
    {
      "id": "uuid",
      "title": "Summer Music Festival",
      "slug": "summer-music-festival",
      "description": "...",
      "venue_name": "Central Park",
      "start_datetime": "2024-07-15T18:00:00Z",
      "ticket_types": [
        {
          "id": "uuid",
          "name": "VIP",
          "price": "150.00",
          "quantity_available": 50
        }
      ]
    }
  ]
}
\`\`\`

### GET /api/events/[slug]
Get event details by slug.

**Response:**
\`\`\`json
{
  "event": {
    "id": "uuid",
    "title": "Summer Music Festival",
    "description": "...",
    "venue_name": "Central Park",
    "venue_address": "123 Park Ave",
    "start_datetime": "2024-07-15T18:00:00Z",
    "end_datetime": "2024-07-15T23:00:00Z",
    "ticket_types": [...]
  }
}
\`\`\`

## Owner Event Endpoints

### POST /api/owner/events
Create a new event (Owner only).

**Request:**
\`\`\`json
{
  "title": "Summer Music Festival",
  "description": "Amazing summer event",
  "venue_name": "Central Park",
  "venue_address": "123 Park Ave",
  "start_datetime": "2024-07-15T18:00:00Z",
  "end_datetime": "2024-07-15T23:00:00Z",
  "currency": "USD",
  "ticket_types": [
    {
      "name": "VIP",
      "price": 150,
      "quantity_total": 100,
      "perks": ["Front row", "Meet & greet"]
    }
  ]
}
\`\`\`

### PUT /api/owner/events/[id]
Update event details.

### POST /api/owner/events/[id]/publish
Publish a draft event.

### GET /api/owner/events/[id]/sales
Get sales statistics for an event.

## Order & Ticketing Endpoints

### POST /api/orders/create
Create a new ticket order.

**Request:**
\`\`\`json
{
  "event_id": "uuid",
  "tickets": [
    {
      "ticket_type_id": "uuid",
      "quantity": 2
    }
  ],
  "buyer_name": "John Doe",
  "buyer_email": "john@example.com",
  "buyer_phone": "+254712345678"
}
\`\`\`

**Response:**
\`\`\`json
{
  "order": {
    "id": "uuid",
    "total_amount": "300.00",
    "status": "pending"
  }
}
\`\`\`

### POST /api/orders/[id]/confirm
Confirm order after payment.

### GET /api/tickets
Get user's tickets.

### GET /api/tickets/[id]
Get specific ticket details.

### GET /api/tickets/[id]/qr
Get QR code image for ticket.

## Payment Endpoints

### POST /api/payments/stripe/create-intent
Create Stripe payment intent.

**Request:**
\`\`\`json
{
  "order_id": "uuid"
}
\`\`\`

### POST /api/payments/mpesa/initiate
Initiate M-Pesa STK push.

**Request:**
\`\`\`json
{
  "order_id": "uuid",
  "phone_number": "254712345678"
}
\`\`\`

### POST /api/payments/paypal/create-order
Create PayPal order.

## Validation Endpoints

### POST /api/tickets/validate
Validate ticket QR code.

**Request:**
\`\`\`json
{
  "qr_token": "base64-encoded-token",
  "device_id": "scanner-device-id"
}
\`\`\`

**Response:**
\`\`\`json
{
  "valid": true,
  "ticket": {
    "id": "uuid",
    "buyer_name": "John Doe",
    "event_title": "Summer Music Festival",
    "ticket_type": "VIP"
  }
}
\`\`\`

## Admin Endpoints

### GET /api/admin/stats
Get system-wide statistics.

### GET /api/admin/owners
List all event owners.

### PATCH /api/admin/owners/[id]
Update owner status (approve/reject).

### GET /api/admin/events
List all events.

### PATCH /api/admin/events/[id]
Update event status.

### GET /api/admin/payouts
List all payout requests.

### POST /api/admin/payouts/[id]/process
Process a payout request.

## Payout Endpoints

### GET /api/owner/payouts
Get owner's payout history.

### POST /api/owner/payouts
Request a new payout.

**Request:**
\`\`\`json
{
  "period_start": "2024-01-01T00:00:00Z",
  "period_end": "2024-01-31T23:59:59Z"
}
\`\`\`

## Subscription Endpoints

### GET /api/owner/subscription
Get current subscription details.

### PATCH /api/owner/subscription
Update subscription plan.

**Request:**
\`\`\`json
{
  "plan_id": "premium"
}
\`\`\`

## Error Responses

All endpoints return errors in this format:

\`\`\`json
{
  "error": "Error message description"
}
\`\`\`

**Common Status Codes:**
- 200: Success
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Internal Server Error
