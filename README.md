# Ticketing Management System

A comprehensive event ticketing platform with multi-role support, payment integrations, QR code validation, and real-time analytics.

## Features

### Core Roles
- **Admin**: Platform management, owner approval, financial oversight, payout processing
- **Event Owner**: Event creation, ticket management, sales analytics, subscription management
- **User**: Event discovery, ticket purchasing, digital wallet
- **Security Staff**: QR code validation at venues

### Key Capabilities
- Multi-tier ticketing (VVIP, VIP, Regular, Early Bird)
- Multiple payment gateways (Stripe, M-Pesa, PayPal)
- Secure QR code generation and validation
- Real-time analytics and reporting
- Subscription management for event owners (Free, Basic, Premium, Enterprise)
- Automated payout system with commission handling
- Promo codes and dynamic pricing
- Group bookings
- Email and SMS notifications

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS v4
- **Backend**: Next.js API Routes, Server Actions
- **Database**: PostgreSQL (via Neon or Supabase)
- **Authentication**: Session-based with bcrypt password hashing
- **Payments**: Stripe, M-Pesa, PayPal
- **QR Codes**: HMAC-signed tokens with secure validation
- **UI Components**: shadcn/ui with Radix UI primitives

## Database Schema

The system uses a relational PostgreSQL database with the following core tables:

- `users` - User accounts with role-based access (admin, owner, user)
- `subscription_plans` - Available subscription tiers for event owners
- `owner_subscriptions` - Active subscriptions for event owners
- `events` - Event listings with venue and timing details
- `ticket_types` - Ticket tiers for each event
- `tickets` - Individual ticket purchases with QR tokens
- `orders` - Order records with payment tracking
- `payments` - Payment transactions and provider details
- `payouts` - Owner payout records with status tracking
- `payout_items` - Individual event sales included in payouts

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database (Neon or Supabase recommended)
- Stripe account for payments

### Installation

1. Clone the repository:
\`\`\`bash
git clone https://github.com/derksKCodes/TicketyHub.git
cd ticketyhub
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Set up environment variables:
\`\`\`bash
cp .env.example .env
# Edit .env with your configuration
\`\`\`

Required environment variables:
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Secret key for session encryption (min 32 chars)
- `QR_SECRET` - Secret key for QR token signing (min 32 chars)
- `STRIPE_SECRET_KEY` - Stripe secret key
- `STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe public key for client
- `NEXT_PUBLIC_APP_URL` - Your application URL

4. Set up the database:

The system includes SQL scripts in the `scripts/` folder that can be executed directly in v0:

- `001_initial_schema.sql` - Creates all database tables
- `002_seed_subscription_plans.sql` - Seeds subscription plans (Free, Basic, Premium, Enterprise)

Simply run these scripts in order using the v0 script runner.

