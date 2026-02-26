"use client";
import { useState, useEffect, useCallback } from "react";

// Types
interface Landlord { id: string; name: string; email: string; company_name: string; }
interface Property { id: string; landlord_id: string; name: string; address: string; city: string; state: string; zip: string; unit_count: number; property_type: string; }
interface Unit { id: string; property_id: string; unit_number: string; bedrooms: number; bathrooms: number; sqft: number; monthly_rent_cents: number; status: string; }
interface Tenant { id: string; landlord_id: string; name: string; email: string; phone: string; }
interface Lease { id: string; unit_id: string; tenant_id: string; monthly_rent_cents: number; deposit_cents: number; start_date: string; end_date: string; status: string; }
interface Payment { id: string; lease_id: string; amount_cents: number; due_date: string; paid_date: string | null; status: string; method: string; notes: string; }
interface Maintenance { id: string; unit_id: string; tenant_id: string; title: string; description: string; priority: string; status: string; cost_cents: number; reported_at: string; resolved_at: string | null; }
interface Analytics {
  totalUnits: number; occupiedUnits: number; vacantUnits: number; occupancyRate: number;
  monthlyRevenue: number; expectedRevenue: number; collectionRate: number;
  vacancyCostPerDay: number;
  upcomingLeaseExpirations: { leaseId: string; tenantName: string; unitNumber: string; endDate: string; monthlyRent: number }[];
  tenantScores: { tenantName: string; score: number; totalPayments: number; onTime: number; late: number; grade: string }[];
  maintenanceSummary: { open: number; inProgress: number; totalCost: number };
  revenueByProperty: { propertyId: string; totalUnits: number; occupied: number; expectedRevenue: number }[];
}

const API = async (path: string, opts?: RequestInit) => {
  const r = await fetch(`/api/${path}`, { ...opts, headers: { "Content-Type": "application/json", ...opts?.headers } });
  return r.json();
};
const fmt = (cents: number) => "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

