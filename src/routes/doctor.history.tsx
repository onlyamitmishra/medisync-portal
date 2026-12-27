import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, CalendarCheck, FileText, Pill } from "lucide-react";
import { PageHeader, RbacBadge, ReportModal } from "@/components/Layout";
import { type MedRecord, fmtDate, useClinic } from "@/context/ClinicContext";

export const Route = createFileRoute("/doctor/history")({
  validateSearch: (s: Record<string, unknown>): { patient?: string } =>
    typeof s["patient"] === "string" ? { patient: s["patient"] } : {},
  head: () => ({
    meta: [
      { title: "Patient History — MediSync" },
      { name: "description", content: "Chronological timeline of visits, vitals, reports and prescriptions." },
      { property: "og:title", content: "Patient History — MediSync" },
      { property: "og:description", content: "Chronological timeline of visits, vitals, reports and prescriptions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HistoryPage,
});

const VITALS: Record<string, string[]> = {
  "Amit Mishra": ["BP 132/86", "Pulse 76", "SpO₂ 98%", "BMI 26.1"],
  "Priya Nair": ["BP 118/76", "Pulse 82", "SpO₂ 99%", "BMI 22.4"],
};

function HistoryPage() {
  const { patient } = Route.useSearch();
  const nav = useNavigate();
  const { appointments, records, log } = useClinic();
  const [view, setView] = useState<MedRecord | null>(null);
  const patients = Array.from(new Set(appointments.map((a) => a.patient)));
  const p = patient ?? "Amit Mishra";
  const events = [
    ...appointments
      .filter((a) => a.patient === p)
      .map((a) => ({
        date: a.date,
        kind: "visit" as const,
        title: `${a.specialty} visit — ${a.doctor}`,
        sub: `${a.time} • ${a.status}`,
        rec: null as MedRecord | null,
      })),
    ...records
      .filter((r) => r.patient === p)
      .map((r) => ({
        date: r.date,
        kind: r.category === "RX" ? ("rx" as const) : ("lab" as const),
        title: r.title,
        sub: `${r.sub} • ${r.status}`,
        rec: r,
      })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const icon = { visit: CalendarCheck, lab: FileText, rx: Pill };

  return (
    <>
      <PageHeader title="Longitudinal Patient History" sub="Visits, vitals, reports & prescriptions over time" actions={<RbacBadge />} />
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <div className="card-surface h-fit space-y-1 p-3">
          {patients.map((x) => (
            <button
              key={x}
              onClick={() => nav({ to: "/doctor/history", search: { patient: x } })}
              className={"w-full rounded-xl px-3 py-2 text-left text-sm font-semibold " + (x === p ? "bg-clinical text-on-dark" : "hover:bg-panel")}
            >
              {x}
            </button>
          ))}
        </div>
        <div className="space-y-4">
          <div className="card-surface p-5">
            <p className="flex items-center gap-2 font-bold">
              <Activity className="h-4 w-4 text-coral" />
              Latest vitals — {p}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(VITALS[p] ?? ["BP 124/80", "Pulse 74", "SpO₂ 98%"]).map((v) => (
                <span key={v} className="tnum rounded-xl bg-panel px-3 py-1.5 text-sm font-semibold">
                  {v}
                </span>
              ))}
            </div>
          </div>
          <div className="card-surface p-5">
            <ol className="relative space-y-4 border-l-2 border-border pl-6">
              {events.map((e, i) => {
                const I = icon[e.kind];
                return (
                  <li key={i} className="relative">
                    <span className="absolute -left-[37px] grid h-6 w-6 place-items-center rounded-full bg-clinical text-on-dark">
                      <I className="h-3 w-3" />
                    </span>
                    <p className="text-xs text-muted-foreground">{fmtDate(e.date)}</p>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-sm text-muted-foreground">{e.sub}</p>
                    {e.rec && (
                      <button
                        className="text-sm font-semibold text-clinical"
                        onClick={() => {
                          setView(e.rec);
                          log({ user: "Dr. Amit Mishra", role: "Doctor", action: "Viewed Medical Record", detail: `${e.rec!.title} — ${p}`, security: "AES-256" });
                        }}
                      >
                        Open →
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
      <ReportModal record={view} onClose={() => setView(null)} />
    </>
  );
}