5. Run the development server:
\`\`\`bash
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Project Structure

\`\`\`
├── app/                    # Next.js app directory
│   ├── (admin)/           # Admin dashboard routes
│   │   └── admin/
│   │       ├── dashboard/
│   │       ├── owners/
│   │       ├── events/
│   │       └── payouts/
│   ├── (owner)/           # Event owner dashboard routes
│   │   └── owner/
│   │       ├── dashboard/
│   │       ├── events/
│   │       ├── payouts/
│   │       └── subscription/
│   ├── (public)/          # Public-facing pages
│   │   ├── events/
│   │   ├── checkout/
│   │   └── tickets/
│   ├── api/               # API routes
│   │   ├── auth/
│   │   ├── events/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── tickets/
│   │   ├── admin/
│   │   └── owner/
│   ├── login/
│   ├── signup/
│   └── layout.tsx         # Root layout
├── components/            # React components
│   ├── ui/               # Reusable UI components (shadcn/ui)
│   ├── admin/            # Admin-specific components
│   ├── owner/            # Owner-specific components
│   └── public/           # Public-facing components
├── lib/                   # Utility libraries
│   ├── db.ts             # Database connection
│   ├── session.ts        # Session management
│   ├── qr.ts             # QR token generation
│   ├── types.ts          # TypeScript type definitions
│   └── hooks/            # React hooks
│       └── use-auth.ts   # Authentication hook
├── scripts/              # Database SQL scripts
│   ├── 001_initial_schema.sql
│   └── 002_seed_subscription_plans.sql
└── public/               # Static assets
\`\`\`

## User Flows

### Event Owner Registration
1. Sign up with email/password
2. Select role as "owner"
3. Admin reviews and approves owner account
4. Owner gains access to dashboard
5. Owner selects subscription plan (starts with Free tier)

### Event Creation
1. Owner creates event with details (title, description, venue, dates)
2. Owner adds ticket types with pricing and quantities
3. Owner publishes event (subject to subscription limits)
4. Event appears in public listings

### Ticket Purchase
1. User browses events
2. Selects event and ticket type
3. Enters buyer information
4. Chooses payment method (Stripe, M-Pesa, PayPal)
5. Completes payment
6. Receives ticket with QR code via email

### Ticket Validation
1. Security staff scans QR code at venue
2. System validates ticket authenticity
3. Marks ticket as used
4. Displays ticket holder information

### Payout Process
1. Owner requests payout for completed events
2. System calculates net amount (sales - platform fee - payment fees)
3. Admin reviews and approves payout
4. Funds transferred to owner's account

## Subscription Tiers

### Free
- 2 events per month
- 5% platform fee
- Basic analytics
- Email support

### Basic ($29/month)
- 10 events per month
- 3% platform fee
- Advanced analytics
- Priority support

### Premium ($99/month)
- Unlimited events
- 2% platform fee
- Real-time analytics
- Dedicated support
- Custom branding

### Enterprise (Custom)
- Unlimited events
- 1% platform fee
- White-label solution
- API access
- 24/7 support

## API Endpoints

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for complete API reference.

### Key Endpoints

**Authentication**
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

**Events**
- `GET /api/events` - List all events
- `GET /api/events/[slug]` - Get event details
- `POST /api/owner/events` - Create event (owner)

**Orders & Tickets**
- `POST /api/orders/create` - Create order
- `POST /api/orders/[id]/confirm` - Confirm payment
- `GET /api/tickets` - Get user tickets
- `POST /api/tickets/validate` - Validate QR code

**Payments**
- `POST /api/payments/stripe/create-intent` - Stripe payment
- `POST /api/payments/mpesa/initiate` - M-Pesa payment
- `POST /api/payments/paypal/create-order` - PayPal payment

**Payouts**
- `GET /api/owner/payouts` - Get payout history
- `POST /api/owner/payouts` - Request payout
- `GET /api/admin/payouts` - List all payouts (admin)
- `POST /api/admin/payouts/[id]/process` - Process payout (admin)

**Subscriptions**
- `GET /api/owner/subscription` - Get subscription details
- `PATCH /api/owner/subscription` - Update subscription

## QR Code System

Each ticket receives a unique, cryptographically signed QR token:

### Token Structure
\`\`\`
payload = { ticketId, eventId, issuedAt, nonce }
signature = HMAC-SHA256(payload, QR_SECRET)
token = base64url(payload) + "." + signature
\`\`\`

### Validation Process
1. Scanner sends QR token to `/api/tickets/validate`
2. Server verifies HMAC signature
3. Checks ticket exists and hasn't been used
4. Marks ticket as validated
5. Returns validation result with ticket details

## Payment Flow

### Stripe
1. User selects Stripe payment
2. System creates PaymentIntent
3. User enters card details
4. Stripe processes payment
5. Order confirmed, tickets generated

### M-Pesa (Kenya)
1. User selects M-Pesa payment
2. System initiates STK push
3. User enters PIN on phone
4. M-Pesa sends callback
5. Order confirmed, tickets generated

### PayPal
1. User selects PayPal payment
2. System creates PayPal order
3. User completes payment on PayPal
4. PayPal sends webhook
5. Order confirmed, tickets generated

## Payout System

### Calculation
\`\`\`
Gross Sales = Sum of all ticket sales for period
Platform Fee = Gross Sales × Subscription Fee Rate
Payment Fees = Sum of payment provider fees
Net Payout = Gross Sales - Platform Fee - Payment Fees
\`\`\`

### Process
1. Owner requests payout for date range
2. System calculates amounts and creates payout record
3. Admin reviews payout details
4. Admin processes payout (marks as paid)
5. Owner receives funds via selected method

## Security

- Passwords hashed with bcrypt (10 rounds)
- Session-based authentication with secure cookies
- HMAC-signed QR codes prevent forgery
- SQL injection prevention via parameterized queries
- XSS protection via React
- CSRF protection on state-changing operations
- Rate limiting on authentication endpoints
- Environment variables for secrets
- HTTPS enforced in production

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables in project settings
4. Connect PostgreSQL database (Neon or Supabase)
5. Deploy

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

### Docker

\`\`\`bash
docker build -t ticketing-system .
docker run -p 3000:3000 --env-file .env ticketing-system
\`\`\`

## Development

### Running Locally

\`\`\`bash
npm run dev
\`\`\`

### Type Checking

\`\`\`bash
npm run type-check
\`\`\`

### Linting

\`\`\`bash
npm run lint
\`\`\`

## Testing

### Test Accounts

After seeding the database, you can use these test accounts:

**Admin**
- Email: admin@example.com
- Password: admin123

**Event Owner**
- Email: owner@example.com
- Password: owner123

**User**
- Email: user@example.com
- Password: user123

## Roadmap

### Phase 1 - MVP
- User authentication and roles
- Event creation and management
- Ticket purchasing with Stripe
- QR generation and validation
- Basic admin dashboard
- Owner dashboard with analytics

### Phase 2 - Complete 
- Multiple payment providers (M-Pesa, PayPal)
- Subscription tiers for owners
- Payout system with admin approval
- Enhanced analytics
- Email notifications

### Phase 3 - Planned
- Mobile apps (React Native)
- Offline QR validation
- Promo codes and discounts
- Seating charts
- Affiliate system
- Multi-language support
- SMS notifications
- Advanced reporting

## Support

For issues or questions:
- Check [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- Check [DEPLOYMENT.md](./DEPLOYMENT.md)
- Open an issue in the repository

## License

Proprietary - All rights reserved
