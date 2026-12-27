import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, RbacBadge, ReportModal } from "@/components/Layout";
import { type MedRecord, fmtDate, useClinic } from "@/context/ClinicContext";

export const Route = createFileRoute("/patient/records")({
  head: () => ({
    meta: [
      { title: "Medical Records — MediSync" },
      { name: "description", content: "Your secure vault of lab reports and prescriptions." },
      { property: "og:title", content: "Medical Records — MediSync" },
      { property: "og:description", content: "Secure, watermarked medical records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Records,
});

function Records() {
  const { records, log, currentPatient } = useClinic();
  const [f, setF] = useState<"ALL" | "LAB" | "RX">("ALL");
  const [view, setView] = useState<MedRecord | null>(null);
  const list = records.filter(
    (r) => r.patient === currentPatient.name && r.status === "Ready" && (f === "ALL" || r.category === f),
  );
  const open = (r: MedRecord) => {
    setView(r);
    log({ user: currentPatient.name, role: "Patient", action: "Viewed Medical Record", detail: r.title, security: "AES-256" });
  };
  return (
    <>
      <PageHeader title="Medical Records" sub="Released by your care team — only you and your doctors can see these" />
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["ALL", "LAB", "RX"] as const).map((x) => (
            <button
              key={x}
              onClick={() => setF(x)}
              className={"eyebrow rounded-full px-4 py-2 " + (f === x ? "bg-teal text-on-dark" : "bg-card text-muted-foreground")}
            >
              {x}
            </button>
          ))}
        </div>
        <RbacBadge />
      </div>
      <div className="card-surface space-y-2 p-3 sm:p-4">
        {list.map((r) => (
          <div key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-3 hover:bg-panel">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-coral/15 text-[10px] font-extrabold text-coral">
              PDF
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{r.title}</p>
              <p className="truncate text-sm text-muted-foreground">
                {r.sub} • {fmtDate(r.date)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden rounded-full bg-emerald/15 px-2.5 py-1 text-xs font-semibold text-emerald sm:inline">
                PDF • Ready
              </span>
              <button onClick={() => open(r)} className="text-sm font-semibold text-clinical">
                View
              </button>
            </div>
          </div>
        ))}
        {!list.length && <p className="p-4 text-sm text-muted-foreground">No records in this category yet.</p>}
      </div>
      <ReportModal record={view} onClose={() => setView(null)} />
    </>
  );
}
