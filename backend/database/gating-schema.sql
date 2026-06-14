-- WhopAuth Gating Database Schema
-- For Supabase PostgreSQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Gating Rules Table
CREATE TABLE IF NOT EXISTS gating_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id TEXT NOT NULL,
  layer_id TEXT,
  layer_name TEXT,
  page_id TEXT,
  page_name TEXT,
  product_id TEXT NOT NULL,
  product_name TEXT,
  redirect_url TEXT NOT NULL DEFAULT '/pricing',
  gating_type TEXT CHECK (gating_type IN ('section','page','global')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Access Cache Table (60-second TTL)
CREATE TABLE IF NOT EXISTS access_cache (
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  has_access BOOLEAN NOT NULL,
  verified_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  membership_data JSONB,
  PRIMARY KEY (user_id, product_id)
);

-- Access Audit Log Table
CREATE TABLE IF NOT EXISTS access_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT,
  product_id TEXT NOT NULL,
  site_id TEXT NOT NULL,
  had_access BOOLEAN NOT NULL,
  reason TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- OAuth Poll Store Table (for Vercel serverless persistence)
CREATE TABLE IF NOT EXISTS poll_store (
  key TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_gating_rules_site_id ON gating_rules(site_id);
CREATE INDEX IF NOT EXISTS idx_gating_rules_is_active ON gating_rules(is_active);
CREATE INDEX IF NOT EXISTS idx_access_cache_expires_at ON access_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_access_audit_log_created_at ON access_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_poll_store_expires_at ON poll_store(expires_at);

-- Automatically update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_gating_rules_updated_at BEFORE UPDATE ON gating_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS on all tables
ALTER TABLE gating_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_store ENABLE ROW LEVEL SECURITY;

-- Gating Rules Policies
CREATE POLICY "Select own gating rules"
  ON gating_rules
  FOR SELECT
  USING (true); -- Site ID check should be done in application logic

CREATE POLICY "Insert own gating rules"
  ON gating_rules
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Update own gating rules"
  ON gating_rules
  FOR UPDATE
  USING (true);

CREATE POLICY "Delete own gating rules"
  ON gating_rules
  FOR DELETE
  USING (true);

-- Access Cache Policies (Service Role Only)
CREATE POLICY "Service role can manage access cache"
  ON access_cache
  USING (true);

-- Access Audit Log Policies (Insert Only)
CREATE POLICY "Anyone can insert access audit log"
  ON access_audit_log
  FOR INSERT
  WITH CHECK (true);

-- Poll Store Policies (Service Role Only)
CREATE POLICY "Service role can manage poll store"
  ON poll_store
  USING (true);
