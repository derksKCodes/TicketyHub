# Deployment Guide

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database
- Redis instance (optional for production)
- Payment provider accounts (Stripe, M-Pesa, PayPal)

## Environment Variables

Create a `.env` file based on `.env.example`:

\`\`\`bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ticketing

# Session
SESSION_SECRET=your-random-secret-key-min-32-chars

# QR Code Security
QR_SECRET=your-qr-secret-key-min-32-chars

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# M-Pesa
MPESA_CONSUMER_KEY=your-mpesa-consumer-key
MPESA_CONSUMER_SECRET=your-mpesa-consumer-secret
MPESA_SHORTCODE=your-shortcode
MPESA_PASSKEY=your-passkey
MPESA_CALLBACK_URL=https://yourdomain.com/api/payments/mpesa/callback
MPESA_ENV=sandbox # or production

# PayPal
PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret
PAYPAL_MODE=sandbox # or live

# App
NEXT_PUBLIC_APP_URL=https://yourdomain.com
\`\`\`

## Database Setup

1. Create PostgreSQL database:
\`\`\`bash
createdb ticketing
\`\`\`

2. Run migrations:
\`\`\`bash
npm run db:migrate
\`\`\`

3. Seed subscription plans:
\`\`\`bash
npm run db:seed
\`\`\`

## Local Development

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Run development server:
\`\`\`bash
npm run dev
\`\`\`

3. Access the application:
- User interface: http://localhost:3000
- Admin panel: http://localhost:3000/admin
- Owner dashboard: http://localhost:3000/owner

## Production Deployment

### Option 1: Vercel (Recommended)

1. Push code to GitHub

2. Import project to Vercel:
\`\`\`bash
vercel
\`\`\`

3. Add environment variables in Vercel dashboard

4. Connect PostgreSQL database (Vercel Postgres or external)

5. Deploy:
\`\`\`bash
vercel --prod
\`\`\`

### Option 2: Docker

1. Build Docker image:
\`\`\`bash
docker build -t ticketing-system .
\`\`\`

2. Run container:
\`\`\`bash
docker run -p 3000:3000 --env-file .env ticketing-system
\`\`\`

### Option 3: Traditional VPS

1. Install Node.js and PostgreSQL on server

2. Clone repository:
\`\`\`bash
git clone your-repo-url
cd ticketing-system
\`\`\`

3. Install dependencies:
\`\`\`bash
npm install
\`\`\`

4. Build application:
\`\`\`bash
npm run build
\`\`\`

5. Run with PM2:
\`\`\`bash
pm2 start npm --name "ticketing" -- start
\`\`\`

## Database Migrations

The system uses SQL scripts in the `scripts/` folder:

- `001_initial_schema.sql` - Creates all tables
- `002_seed_subscription_plans.sql` - Seeds subscription plans

Run scripts in order using the script runner or directly via psql.

## Payment Provider Setup

### Stripe

1. Create account at https://stripe.com
2. Get API keys from Dashboard > Developers > API keys
3. Set up webhooks for payment events

### M-Pesa (Kenya)

1. Register at https://developer.safaricom.co.ke
2. Create app and get credentials
3. Configure C2B and B2C APIs
4. Set callback URLs

### PayPal

1. Create business account at https://paypal.com
2. Get API credentials from Developer Dashboard
3. Configure webhooks for payment notifications

## Security Checklist

- [ ] Change all default secrets and keys
- [ ] Enable HTTPS in production
- [ ] Set secure session cookies
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Set up monitoring and alerts
- [ ] Regular database backups
- [ ] Keep dependencies updated

## Monitoring

Recommended monitoring tools:

- **Errors**: Sentry
- **Performance**: Vercel Analytics or New Relic
- **Uptime**: UptimeRobot
- **Logs**: Papertrail or Logtail

## Backup Strategy

1. **Database**: Daily automated backups
2. **Files**: S3 or similar object storage
3. **Retention**: 30 days minimum

## Scaling Considerations

- Use connection pooling for database
- Implement Redis for session storage
- Use CDN for static assets
- Consider read replicas for heavy queries
- Implement queue system for background jobs

## Support

For issues or questions:
- Check documentation in README.md
- Review API documentation
- Contact support team
