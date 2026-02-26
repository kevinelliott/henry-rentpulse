import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const sb = getServiceClient();
  const table = path[0];
  const id = path[1];
  const url = new URL(req.url);
  const landlordId = url.searchParams.get("landlord_id");

  if (table === "analytics" && landlordId) {
    return getAnalytics(sb, landlordId);
  }

  const tables: Record<string, string> = {
    landlords: "landlords",
    properties: "properties",
    units: "units",
    tenants: "tenants",
    leases: "leases",
    payments: "payments",
    maintenance: "maintenance",
  };

  if (!tables[table]) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (id) {
    let q = sb.from(tables[table]).select("*").eq("id", id).single();
    const { data, error } = await q;
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
  }

  let q = sb.from(tables[table]).select("*");
  if (landlordId) {
    if (table === "properties" || table === "tenants") {
      q = q.eq("landlord_id", landlordId);
    }
  }
  const propId = url.searchParams.get("property_id");
  if (propId && table === "units") q = q.eq("property_id", propId);

  const unitId = url.searchParams.get("unit_id");
  if (unitId && (table === "leases" || table === "maintenance")) q = q.eq("unit_id", unitId);

  const leaseId = url.searchParams.get("lease_id");
  if (leaseId && table === "payments") q = q.eq("lease_id", leaseId);

  q = q.order("created_at", { ascending: false });
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const sb = getServiceClient();
  const table = path[0];
  const body = await req.json();

  const { data, error } = await sb.from(table).insert(body).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const sb = getServiceClient();
  const table = path[0];
  const id = path[1];
  const body = await req.json();

  const { data, error } = await sb.from(table).update(body).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const sb = getServiceClient();
  const table = path[0];
  const id = path[1];

  const { error } = await sb.from(table).delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

