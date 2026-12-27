import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Check, CreditCard, RotateCcw, Search, ShieldCheck, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, PortalLayout, RbacBadge, Stat, Status } from "@/components/Layout";
import { ALL_DOCTORS, DOCTORS, type Room, inr, total, useClinic } from "@/context/ClinicContext";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin / Reception — MediSync" },
      { name: "description", content: "Clinic room allocation, walk-ins, billing reconciliation and system audit logs." },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { rooms, updateRoom, addWalkIn, invoices, resolveRefund, audit, reset } = useClinic();
  const [walkIn, setWalkIn] = useState({
    name: "",
    specialty: "Cardiology",
    doctor: ALL_DOCTORS[0]?.name ?? "Dr. Amit Mishra",
    room: "Room 101",
    time: "01:30 PM",
    priority: false,
  });
  const [query, setQuery] = useState("");

  const collected = invoices.filter((i) => i.status === "Paid").reduce((sum, i) => sum + total(i), 0);
  const pendingRefunds = invoices.filter((i) => i.status === "Refund Requested");
  const filteredAudit = audit.filter((a) =>
    `${a.user} ${a.role} ${a.action} ${a.detail}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const handleWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (walkIn.name.trim().length < 2) {
      toast.error("Enter walk-in patient name");
      return;
    }
    addWalkIn({ ...walkIn, name: walkIn.name.trim() });
    toast.success(walkIn.priority ? "Emergency override added" : "Walk-in patient registered", {
      description: `${walkIn.name} assigned to ${walkIn.doctor}`,
    });
    setWalkIn((prev) => ({ ...prev, name: "", priority: false }));
  };

  return (
    <PortalLayout
      role="admin"
      items={[
        { to: "/admin", label: "Operations Hub", icon: Building2 },
        { to: "/patient", label: "Patient View", icon: UserPlus },
        { to: "/doctor", label: "Doctor View", icon: ShieldCheck },
      ]}
    >
      <PageHeader
        title="Admin / Reception"
        sub="Room allocation, walk-in overrides, billing reconciliation & audit logs"
        actions={
          <>
            <RbacBadge />
            <button className="btn btn-ghost text-xs" onClick={() => { reset(); toast.success("Demo data reset"); }}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Active rooms" value={`${rooms.filter((r) => r.status === "Occupied").length}/${rooms.length}`} bar="bg-amber" />
        <Stat label="Collected revenue" value={inr(collected)} bar="bg-emerald" />
        <Stat label="Refund requests" value={String(pendingRefunds.length).padStart(2, "0")} bar="bg-coral" />
      </div>

      <section className="card-surface p-6">
        <p className="text-lg font-bold">Clinic Room Allocation</p>
        <p className="text-sm text-muted-foreground">Live room status and doctor assignment</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((rm) => (
            <div key={rm.id} className="space-y-3 rounded-2xl bg-panel p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold">{rm.name}</p>
                  <p className="text-xs text-muted-foreground">{rm.dept}</p>
                </div>
                <Status s={rm.status} />
              </div>
              <select
                className="field text-xs"
                value={rm.doctor}
                onChange={(e) => {
                  const doc = ALL_DOCTORS.find((d) => d.name === e.target.value);
                  updateRoom(rm.id, { doctor: e.target.value, dept: doc?.specialty ?? rm.dept });
                  toast.success(`${rm.name} updated`);
                }}
              >
                <option value="">Unassigned</option>
                {ALL_DOCTORS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
              <div className="flex gap-1.5">
                {(["Occupied", "Available", "Maintenance"] as Room["status"][]).map((st) => (
                  <button
                    key={st}
                    onClick={() => updateRoom(rm.id, { status: st })}
                    className={"flex-1 rounded-xl px-2 py-1 text-[11px] font-semibold transition " + (rm.status === st ? "bg-navy text-on-dark" : "bg-card text-muted-foreground hover:bg-navy/10")}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <form onSubmit={handleWalkIn} className="card-surface space-y-3 p-6">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-amber" />
            <p className="text-lg font-bold">Walk-ins &amp; Schedule Override</p>
          </div>
          <input className="field" placeholder="Patient full name" value={walkIn.name} onChange={(e) => setWalkIn({ ...walkIn, name: e.target.value })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              className="field"
              value={walkIn.specialty}
              onChange={(e) => {
                const sp = e.target.value;
                const firstDoc = DOCTORS[sp]?.[0];
                setWalkIn({ ...walkIn, specialty: sp, doctor: firstDoc?.name ?? walkIn.doctor, room: firstDoc?.room ?? walkIn.room });
              }}
            >
              {Object.keys(DOCTORS).map((sp) => <option key={sp}>{sp}</option>)}
            </select>
            <select
              className="field"
              value={walkIn.doctor}
              onChange={(e) => {
                const doc = ALL_DOCTORS.find((d) => d.name === e.target.value);
                setWalkIn({ ...walkIn, doctor: e.target.value, room: doc?.room ?? walkIn.room });
              }}
            >
              {ALL_DOCTORS.map((d) => <option key={d.name}>{d.name}</option>)}
            </select>
            <select className="field" value={walkIn.room} onChange={(e) => setWalkIn({ ...walkIn, room: e.target.value })}>
              {rooms.map((r) => <option key={r.id}>{r.name}</option>)}
            </select>
            <input className="field" value={walkIn.time} onChange={(e) => setWalkIn({ ...walkIn, time: e.target.value })} placeholder="Time slot" />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-amber" checked={walkIn.priority} onChange={(e) => setWalkIn({ ...walkIn, priority: e.target.checked })} />
            Mark as emergency / priority override
          </label>
          <button className="btn btn-amber w-full py-2.5">Register Walk-in</button>
        </form>

        <div className="card-surface p-6">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald" />
            <p className="text-lg font-bold">Refund Approvals</p>
          </div>
          <p className="text-sm text-muted-foreground">Review policy-driven patient refund requests</p>
          <div className="mt-4 space-y-2">
            {pendingRefunds.length ? pendingRefunds.map((inv) => (
              <div key={inv.id} className="rounded-2xl bg-panel p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{inv.id} • {inv.patient}</p>
                    <p className="text-xs text-muted-foreground">{inv.title} • {inr(total(inv))}</p>
                  </div>
                  <Status s={inv.status} />
                </div>
                {inv.refundReason && <p className="mt-2 text-xs text-muted-foreground">Reason: {inv.refundReason}</p>}
                <div className="mt-3 flex gap-2">
                  <button className="btn btn-teal py-1.5 text-xs" onClick={() => { resolveRefund(inv.id, true); toast.success(`Refund approved for ${inv.id}`); }}><Check className="h-3.5 w-3.5" />Approve</button>
                  <button className="btn btn-ghost bg-card py-1.5 text-xs text-coral" onClick={() => { resolveRefund(inv.id, false); toast.success(`Refund rejected for ${inv.id}`); }}><X className="h-3.5 w-3.5" />Reject</button>
                </div>
              </div>
            )) : <p className="rounded-2xl bg-panel p-4 text-sm text-muted-foreground">No pending refund requests.</p>}
          </div>
        </div>
      </div>

      <section className="card-surface mt-6 overflow-x-auto p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-lg font-bold">System Audit Logs</p>
            <p className="text-sm text-muted-foreground">Security and operational event history</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input className="field pl-9" placeholder="Filter logs…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        <table className="mt-4 w-full min-w-[680px] text-sm">
          <thead><tr className="text-left text-muted-foreground"><th className="pb-2">Time</th><th>User</th><th>Role</th><th>Action</th><th>Detail</th><th className="text-right">Security</th></tr></thead>
          <tbody>
            {filteredAudit.slice(0, 20).map((a) => (
              <tr key={a.id} className="border-t">
                <td className="tnum py-2.5 text-xs text-muted-foreground">{new Date(a.ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</td>
                <td className="font-medium">{a.user}</td>
                <td className="text-muted-foreground">{a.role}</td>
                <td className="font-semibold">{a.action}</td>
                <td className="text-muted-foreground">{a.detail}</td>
                <td className="text-right"><span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-xs font-semibold text-teal">{a.security}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </PortalLayout>
  );
}
