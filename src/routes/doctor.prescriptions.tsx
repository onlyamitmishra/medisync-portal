import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, RbacBadge } from "@/components/Layout";
import { type Med, fmtDate, useClinic } from "@/context/ClinicContext";

export const Route = createFileRoute("/doctor/prescriptions")({
  validateSearch: (s: Record<string, unknown>): { patient?: string } =>
    typeof s["patient"] === "string" ? { patient: s["patient"] } : {},
  head: () => ({
    meta: [
      { title: "Prescription Builder — MediSync" },
      { name: "description", content: "Build and issue digital prescriptions to patients." },
      { property: "og:title", content: "Prescription Builder — MediSync" },
      { property: "og:description", content: "Build and issue digital prescriptions to patients." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Rx,
});

const blank: Med = { drug: "", dosage: "1 tablet", frequency: "Once daily", duration: "30 days" };

function Rx() {
  const { patient } = Route.useSearch();
  const { appointments, records, issuePrescription } = useClinic();
  const patients = Array.from(new Set(appointments.map((a) => a.patient)));
  const [p, setP] = useState(patient ?? "Amit Mishra");
  const [meds, setMeds] = useState<Med[]>([
    { ...blank, drug: "Rosuvastatin 10 mg", frequency: "Once daily (night)", duration: "90 days" },
  ]);
  const [notes, setNotes] = useState("Continue lifestyle changes. Repeat lipid profile after 12 weeks.");
  const set = (i: number, k: keyof Med, v: string) => setMeds(meds.map((m, j) => (j === i ? { ...m, [k]: v } : m)));

  const issue = () => {
    const valid = meds.filter((m) => m.drug.trim());
    if (!valid.length) {
      toast.error("Add at least one medication");
      return;
    }
    issuePrescription(p, valid, notes.trim());
    toast.success("Prescription issued", { description: `Published to ${p}'s Medical Records` });
    setMeds([{ ...blank }]);
    setNotes("");
  };

  const recent = records.filter((r) => r.category === "RX" && r.sub === "Dr. Amit Mishra").slice(0, 5);

  return (
    <>
      <PageHeader
        title="Digital Prescription Builder"
        sub="Issued prescriptions are digitally signed and published instantly"
        actions={<RbacBadge />}
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="card-surface space-y-4 p-6">
          <label className="block text-sm font-semibold">
            Patient
            <select className="field mt-1.5" value={p} onChange={(e) => setP(e.target.value)}>
              {patients.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {meds.map((m, i) => (
            <div key={i} className="grid gap-2 rounded-2xl bg-panel p-3 sm:grid-cols-[2fr_1fr_1.3fr_1fr_auto]">
              <input className="field" placeholder="Drug name & strength" value={m.drug} onChange={(e) => set(i, "drug", e.target.value)} />
              <input className="field" placeholder="Dosage" value={m.dosage} onChange={(e) => set(i, "dosage", e.target.value)} />
              <select className="field" value={m.frequency} onChange={(e) => set(i, "frequency", e.target.value)}>
                {["Once daily", "Once daily (night)", "Twice daily", "Thrice daily", "As needed (SOS)", "Weekly"].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <input className="field" placeholder="Duration" value={m.duration} onChange={(e) => set(i, "duration", e.target.value)} />
              <button aria-label="Remove" className="btn btn-ghost bg-card" onClick={() => setMeds(meds.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4 text-coral" />
              </button>
            </div>
          ))}
          <button className="btn btn-ghost" onClick={() => setMeds([...meds, { ...blank }])}>
            <Plus className="h-4 w-4" />
            Add medication
          </button>
          <label className="block text-sm font-semibold">
            Clinical notes
            <textarea className="field mt-1.5 min-h-24" value={notes} maxLength={600} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <button className="btn btn-blue w-full py-3" onClick={issue}>
            <Send className="h-4 w-4" />
            Issue Prescription
          </button>
        </div>
        <div className="card-surface h-fit p-5">
          <p className="eyebrow text-muted-foreground">Recently issued</p>
          <ul className="mt-3 space-y-2 text-sm">
            {recent.map((r) => (
              <li key={r.id} className="rounded-xl bg-panel p-3">
                <p className="font-semibold">{r.patient}</p>
                <p className="text-muted-foreground">
                  {r.meds?.length} meds • {fmtDate(r.date)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
