-- Seed subscription plans for event owners

INSERT INTO subscription_plans (id, name, tier, monthly_fee, max_events_per_month, commission_rate, features) VALUES
(
    uuid_generate_v4(),
    'Free Tier',
    'FREE',
    0.00,
    2,
    15.00,
    '["Up to 2 events per month", "15% commission per ticket", "Basic analytics", "Email support"]'::jsonb
),
(
    uuid_generate_v4(),
    'Basic Plan',
    'BASIC',
    29.99,
    10,
    10.00,
    '["Up to 10 events per month", "10% commission per ticket", "Advanced analytics", "Priority email support", "Custom event branding"]'::jsonb
),
(
    uuid_generate_v4(),
    'Premium Plan',
    'PREMIUM',
    99.99,
    NULL,
    5.00,
    '["Unlimited events", "5% commission per ticket", "Real-time analytics", "24/7 phone support", "Custom branding", "Promo codes", "Early payout access"]'::jsonb
),
(
    uuid_generate_v4(),
    'Enterprise Plan',
    'ENTERPRISE',
    299.99,
    NULL,
    3.00,
    '["Unlimited events", "3% commission per ticket", "Advanced analytics & reporting", "Dedicated account manager", "White-label solution", "API access", "Custom integrations", "Same-day payouts"]'::jsonb
);
