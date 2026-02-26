-- RentPulse Schema

-- Landlords / Property Managers
CREATE TABLE landlords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  company_name TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Properties
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id UUID NOT NULL REFERENCES landlords(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT '',
  zip TEXT NOT NULL DEFAULT '',
  unit_count INTEGER NOT NULL DEFAULT 1,
  property_type TEXT NOT NULL DEFAULT 'residential', -- residential, commercial, mixed
  monthly_target_rent INTEGER NOT NULL DEFAULT 0, -- total expected rent in cents
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Units
CREATE TABLE units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  unit_number TEXT NOT NULL,
  bedrooms INTEGER NOT NULL DEFAULT 1,
  bathrooms NUMERIC(3,1) NOT NULL DEFAULT 1,
  sqft INTEGER,
  monthly_rent_cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'vacant', -- occupied, vacant, maintenance, listed
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tenants
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id UUID NOT NULL REFERENCES landlords(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Leases
CREATE TABLE leases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  monthly_rent_cents INTEGER NOT NULL,
  deposit_cents INTEGER NOT NULL DEFAULT 0,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active, expired, terminated, pending_renewal
  auto_renew BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Rent Payments
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lease_id UUID NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  due_date DATE NOT NULL,
  paid_date DATE,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, paid, late, partial, waived
  method TEXT, -- check, cash, transfer, online
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Maintenance Requests
CREATE TABLE maintenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id),
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium', -- low, medium, high, emergency
  status TEXT NOT NULL DEFAULT 'open', -- open, in_progress, completed, cancelled
  cost_cents INTEGER DEFAULT 0,
  reported_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- Enable RLS
ALTER TABLE landlords ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE leases ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance ENABLE ROW LEVEL SECURITY;

-- Policies (anon access for MVP)
CREATE POLICY "anon_all" ON landlords FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON properties FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON units FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON tenants FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON leases FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON payments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON maintenance FOR ALL USING (true) WITH CHECK (true);
