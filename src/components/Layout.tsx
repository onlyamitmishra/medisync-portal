import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Bell, Database, Download, Lock, Menu, Plus, ShieldCheck, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type MedRecord, type Role, fmtDate, useClinic } from "@/context/ClinicContext";
import { buildPdf, downloadBlob } from "@/lib/helpers";

export const ACCENT: Record<Role, { dot: string; text: string; btn: string; label: string; home: string }> = {
  patient: { dot: "bg-teal", text: "text-teal", btn: "btn-teal", label: "PATIENT PORTAL", home: "/patient" },
  doctor: { dot: "bg-clinical", text: "text-clinical", btn: "btn-blue", label: "DOCTOR PORTAL", home: "/doctor" },
  admin: { dot: "bg-amber", text: "text-amber", btn: "btn-amber", label: "ADMIN / RECEPTION", home: "/admin" },
};

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export function Brand({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={"flex items-center gap-2 text-lg font-extrabold tracking-tight " + className}>
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-teal">
        <Plus className="h-5 w-5" strokeWidth={3} />
      </span>
      MediSync
    </Link>
  );
}

export function RoleSwitcher({ dark = true }: { dark?: boolean }) {
  const { role, setRole, setAuthed } = useClinic();
  const nav = useNavigate();
  const opts: [Role, string][] = [["patient", "Patient"], ["doctor", "Doctor"], ["admin", "Admin"]];
  return (
    <div className={"grid grid-cols-3 gap-1 rounded-2xl p-1 text-[11px] font-semibold " + (dark ? "bg-navy-soft" : "bg-panel")}>
      {opts.map(([r, l]) => (
        <button
          key={r}
          onClick={() => {
            setAuthed(true);
            if (r !== role) setRole(r);
            nav({ to: ACCENT[r].home });
          }}
          className={
            "rounded-xl px-2 py-1.5 transition " +
            (role === r ? ACCENT[r].dot + " text-on-dark" : dark ? "text-on-dark/60 hover:text-on-dark" : "text-muted-foreground")
          }
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function SideNav({ role, items, onNav }: { role: Role; items: NavItem[]; onNav?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { apiOnline } = useClinic();
  const a = ACCENT[role];
  return (
    <div className="flex h-full flex-col gap-6 bg-navy p-5 text-on-dark">
      <Brand />
      <nav className="flex flex-col gap-1">
        {items.map((it) => {
          const active = path === it.to || (it.to !== a.home && path.startsWith(it.to));
          return (
            <Link
              key={it.to}
              to={it.to}
              onClick={onNav}
              className={
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition " +
                (active ? "bg-on-dark/10 text-on-dark" : "text-on-dark/60 hover:bg-on-dark/5 hover:text-on-dark")
              }
            >
              <it.icon className="h-4 w-4" />
              {it.label}
              {active && <span className={"ml-auto h-2 w-2 rounded-full " + a.dot} />}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-3">
        <div className="flex items-center gap-2 rounded-2xl bg-navy-soft px-3 py-2 text-[11px] text-on-dark/70">
          <Lock className="h-3.5 w-3.5 shrink-0 text-emerald" />
          JWT session • AES-256
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-navy-soft px-3 py-2 text-[11px] text-on-dark/70">
          <Database className={"h-3.5 w-3.5 shrink-0 " + (apiOnline ? "text-emerald" : "text-amber")} />
          {apiOnline ? "Backend API connected" : "Offline local mode"}
        </div>
        <p className="eyebrow text-on-dark/40">Quick switch portal</p>
        <RoleSwitcher />
        <p className={"eyebrow pt-2 " + a.text}>{a.label}</p>
      </div>
    </div>
  );
}

export function PortalLayout({ role, items, children }: { role: Role; items: NavItem[]; children?: ReactNode }) {
  const { role: cur, setRole, setAuthed } = useClinic();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (cur !== role) {
      setRole(role);
      setAuthed(true);
    }
  }, [role]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex min-h-screen w-full">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <SideNav role={role} items={items} />
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 border-0 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SideNav role={role} items={items} onNav={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3 bg-navy px-4 py-3 text-on-dark lg:hidden">
          <button aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu className="h-6 w-6" />
          </button>
          <Brand />
        </div>
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-10">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 animate-rise">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      <div className="flex items-center gap-2">{actions}</div>
    </header>
  );
}

export function Notifications() {
  const { appointments, records, invoices, currentPatient } = useClinic();
  const items = [
    ...appointments.filter((a) => a.patient === currentPatient.name && (a.status === "Upcoming" || a.status === "Waiting")).slice(0, 3).map((a) => `Reminder: ${a.doctor} at ${a.time} (${a.room})`),
    ...records.filter((r) => r.patient === currentPatient.name && r.status === "Ready").slice(0, 2).map((r) => `Report ready: ${r.title}`),
    ...invoices.filter((i) => i.patient === currentPatient.name && i.status === "Pending").map((i) => `Invoice ${i.id} is due`),
  ];
  return (
    <Popover>
      <PopoverTrigger className="relative grid h-11 w-11 place-items-center rounded-2xl bg-card shadow-sm" aria-label="Notifications">
        <Bell className="h-5 w-5" />
        {items.length > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-coral" />}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 rounded-2xl">
        <p className="eyebrow mb-2 text-muted-foreground">Automated reminders</p>
        {items.length ? (
          <ul className="space-y-2 text-sm">
            {items.map((t, i) => <li key={i} className="rounded-xl bg-panel px-3 py-2">{t}</li>)}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">You're all caught up.</p>
        )}
      </PopoverContent>
    </Popover>
  );
}

const TONE: Record<string, string> = {
  Paid: "bg-emerald/15 text-emerald", Ready: "bg-emerald/15 text-emerald", Completed: "bg-emerald/15 text-emerald", Available: "bg-emerald/15 text-emerald",
  Refunded: "bg-clinical/15 text-clinical", Occupied: "bg-clinical/15 text-clinical", "In Consultation": "bg-clinical/15 text-clinical",
  Pending: "bg-amber/15 text-amber", "Refund Requested": "bg-amber/15 text-amber", Waiting: "bg-amber/15 text-amber", "Pending Review": "bg-amber/15 text-amber",
  Upcoming: "bg-teal/15 text-teal", Cancelled: "bg-muted text-muted-foreground", "Refund Rejected": "bg-coral/15 text-coral", Maintenance: "bg-coral/15 text-coral",
};

export function Status({ s }: { s: string }) {
  return <span className={"inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold " + (TONE[s] ?? "bg-muted")}>{s}</span>;
}

export function RbacBadge() {
  return <span className="eyebrow rounded-full bg-teal/15 px-3 py-1.5 text-teal">Role-based access</span>;
}

export function Stat({ label, value, bar }: { label: string; value: string; bar: string }) {
  return (
    <div className="card-surface relative overflow-hidden p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="tnum mt-1 text-3xl font-extrabold">{value}</p>
      <span className={"absolute inset-x-0 bottom-0 h-1.5 " + bar} />
    </div>
  );
}

export function ReportModal({ record, onClose }: { record: MedRecord | null; onClose: () => void }) {
  const { log, role, currentPatient } = useClinic();
  if (!record) return null;

  const download = () => {
    const stamp = new Date().toLocaleString("en-IN");
    const lines = [`#${record.title}`, `${record.sub}  |  ${fmtDate(record.date)}  |  Record ${record.id}`, `Patient: ${record.patient}  (${currentPatient.id})`, ""];
    if (record.lab) {
      lines.push("#Results");
      record.lab.forEach((r) => lines.push(`${r.test}:  ${r.value}   (Normal: ${r.range})${r.flag ? "  [" + r.flag + "]" : ""}`));
    }
    if (record.meds) {
      lines.push("#Medications");
      record.meds.forEach((m, i) => lines.push(`${i + 1}. ${m.drug} - ${m.dosage}, ${m.frequency}, ${m.duration}`));
    }
    if (record.notes) lines.push("", "#Clinical notes", record.notes);
    if (record.remarks) lines.push("", "#Doctor remarks", record.remarks);
    lines.push("", `Downloaded by ${record.patient} (${currentPatient.id}) on ${stamp}`);

    downloadBlob(buildPdf(`${record.category} RECORD - CONFIDENTIAL`, lines, `${record.patient} ${currentPatient.id} ${stamp}`), `${record.title.replace(/\W+/g, "_")}_watermarked.pdf`);
    log({ user: record.patient, role: role === "patient" ? "Patient" : role, action: "Downloaded Record", detail: `${record.title} (watermarked)`, security: "Watermark ✓" });
    toast.success("Watermarked PDF downloaded", { description: `Stamped with ${record.patient} • ${stamp}` });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl overflow-hidden rounded-3xl p-0">
        <div className="hero-glow px-6 py-5 text-on-dark">
          <DialogHeader>
            <p className="eyebrow text-teal">{record.category === "LAB" ? "Diagnostic report" : "Prescription"} • PDF</p>
            <DialogTitle className="text-xl text-on-dark">{record.title}</DialogTitle>
            <DialogDescription className="text-on-dark/70">{record.sub} • {fmtDate(record.date)} • {record.patient}</DialogDescription>
          </DialogHeader>
        </div>
        <div className="relative max-h-[55vh] overflow-y-auto px-6 py-5">
          <div className="pointer-events-none absolute inset-0 grid -rotate-12 select-none place-items-center text-4xl font-bold text-navy/5">
            {record.patient} • {currentPatient.id}
          </div>
          {record.lab && (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted-foreground"><th className="pb-2">Test</th><th>Result</th><th>Normal range</th></tr></thead>
              <tbody>
                {record.lab.map((r) => (
                  <tr key={r.test} className="border-t">
                    <td className="py-2 font-medium">{r.test}</td>
                    <td className={"tnum " + (r.flag ? "font-semibold text-coral" : "")}>{r.value}{r.flag && <span className="ml-1 text-xs">({r.flag})</span>}</td>
                    <td className="tnum text-muted-foreground">{r.range}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {record.meds && (
            <div className="space-y-2">
              {record.meds.map((m, i) => (
                <div key={i} className="rounded-2xl bg-panel p-3 text-sm">
                  <p className="font-semibold">℞ {m.drug}</p>
                  <p className="text-muted-foreground">{m.dosage} • {m.frequency} • {m.duration}</p>
                </div>
              ))}
            </div>
          )}
          {record.notes && <p className="mt-4 text-sm"><span className="font-semibold">Clinical notes: </span>{record.notes}</p>}
          {record.remarks && <p className="mt-2 text-sm"><span className="font-semibold">Doctor remarks: </span>{record.remarks}</p>}
        </div>
        <div className="flex flex-col gap-3 border-t bg-panel px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald" />
            Patient-owned data • PDF viewing • Secure watermarked downloads
          </p>
          <button className="btn btn-teal" onClick={download}>
            <Download className="h-4 w-4" />
            Download Watermarked PDF
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
