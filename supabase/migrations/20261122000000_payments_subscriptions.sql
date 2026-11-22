-- Migration: 20261122000000_payments_subscriptions.sql
-- Payments and Subscriptions schema for Neurovia with Row Level Security

CREATE TABLE IF NOT EXISTS payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    order_id text UNIQUE NOT NULL,
    payment_id text UNIQUE,
    amount integer NOT NULL, -- amount in paise
    currency text DEFAULT 'INR' NOT NULL,
    plan_id text NOT NULL CHECK (plan_id IN ('normal', 'lite', 'pro')),
    interval text NOT NULL CHECK (interval IN ('monthly', 'yearly')),
    status text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'captured', 'failed', 'refunded')),
    receipt text,
    signature text,
    raw_response jsonb,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

CREATE TABLE IF NOT EXISTS subscriptions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    plan_id text NOT NULL CHECK (plan_id IN ('normal', 'lite', 'pro')),
    interval text NOT NULL CHECK (interval IN ('monthly', 'yearly')),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
    current_period_start timestamptz DEFAULT now() NOT NULL,
    current_period_end timestamptz NOT NULL,
    payment_id text REFERENCES payments(payment_id) ON DELETE SET NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON subscriptions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_period_end ON subscriptions(current_period_end);

-- Enable Row Level Security
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Secure RLS Policies: Authenticated users can only read their own records
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'payments' AND policyname = 'Users can read own payments'
    ) THEN
        CREATE POLICY "Users can read own payments"
            ON payments
            FOR SELECT
            TO authenticated
            USING (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'subscriptions' AND policyname = 'Users can read own subscriptions'
    ) THEN
        CREATE POLICY "Users can read own subscriptions"
            ON subscriptions
            FOR SELECT
            TO authenticated
            USING (auth.uid() = user_id);
    END IF;
END
$$;