// Landing Page
function Landing({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700">
        <nav className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">🏠 RentPulse</h1>
          <button onClick={onGetStarted} className="bg-white text-emerald-700 px-5 py-2 rounded-full font-semibold hover:bg-emerald-50 transition">Get Started Free</button>
        </nav>
        <div className="max-w-4xl mx-auto px-6 py-24 text-center">
          <h2 className="text-5xl font-extrabold mb-6 leading-tight">
            Know your properties.<br />
            <span className="text-yellow-300">Not just your rent roll.</span>
          </h2>
          <p className="text-xl opacity-90 mb-4 max-w-2xl mx-auto">
            Vacancy cost calculator. Tenant payment scoring. Lease expiration alerts. Rent collection tracking.
            Built for landlords with 1-50 units who want insights, not enterprise software.
          </p>
          <p className="text-lg opacity-80 mb-8">
            Competitors charge <span className="line-through">$55-200/mo</span>. RentPulse is <span className="text-yellow-300 font-bold">$15/mo</span>.
          </p>
          <button onClick={onGetStarted} className="bg-white text-emerald-700 px-8 py-4 rounded-full text-lg font-bold hover:bg-emerald-50 transition shadow-lg">
            Start Managing Smarter →
          </button>
          <p className="mt-4 opacity-60 text-sm">Free tier: 2 properties, 5 units. No credit card.</p>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 py-20">
        <h3 className="text-3xl font-bold text-center mb-12">Domain intelligence, not just data entry</h3>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: "💸", title: "Vacancy Cost Calculator", desc: "See exactly how much empty units cost you per day. Prioritize which vacancies to fill first based on revenue impact." },
            { icon: "📊", title: "Tenant Payment Scoring", desc: "Every tenant gets an A-F grade based on payment history. Spot chronic late payers. Know who to renew and who to replace." },
            { icon: "⏰", title: "Lease Expiration Radar", desc: "See all leases expiring in the next 90 days. Never get surprised by a move-out again. Plan renewals proactively." },
            { icon: "💰", title: "Collection Rate Tracking", desc: "Know your actual vs expected revenue in real-time. See collection rates by property, by month, by tenant." },
            { icon: "🔧", title: "Maintenance Cost Tracking", desc: "Log requests, track costs, see which units eat the most money. Calculate true unit profitability." },
            { icon: "📈", title: "Property Comparison", desc: "Compare occupancy, revenue, and maintenance costs across properties. Double down on winners." },
          ].map((f, i) => (
            <div key={i} className="bg-gray-900 p-6 rounded-xl border border-gray-800 hover:border-emerald-600 transition">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h4 className="font-bold text-lg mb-2">{f.title}</h4>
              <p className="text-gray-400 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gray-900 py-20">
        <div className="max-w-4xl mx-auto px-6">
          <h3 className="text-3xl font-bold text-center mb-12">Why landlords switch to RentPulse</h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              { name: "Buildium", price: "$55/mo", note: "Overkill for small portfolios" },
              { name: "Rentec Direct", price: "$45/mo", note: "Clunky, no intelligence" },
              { name: "RentPulse", price: "$15/mo", note: "Built for smart landlords", highlight: true },
            ].map((c, i) => (
              <div key={i} className={`p-6 rounded-xl ${c.highlight ? "bg-emerald-900 border-2 border-emerald-500" : "bg-gray-800"}`}>
                <div className={`text-xl font-bold mb-1 ${c.highlight ? "text-emerald-400" : "text-red-400"}`}>{c.name}</div>
                <div className={`text-3xl font-extrabold ${c.highlight ? "text-emerald-300" : "text-red-300"}`}>{c.price}</div>
                <p className="text-sm text-gray-400 mt-2">{c.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-6 py-20">
        <h3 className="text-3xl font-bold text-center mb-8">Pricing</h3>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { tier: "Starter", price: "Free", features: ["2 properties", "5 units", "Basic analytics", "Payment tracking"], cta: "Get Started" },
            { tier: "Landlord", price: "$15/mo", features: ["10 properties", "50 units", "Tenant scoring", "Vacancy calculator", "Lease radar", "Email alerts"], cta: "Start Free Trial", pop: true },
            { tier: "Portfolio", price: "$39/mo", features: ["Unlimited properties", "Unlimited units", "Everything in Landlord", "CSV export", "Multi-user access", "Priority support"], cta: "Contact Us" },
          ].map((p, i) => (
            <div key={i} className={`p-6 rounded-xl border ${p.pop ? "border-emerald-500 bg-emerald-950" : "border-gray-800 bg-gray-900"}`}>
              {p.pop && <div className="text-emerald-400 text-xs font-bold mb-2">MOST POPULAR</div>}
              <h4 className="text-xl font-bold">{p.tier}</h4>
              <div className="text-3xl font-extrabold my-3">{p.price}</div>
              <ul className="text-sm text-gray-400 space-y-2 mb-6">
                {p.features.map((f, j) => <li key={j}>✓ {f}</li>)}
              </ul>
              <button onClick={onGetStarted} className={`w-full py-2 rounded-lg font-semibold ${p.pop ? "bg-emerald-600 hover:bg-emerald-500" : "bg-gray-800 hover:bg-gray-700"} transition`}>
                {p.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      <footer className="text-center text-gray-500 text-sm py-8 border-t border-gray-800">
        © 2026 RentPulse. Built for landlords who want to know their numbers.
      </footer>
    </div>
  );
}

// Dashboard
type Tab = "dashboard" | "properties" | "tenants" | "payments" | "maintenance";

function Dashboard({ landlord }: { landlord: Landlord }) {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [leases, setLeases] = useState<Lease[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [maintenance, setMaintenance] = useState<Maintenance[]>([]);
  const [selectedProp, setSelectedProp] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [a, p, t] = await Promise.all([
      API(`analytics?landlord_id=${landlord.id}`),
      API(`properties?landlord_id=${landlord.id}`),
      API(`tenants?landlord_id=${landlord.id}`),
    ]);
    setAnalytics(a);
    setProperties(p);
    setTenants(t);
  }, [landlord.id]);

  useEffect(() => { load(); }, [load]);

  const loadPropertyDetail = async (propId: string) => {
    setSelectedProp(propId);
    const u = await API(`units?property_id=${propId}`);
    setUnits(u);
    // Load leases and maintenance for all units
    const unitIds = (u as Unit[]).map((unit: Unit) => unit.id);
    const allLeases: Lease[] = [];
    const allMaint: Maintenance[] = [];
    for (const uid of unitIds) {
      const [l, m] = await Promise.all([API(`leases?unit_id=${uid}`), API(`maintenance?unit_id=${uid}`)]);
      allLeases.push(...l);
      allMaint.push(...m);
    }
    setLeases(allLeases);
    setMaintenance(allMaint);
    // Load payments for leases
    const allPay: Payment[] = [];
    for (const lid of allLeases.map((l: Lease) => l.id)) {
      const pay = await API(`payments?lease_id=${lid}`);
      allPay.push(...pay);
    }
    setPayments(allPay);
  };

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "properties", label: "Properties", icon: "🏠" },
    { id: "tenants", label: "Tenants", icon: "👥" },
    { id: "payments", label: "Payments", icon: "💰" },
    { id: "maintenance", label: "Maintenance", icon: "🔧" },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <nav className="bg-gray-900 border-b border-gray-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-bold">🏠 RentPulse</h1>
          <div className="flex gap-1">
            {tabs.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${tab === t.id ? "bg-emerald-600" : "hover:bg-gray-800"}`}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="text-sm text-gray-400">{landlord.company_name || landlord.name}</div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {tab === "dashboard" && analytics && <DashboardView analytics={analytics} properties={properties} />}
        {tab === "properties" && (
          <PropertiesView
            landlord={landlord} properties={properties} units={units}
            selectedProp={selectedProp} onSelectProp={loadPropertyDetail}
            onRefresh={load}
          />
        )}
        {tab === "tenants" && <TenantsView landlord={landlord} tenants={tenants} onRefresh={load} />}
        {tab === "payments" && <PaymentsView leases={leases} payments={payments} tenants={tenants} onRefresh={() => selectedProp && loadPropertyDetail(selectedProp)} />}
        {tab === "maintenance" && <MaintenanceView units={units} maintenance={maintenance} tenants={tenants} onRefresh={() => selectedProp && loadPropertyDetail(selectedProp)} />}
      </main>
    </div>
  );
}

// Dashboard View
function DashboardView({ analytics, properties }: { analytics: Analytics; properties: Property[] }) {
  const propMap = Object.fromEntries(properties.map(p => [p.id, p]));
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const monthlyVacancyCost = analytics.vacancyCostPerDay * daysInMonth;

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">Portfolio Overview</h2>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Occupancy Rate", value: `${analytics.occupancyRate}%`, sub: `${analytics.occupiedUnits}/${analytics.totalUnits} units`, color: analytics.occupancyRate >= 90 ? "text-emerald-400" : analytics.occupancyRate >= 75 ? "text-yellow-400" : "text-red-400" },
          { label: "Monthly Revenue", value: fmt(analytics.monthlyRevenue), sub: `of ${fmt(analytics.expectedRevenue)} expected`, color: "text-emerald-400" },
          { label: "Collection Rate", value: `${analytics.collectionRate}%`, sub: "this month", color: analytics.collectionRate >= 95 ? "text-emerald-400" : analytics.collectionRate >= 80 ? "text-yellow-400" : "text-red-400" },
          { label: "Vacancy Cost", value: `${fmt(analytics.vacancyCostPerDay * 100)}/day`, sub: `~${fmt(monthlyVacancyCost * 100)}/mo lost`, color: "text-red-400" },
        ].map((m, i) => (
          <div key={i} className="bg-gray-900 rounded-xl p-5 border border-gray-800">
            <div className="text-sm text-gray-400 mb-1">{m.label}</div>
            <div className={`text-2xl font-bold ${m.color}`}>{m.value}</div>
            <div className="text-xs text-gray-500 mt-1">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Lease Expiration Radar */}
      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
        <h3 className="text-lg font-bold mb-4">⏰ Lease Expiration Radar <span className="text-sm font-normal text-gray-400">(next 90 days)</span></h3>
        {analytics.upcomingLeaseExpirations.length === 0 ? (
          <p className="text-gray-500">No leases expiring in the next 90 days. 🎉</p>
        ) : (
          <div className="space-y-3">
            {analytics.upcomingLeaseExpirations.map((l, i) => {
              const daysLeft = Math.ceil((new Date(l.endDate).getTime() - Date.now()) / 86400000);
              const urgency = daysLeft <= 14 ? "bg-red-900 border-red-700" : daysLeft <= 30 ? "bg-yellow-900 border-yellow-700" : "bg-gray-800 border-gray-700";
              return (
                <div key={i} className={`flex items-center justify-between p-3 rounded-lg border ${urgency}`}>
                  <div>
                    <span className="font-medium">{l.tenantName}</span>
                    <span className="text-gray-400 ml-2">Unit {l.unitNumber}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm">{fmt(l.monthlyRent)}/mo</div>
                    <div className={`text-xs ${daysLeft <= 14 ? "text-red-400" : daysLeft <= 30 ? "text-yellow-400" : "text-gray-400"}`}>
                      {daysLeft} days left
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tenant Payment Scores */}
      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
        <h3 className="text-lg font-bold mb-4">📊 Tenant Payment Scores</h3>
        {analytics.tenantScores.length === 0 ? (
          <p className="text-gray-500">No payment data yet. Record payments to see tenant scores.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {analytics.tenantScores.map((t, i) => {
              const gradeColor: Record<string, string> = { A: "text-emerald-400 bg-emerald-950", B: "text-blue-400 bg-blue-950", C: "text-yellow-400 bg-yellow-950", D: "text-orange-400 bg-orange-950", F: "text-red-400 bg-red-950" };
              return (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className={`text-lg font-bold px-2 py-1 rounded ${gradeColor[t.grade] || ""}`}>{t.grade}</span>
                    <div>
                      <div className="font-medium">{t.tenantName}</div>
                      <div className="text-xs text-gray-400">{t.onTime}/{t.totalPayments} on time • {t.late} late</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">{t.score}%</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Maintenance Summary */}
      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
        <h3 className="text-lg font-bold mb-4">🔧 Maintenance Summary</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div><div className="text-2xl font-bold text-yellow-400">{analytics.maintenanceSummary.open}</div><div className="text-sm text-gray-400">Open</div></div>
          <div><div className="text-2xl font-bold text-blue-400">{analytics.maintenanceSummary.inProgress}</div><div className="text-sm text-gray-400">In Progress</div></div>
          <div><div className="text-2xl font-bold text-gray-400">{fmt(analytics.maintenanceSummary.totalCost)}</div><div className="text-sm text-gray-400">Total Cost</div></div>
        </div>
      </div>

      {/* Revenue by Property */}
      {analytics.revenueByProperty.length > 0 && (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <h3 className="text-lg font-bold mb-4">📈 Revenue by Property</h3>
          <div className="space-y-3">
            {analytics.revenueByProperty.map((r, i) => {
              const prop = propMap[r.propertyId];
              const occupancy = r.totalUnits ? Math.round((r.occupied / r.totalUnits) * 100) : 0;
              return (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                  <div>
                    <div className="font-medium">{prop?.name || "Unknown"}</div>
                    <div className="text-xs text-gray-400">{r.occupied}/{r.totalUnits} occupied ({occupancy}%)</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-emerald-400">{fmt(r.expectedRevenue)}/mo</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// Properties View
function PropertiesView({ landlord, properties, units, selectedProp, onSelectProp, onRefresh }: {
  landlord: Landlord; properties: Property[]; units: Unit[];
  selectedProp: string | null; onSelectProp: (id: string) => void; onRefresh: () => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [showAddUnit, setShowAddUnit] = useState(false);
  const [form, setForm] = useState({ name: "", address: "", city: "", state: "", zip: "", property_type: "residential" });
  const [unitForm, setUnitForm] = useState({ unit_number: "", bedrooms: 1, bathrooms: 1, sqft: 0, monthly_rent_cents: 0 });

  const addProperty = async () => {
    await API("properties", { method: "POST", body: JSON.stringify({ ...form, landlord_id: landlord.id }) });
    setShowAdd(false);
    setForm({ name: "", address: "", city: "", state: "", zip: "", property_type: "residential" });
    onRefresh();
  };

  const addUnit = async () => {
    if (!selectedProp) return;
    await API("units", { method: "POST", body: JSON.stringify({ ...unitForm, property_id: selectedProp, monthly_rent_cents: unitForm.monthly_rent_cents * 100 }) });
    setShowAddUnit(false);
    setUnitForm({ unit_number: "", bedrooms: 1, bathrooms: 1, sqft: 0, monthly_rent_cents: 0 });
    onSelectProp(selectedProp);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Properties</h2>
        <button onClick={() => setShowAdd(true)} className="bg-emerald-600 px-4 py-2 rounded-lg font-medium hover:bg-emerald-500 transition">+ Add Property</button>
      </div>

      {showAdd && (
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-3">
          <input className="w-full bg-gray-800 p-2 rounded" placeholder="Property name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <input className="w-full bg-gray-800 p-2 rounded" placeholder="Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
          <div className="grid grid-cols-3 gap-3">
            <input className="bg-gray-800 p-2 rounded" placeholder="City" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} />
            <input className="bg-gray-800 p-2 rounded" placeholder="State" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} />
            <input className="bg-gray-800 p-2 rounded" placeholder="ZIP" value={form.zip} onChange={e => setForm({ ...form, zip: e.target.value })} />
          </div>
          <div className="flex gap-3">
            <button onClick={addProperty} className="bg-emerald-600 px-4 py-2 rounded font-medium">Save</button>
            <button onClick={() => setShowAdd(false)} className="bg-gray-700 px-4 py-2 rounded">Cancel</button>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        {properties.map(p => (
          <div key={p.id} onClick={() => onSelectProp(p.id)}
            className={`bg-gray-900 p-5 rounded-xl border cursor-pointer transition ${selectedProp === p.id ? "border-emerald-500" : "border-gray-800 hover:border-gray-600"}`}>
            <h3 className="font-bold text-lg">{p.name}</h3>
            <p className="text-sm text-gray-400">{p.address}</p>
            <p className="text-sm text-gray-500">{p.city}, {p.state} {p.zip}</p>
            <div className="mt-2 text-xs text-emerald-400">{p.property_type}</div>
          </div>
        ))}
      </div>

      {selectedProp && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold">Units</h3>
            <button onClick={() => setShowAddUnit(true)} className="bg-emerald-600 px-3 py-1.5 rounded text-sm font-medium">+ Add Unit</button>
          </div>

          {showAddUnit && (
            <div className="bg-gray-900 p-4 rounded-xl border border-gray-800 space-y-3">
              <div className="grid grid-cols-4 gap-3">
                <input className="bg-gray-800 p-2 rounded" placeholder="Unit #" value={unitForm.unit_number} onChange={e => setUnitForm({ ...unitForm, unit_number: e.target.value })} />
                <input className="bg-gray-800 p-2 rounded" placeholder="Bedrooms" type="number" value={unitForm.bedrooms} onChange={e => setUnitForm({ ...unitForm, bedrooms: +e.target.value })} />
                <input className="bg-gray-800 p-2 rounded" placeholder="Bathrooms" type="number" value={unitForm.bathrooms} onChange={e => setUnitForm({ ...unitForm, bathrooms: +e.target.value })} />
                <input className="bg-gray-800 p-2 rounded" placeholder="Rent $/mo" type="number" value={unitForm.monthly_rent_cents || ""} onChange={e => setUnitForm({ ...unitForm, monthly_rent_cents: +e.target.value })} />
              </div>
              <div className="flex gap-3">
                <button onClick={addUnit} className="bg-emerald-600 px-4 py-2 rounded font-medium">Save</button>
                <button onClick={() => setShowAddUnit(false)} className="bg-gray-700 px-4 py-2 rounded">Cancel</button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {units.map(u => {
              const statusColor: Record<string, string> = { occupied: "bg-emerald-600", vacant: "bg-red-600", maintenance: "bg-yellow-600", listed: "bg-blue-600" };
              return (
                <div key={u.id} className="flex items-center justify-between bg-gray-900 p-4 rounded-lg border border-gray-800">
                  <div className="flex items-center gap-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor[u.status] || "bg-gray-600"}`}>{u.status}</span>
                    <div>
                      <span className="font-medium">Unit {u.unit_number}</span>
                      <span className="text-gray-400 ml-2">{u.bedrooms}bd/{u.bathrooms}ba{u.sqft ? ` • ${u.sqft}sf` : ""}</span>
                    </div>
                  </div>
                  <div className="font-bold text-emerald-400">{fmt(u.monthly_rent_cents)}/mo</div>
                </div>
              );
            })}
            {units.length === 0 && <p className="text-gray-500 text-center py-8">No units yet. Add your first unit above.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// Tenants View
function TenantsView({ landlord, tenants, onRefresh }: { landlord: Landlord; tenants: Tenant[]; onRefresh: () => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });

  const addTenant = async () => {
    await API("tenants", { method: "POST", body: JSON.stringify({ ...form, landlord_id: landlord.id }) });
    setShowAdd(false);
    setForm({ name: "", email: "", phone: "" });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Tenants</h2>
        <button onClick={() => setShowAdd(true)} className="bg-emerald-600 px-4 py-2 rounded-lg font-medium hover:bg-emerald-500 transition">+ Add Tenant</button>
      </div>

      {showAdd && (
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-3">
          <input className="w-full bg-gray-800 p-2 rounded" placeholder="Full name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input className="bg-gray-800 p-2 rounded" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            <input className="bg-gray-800 p-2 rounded" placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="flex gap-3">
            <button onClick={addTenant} className="bg-emerald-600 px-4 py-2 rounded font-medium">Save</button>
            <button onClick={() => setShowAdd(false)} className="bg-gray-700 px-4 py-2 rounded">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {tenants.map(t => (
          <div key={t.id} className="bg-gray-900 p-4 rounded-lg border border-gray-800 flex justify-between items-center">
            <div>
              <div className="font-medium">{t.name}</div>
              <div className="text-sm text-gray-400">{t.email} {t.phone && `• ${t.phone}`}</div>
            </div>
          </div>
        ))}
        {tenants.length === 0 && <p className="text-gray-500 text-center py-8">No tenants yet.</p>}
      </div>
    </div>
  );
}

// Payments View
function PaymentsView({ leases, payments, tenants, onRefresh }: { leases: Lease[]; payments: Payment[]; tenants: Tenant[]; onRefresh: () => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ lease_id: "", amount_cents: 0, due_date: "", status: "pending", method: "" });
  const tenantMap = Object.fromEntries(tenants.map(t => [t.id, t.name]));

  const addPayment = async () => {
    await API("payments", { method: "POST", body: JSON.stringify({ ...form, amount_cents: form.amount_cents * 100 }) });
    setShowAdd(false);
    setForm({ lease_id: "", amount_cents: 0, due_date: "", status: "pending", method: "" });
    onRefresh();
  };

  const markPaid = async (id: string) => {
    await API(`payments/${id}`, { method: "PATCH", body: JSON.stringify({ status: "paid", paid_date: new Date().toISOString().split("T")[0] }) });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Payments</h2>
        <button onClick={() => setShowAdd(true)} className="bg-emerald-600 px-4 py-2 rounded-lg font-medium">+ Record Payment</button>
      </div>

      {showAdd && leases.length > 0 && (
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-3">
          <select className="w-full bg-gray-800 p-2 rounded" value={form.lease_id} onChange={e => setForm({ ...form, lease_id: e.target.value })}>
            <option value="">Select lease...</option>
            {leases.map(l => <option key={l.id} value={l.id}>{tenantMap[l.tenant_id] || "Tenant"} — {fmt(l.monthly_rent_cents)}/mo</option>)}
          </select>
          <div className="grid grid-cols-3 gap-3">
            <input className="bg-gray-800 p-2 rounded" placeholder="Amount $" type="number" value={form.amount_cents || ""} onChange={e => setForm({ ...form, amount_cents: +e.target.value })} />
            <input className="bg-gray-800 p-2 rounded" type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
            <select className="bg-gray-800 p-2 rounded" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="late">Late</option>
              <option value="partial">Partial</option>
            </select>
          </div>
          <div className="flex gap-3">
            <button onClick={addPayment} className="bg-emerald-600 px-4 py-2 rounded font-medium">Save</button>
            <button onClick={() => setShowAdd(false)} className="bg-gray-700 px-4 py-2 rounded">Cancel</button>
          </div>
        </div>
      )}

      {leases.length === 0 && <p className="text-gray-500 text-center py-8">Select a property first to see payments. Go to Properties tab and click a property.</p>}

      <div className="space-y-2">
        {payments.map(p => {
          const statusColor: Record<string, string> = { paid: "text-emerald-400", pending: "text-yellow-400", late: "text-red-400", partial: "text-orange-400" };
          return (
            <div key={p.id} className="bg-gray-900 p-4 rounded-lg border border-gray-800 flex justify-between items-center">
              <div>
                <span className={`font-bold ${statusColor[p.status] || ""}`}>{p.status.toUpperCase()}</span>
                <span className="text-gray-400 ml-3">Due: {p.due_date}</span>
                {p.paid_date && <span className="text-gray-500 ml-2">Paid: {p.paid_date}</span>}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold">{fmt(p.amount_cents)}</span>
                {p.status !== "paid" && (
                  <button onClick={() => markPaid(p.id)} className="bg-emerald-600 px-3 py-1 rounded text-sm">Mark Paid</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Maintenance View
function MaintenanceView({ units, maintenance, tenants, onRefresh }: { units: Unit[]; maintenance: Maintenance[]; tenants: Tenant[]; onRefresh: () => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ unit_id: "", title: "", description: "", priority: "medium" });
  const unitMap = Object.fromEntries(units.map(u => [u.id, u.unit_number]));

  const addRequest = async () => {
    await API("maintenance", { method: "POST", body: JSON.stringify(form) });
    setShowAdd(false);
    setForm({ unit_id: "", title: "", description: "", priority: "medium" });
    onRefresh();
  };

  const updateStatus = async (id: string, status: string) => {
    const body: Record<string, string> = { status };
    if (status === "completed") body.resolved_at = new Date().toISOString();
    await API(`maintenance/${id}`, { method: "PATCH", body: JSON.stringify(body) });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Maintenance</h2>
        <button onClick={() => setShowAdd(true)} className="bg-emerald-600 px-4 py-2 rounded-lg font-medium">+ New Request</button>
      </div>

      {showAdd && units.length > 0 && (
        <div className="bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-3">
          <select className="w-full bg-gray-800 p-2 rounded" value={form.unit_id} onChange={e => setForm({ ...form, unit_id: e.target.value })}>
            <option value="">Select unit...</option>
            {units.map(u => <option key={u.id} value={u.id}>Unit {u.unit_number}</option>)}
          </select>
          <input className="w-full bg-gray-800 p-2 rounded" placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          <textarea className="w-full bg-gray-800 p-2 rounded" placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <select className="bg-gray-800 p-2 rounded" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="emergency">Emergency</option>
          </select>
          <div className="flex gap-3">
            <button onClick={addRequest} className="bg-emerald-600 px-4 py-2 rounded font-medium">Save</button>
            <button onClick={() => setShowAdd(false)} className="bg-gray-700 px-4 py-2 rounded">Cancel</button>
          </div>
        </div>
      )}

      {units.length === 0 && <p className="text-gray-500 text-center py-8">Select a property first to see maintenance requests.</p>}

      <div className="space-y-2">
        {maintenance.map(m => {
          const prioColor: Record<string, string> = { low: "bg-gray-600", medium: "bg-yellow-600", high: "bg-orange-600", emergency: "bg-red-600" };
          const statusColor: Record<string, string> = { open: "text-yellow-400", in_progress: "text-blue-400", completed: "text-emerald-400", cancelled: "text-gray-400" };
          return (
            <div key={m.id} className="bg-gray-900 p-4 rounded-lg border border-gray-800">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs ${prioColor[m.priority] || ""}`}>{m.priority}</span>
                    <span className={`text-sm ${statusColor[m.status] || ""}`}>{m.status.replace("_", " ")}</span>
                  </div>
                  <div className="font-medium mt-1">{m.title}</div>
                  <div className="text-sm text-gray-400">Unit {unitMap[m.unit_id] || "?"} • {new Date(m.reported_at).toLocaleDateString()}</div>
                </div>
                <div className="flex gap-2">
                  {m.status === "open" && <button onClick={() => updateStatus(m.id, "in_progress")} className="bg-blue-600 px-3 py-1 rounded text-sm">Start</button>}
                  {m.status === "in_progress" && <button onClick={() => updateStatus(m.id, "completed")} className="bg-emerald-600 px-3 py-1 rounded text-sm">Complete</button>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Main App
export default function Home() {
  const [landlord, setLandlord] = useState<Landlord | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", company_name: "" });

  useEffect(() => {
    const saved = localStorage.getItem("rentpulse_landlord");
    if (saved) setLandlord(JSON.parse(saved));
  }, []);

  const setup = async () => {
    const data = await API("landlords", { method: "POST", body: JSON.stringify(form) });
    if (data.id) {
      localStorage.setItem("rentpulse_landlord", JSON.stringify(data));
      setLandlord(data);
    }
  };

  if (!landlord && !showSetup) return <Landing onGetStarted={() => setShowSetup(true)} />;

  if (!landlord && showSetup) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <div className="bg-gray-900 p-8 rounded-xl border border-gray-800 w-full max-w-md space-y-4">
          <h2 className="text-2xl font-bold text-center">🏠 Set Up Your Account</h2>
          <input className="w-full bg-gray-800 p-3 rounded-lg" placeholder="Your name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <input className="w-full bg-gray-800 p-3 rounded-lg" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <input className="w-full bg-gray-800 p-3 rounded-lg" placeholder="Company name (optional)" value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} />
          <button onClick={setup} className="w-full bg-emerald-600 py-3 rounded-lg font-bold text-lg hover:bg-emerald-500 transition">Create Account</button>
        </div>
      </div>
    );
  }

  return <Dashboard landlord={landlord!} />;
}
