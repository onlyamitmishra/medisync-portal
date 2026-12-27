import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, RbacBadge, Status } from "@/components/Layout";
import { fmtDate, useClinic } from "@/context/ClinicContext";

export const Route = createFileRoute("/doctor/reviews")({
  head: () => ({
    meta: [
      { title: "Lab & Imaging Review — MediSync" },
      { name: "description", content: "Review incoming lab, ECG and imaging reports and release them to patients." },
      { property: "og:title", content: "Lab & Imaging Review — MediSync" },
      { property: "og:description", content: "Review incoming lab, ECG and imaging reports and release them to patients." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reviews,
});

function Reviews() {
  const { records, releaseRecord } = useClinic();
  const queue = records.filter((r) => r.status === "Pending Review");
  const released = records.filter((r) => r.status === "Ready" && r.remarks).slice(0, 4);
  const [remarks, setRemarks] = useState<Record<string, string>>({});

  return (
    <>
      <PageHeader title="Lab & Imaging Review" sub="Review findings before releasing to patients" actions={<RbacBadge />} />
      <div className="space-y-4">
        {queue.map((r) => (
          <div key={r.id} className="card-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-lg font-bold">{r.title}</p>
                <p className="text-sm text-muted-foreground">
                  {r.patient} • {r.sub} • {fmtDate(r.date)}
                </p>
              </div>
              <Status s={r.status} />
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {r.lab?.map((l) => (
                <div key={l.test} className="rounded-2xl bg-panel p-3">
                  <p className="text-xs text-muted-foreground">{l.test}</p>
                  <p className="tnum font-semibold">{l.value}</p>
                  <p className="text-xs text-muted-foreground">Normal: {l.range}</p>
                </div>
              ))}
            </div>
            <textarea
              className="field mt-4 min-h-20"
              placeholder="Add remarks for the patient"
              value={remarks[r.id] ?? ""}
              onChange={(e) => setRemarks({ ...remarks, [r.id]: e.target.value })}
            />
            <button
              className="btn btn-blue mt-3"
              onClick={() => {
                releaseRecord(r.id, (remarks[r.id] ?? "").trim() || "Reviewed — findings within acceptable limits.");
                toast.success("Released to patient", { description: `${r.title} is now Ready to view` });
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve &amp; Release to Patient
            </button>
          </div>
        ))}
        {!queue.length && (
          <div className="card-surface flex items-center gap-3 p-6">
            <CheckCircle2 className="h-6 w-6 text-emerald" />
            <p className="font-semibold">Review queue is clear.</p>
          </div>
        )}
        {released.length > 0 && (
          <div className="card-surface p-5">
            <p className="eyebrow text-muted-foreground">Recently released</p>
            <ul className="mt-3 space-y-2">
              {released.map((r) => (
                <li key={r.id} className="flex items-center justify-between rounded-xl bg-panel p-3 text-sm">
                  <span className="font-semibold">
                    {r.title} — {r.patient}
                  </span>
                  <span className="font-semibold text-emerald">Ready to view</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