async function getAnalytics(sb: ReturnType<typeof getServiceClient>, landlordId: string) {
  // Get all properties for this landlord
  const { data: properties } = await sb.from("properties").select("id").eq("landlord_id", landlordId);
  const propIds = (properties || []).map((p: { id: string }) => p.id);

  if (!propIds.length) {
    return NextResponse.json({
      totalUnits: 0, occupiedUnits: 0, vacantUnits: 0, occupancyRate: 0,
      monthlyRevenue: 0, expectedRevenue: 0, collectionRate: 0,
      vacancyCostPerDay: 0, upcomingLeaseExpirations: [],
      tenantScores: [], maintenanceSummary: { open: 0, inProgress: 0, totalCost: 0 },
      revenueByProperty: [],
    });
  }

  // Get all units
  const { data: units } = await sb.from("units").select("*").in("property_id", propIds);
  const allUnits = units || [];
  const occupied = allUnits.filter((u: { status: string }) => u.status === "occupied");
  const vacant = allUnits.filter((u: { status: string }) => u.status === "vacant");
  const unitIds = allUnits.map((u: { id: string }) => u.id);

  // Vacancy cost: sum of vacant unit rents / 30
  const vacancyCostPerDay = vacant.reduce((sum: number, u: { monthly_rent_cents: number }) => sum + u.monthly_rent_cents, 0) / 3000;

  // Get active leases
  const { data: leases } = await sb.from("leases").select("*").in("unit_id", unitIds).eq("status", "active");
  const activeLeases = leases || [];

  // Upcoming lease expirations (next 90 days)
  const now = new Date();
  const in90 = new Date(now.getTime() + 90 * 86400000);
  const upcomingExpirations = activeLeases
    .filter((l: { end_date: string }) => new Date(l.end_date) <= in90 && new Date(l.end_date) >= now)
    .sort((a: { end_date: string }, b: { end_date: string }) => new Date(a.end_date).getTime() - new Date(b.end_date).getTime());

  // Get tenants for lease info
  const tenantIds = [...new Set(activeLeases.map((l: { tenant_id: string }) => l.tenant_id))];
  const { data: tenants } = tenantIds.length ? await sb.from("tenants").select("*").in("id", tenantIds) : { data: [] };
  const tenantMap = Object.fromEntries((tenants || []).map((t: { id: string; name: string }) => [t.id, t.name]));

  // Get unit info for lease context
  const unitMap = Object.fromEntries(allUnits.map((u: { id: string; unit_number: string; property_id: string }) => [u.id, u]));

  // Payments this month
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
  const leaseIds = activeLeases.map((l: { id: string }) => l.id);
  const { data: payments } = leaseIds.length
    ? await sb.from("payments").select("*").in("lease_id", leaseIds).gte("due_date", monthStart).lte("due_date", monthEnd)
    : { data: [] };

  const allPayments = payments || [];
  const paidAmount = allPayments.filter((p: { status: string }) => p.status === "paid").reduce((s: number, p: { amount_cents: number }) => s + p.amount_cents, 0);
  const expectedAmount = activeLeases.reduce((s: number, l: { monthly_rent_cents: number }) => s + l.monthly_rent_cents, 0);

  // Tenant payment scoring (all-time)
  const { data: allPaymentsEver } = leaseIds.length
    ? await sb.from("payments").select("*").in("lease_id", leaseIds)
    : { data: [] };

  const tenantScores = activeLeases.map((lease: { id: string; tenant_id: string; monthly_rent_cents: number }) => {
    const leasePayments = (allPaymentsEver || []).filter((p: { lease_id: string }) => p.lease_id === lease.id);
    const total = leasePayments.length;
    const onTime = leasePayments.filter((p: { paid_date: string | null; due_date: string; status: string }) =>
      p.status === "paid" && p.paid_date && p.paid_date <= p.due_date
    ).length;
    const late = leasePayments.filter((p: { status: string }) => p.status === "late").length;
    const score = total ? Math.round((onTime / total) * 100) : 100;
    return {
      tenantName: tenantMap[lease.tenant_id] || "Unknown",
      score,
      totalPayments: total,
      onTime,
      late,
      grade: score >= 95 ? "A" : score >= 85 ? "B" : score >= 70 ? "C" : score >= 50 ? "D" : "F",
    };
  });

  // Maintenance summary
  const { data: maint } = unitIds.length
    ? await sb.from("maintenance").select("*").in("unit_id", unitIds)
    : { data: [] };
  const allMaint = maint || [];

  // Revenue by property
  const propData = (properties || []).map((p: { id: string }) => {
    const pUnits = allUnits.filter((u: { property_id: string }) => u.property_id === p.id);
    const pUnitIds = pUnits.map((u: { id: string }) => u.id);
    const pLeases = activeLeases.filter((l: { unit_id: string }) => pUnitIds.includes(l.unit_id));
    const pExpected = pLeases.reduce((s: number, l: { monthly_rent_cents: number }) => s + l.monthly_rent_cents, 0);
    const pOccupied = pUnits.filter((u: { status: string }) => u.status === "occupied").length;
    return { propertyId: p.id, totalUnits: pUnits.length, occupied: pOccupied, expectedRevenue: pExpected };
  });

  return NextResponse.json({
    totalUnits: allUnits.length,
    occupiedUnits: occupied.length,
    vacantUnits: vacant.length,
    occupancyRate: allUnits.length ? Math.round((occupied.length / allUnits.length) * 100) : 0,
    monthlyRevenue: paidAmount,
    expectedRevenue: expectedAmount,
    collectionRate: expectedAmount ? Math.round((paidAmount / expectedAmount) * 100) : 0,
    vacancyCostPerDay: Math.round(vacancyCostPerDay),
    upcomingLeaseExpirations: upcomingExpirations.map((l: { id: string; tenant_id: string; unit_id: string; end_date: string; monthly_rent_cents: number }) => ({
      leaseId: l.id,
      tenantName: tenantMap[l.tenant_id] || "Unknown",
      unitNumber: unitMap[l.unit_id]?.unit_number || "?",
      endDate: l.end_date,
      monthlyRent: l.monthly_rent_cents,
    })),
    tenantScores: tenantScores.sort((a: { score: number }, b: { score: number }) => a.score - b.score),
    maintenanceSummary: {
      open: allMaint.filter((m: { status: string }) => m.status === "open").length,
      inProgress: allMaint.filter((m: { status: string }) => m.status === "in_progress").length,
      totalCost: allMaint.reduce((s: number, m: { cost_cents: number }) => s + (m.cost_cents || 0), 0),
    },
    revenueByProperty: propData,
  });
}
