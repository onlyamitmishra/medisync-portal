import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Notifications, PageHeader, ReportModal, Stat } from "@/components/Layout";
import { type MedRecord, fmtDate, inr, today, total, useClinic } from "@/context/ClinicContext";

export const Route = createFileRoute("/patient/")({
  head: () => ({
    meta: [
      { title: "Patient Dashboard — MediSync" },
      { name: "description", content: "Your appointments, records and bills at a glance." },
      { property: "og:title", content: "Patient Dashboard — MediSync" },
      { property: "og:description", content: "Your appointments, records and bills at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Dashboard() {
  const { appointments, records, invoices, currentPatient } = useClinic();
  const [view, setView] = useState<MedRecord | null>(null);
  const mine = appointments.filter((a) => a.patient === currentPatient.name && a.status !== "Cancelled");
  const next = mine
    .filter((a) => a.status === "Upcoming" || a.status === "Waiting")
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const myRecs = records.filter((r) => r.patient === currentPatient.name && r.status === "Ready");
  const pending = invoices
    .filter((i) => i.patient === currentPatient.name && i.status === "Pending")
    .reduce((s, i) => s + total(i), 0);

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${currentPatient.name}`}
        sub={`Patient ID: ${currentPatient.id} • Here's your care at a glance`}
        actions={
          <>
            <Notifications />
            <Link to="/patient/appointments" search={{ book: true }} className="btn btn-teal hidden sm:inline-flex">
              <Plus className="h-4 w-4" />
              Book Appointment
            </Link>
          </>
        }
      />
      <Link to="/patient/appointments" search={{ book: true }} className="btn btn-teal mb-4 w-full sm:hidden">
        <Plus className="h-4 w-4" />
        Book Appointment
      </Link>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card-surface p-6">
          <p className="eyebrow text-muted-foreground">Upcoming appointment</p>
          {next ? (
            <>
              <p className="mt-3 text-xl font-bold">{next.doctor}</p>
              <p className="text-muted-foreground">
                {next.specialty} Department • {next.room}
              </p>
              <span className="eyebrow mt-4 inline-block rounded-full bg-teal/15 px-3 py-1.5 text-teal">
                {next.date === today() ? "Today" : fmtDate(next.date)} • {next.time}
              </span>
              <div className="mt-5 flex gap-2">
                <Link to="/patient/appointments" search={{ book: false }} className="btn btn-ghost">
                  Reschedule
                </Link>
                <Link to="/patient/appointments" search={{ book: false }} className="btn btn-ghost text-coral">
                  Cancel
                </Link>
              </div>
            </>
          ) : (
            <div className="mt-3">
              <p className="text-muted-foreground">No upcoming visits.</p>
              <Link to="/patient/appointments" search={{ book: true }} className="btn btn-teal mt-4">
                Book now
              </Link>
            </div>
          )}
        </div>
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <p className="eyebrow text-muted-foreground">Recent records</p>
            <Link to="/patient/records" className="text-sm font-semibold text-clinical">
              All →
            </Link>
          </div>
          <div className="mt-3 space-y-2">
            {myRecs.length ? (
              myRecs.slice(0, 2).map((r) => (
                <button
                  key={r.id}
                  onClick={() => setView(r)}
                  className="flex w-full items-center justify-between rounded-2xl bg-panel p-4 text-left transition hover:bg-teal/10"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{r.category === "RX" ? "Prescription" : r.title}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(r.date)}</p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-emerald">Ready to view</span>
                </button>
              ))
            ) : (
              <p className="rounded-2xl bg-panel p-4 text-sm text-muted-foreground">
                No medical records released yet. Reports appear here once approved by your doctor.
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Stat label="Appointments" value={String(mine.length).padStart(2, "0")} bar="bg-teal" />
        <Stat label="Records" value={String(myRecs.length).padStart(2, "0")} bar="bg-clinical" />
        <Stat label="Pending bill" value={inr(pending)} bar="bg-amber" />
      </div>
      <ReportModal record={view} onClose={() => setView(null)} />
    </>
  );
}
