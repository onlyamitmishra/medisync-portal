import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader, RbacBadge, Stat, Status } from "@/components/Layout";
import { DOCTOR, today, useClinic } from "@/context/ClinicContext";

const toMin = (t: string) => {
  const [hm, ap] = t.split(" ");
  const [h, m] = hm!.split(":").map(Number);
  return ((h! % 12) + (ap === "PM" ? 12 : 0)) * 60 + m!;
};

export const Route = createFileRoute("/doctor/")({
  head: () => ({
    meta: [
      { title: "Daily Schedule — MediSync" },
      { name: "description", content: "Today's chronological schedule for the clinical workspace." },
      { property: "og:title", content: "Daily Schedule — MediSync" },
      { property: "og:description", content: "Today's chronological schedule for the clinical workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Schedule,
});

function Schedule() {
  const { appointments, setApptStatus, records } = useClinic();
  const list = appointments
    .filter((a) => a.doctor === DOCTOR && a.date === today() && a.status !== "Cancelled")
    .sort((a, b) => Number(!!b.priority) - Number(!!a.priority) || toMin(a.time) - toMin(b.time));

  return (
    <>
      <PageHeader
        title="Good day, Dr. Amit Mishra"
        sub={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) + " • Cardiology • Room 101"}
        actions={<RbacBadge />}
      />
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Stat label="Today's patients" value={String(list.length).padStart(2, "0")} bar="bg-clinical" />
        <Stat label="Waiting" value={String(list.filter((a) => a.status === "Waiting").length).padStart(2, "0")} bar="bg-amber" />
        <Stat label="Reports to review" value={String(records.filter((r) => r.status === "Pending Review").length).padStart(2, "0")} bar="bg-teal" />
      </div>
      <div className="card-surface space-y-2 p-4">
        {list.map((a) => (
          <div key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl bg-panel p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <p className="tnum w-20 font-extrabold text-clinical">{a.time}</p>
            <div className="min-w-0">
              <p className="truncate font-semibold">
                {a.patient}{" "}
                {a.priority && <span className="eyebrow ml-1 rounded-full bg-coral/15 px-2 py-0.5 text-coral">Priority</span>}
              </p>
              <p className="text-sm text-muted-foreground">
                {a.room} • {a.patientId}
              </p>
            </div>
            <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
              <Status s={a.status} />
              {(a.status === "Waiting" || a.status === "Upcoming") && (
                <button
                  className="btn btn-blue py-1.5"
                  onClick={() => {
                    setApptStatus(a.id, "In Consultation");
                    toast.success("Consultation started", { description: a.patient });
                  }}
                >
                  Start Consultation
                </button>
              )}
              {a.status === "In Consultation" && (
                <>
                  <Link to="/doctor/prescriptions" search={{ patient: a.patient }} className="btn btn-ghost bg-card py-1.5">
                    Write Rx
                  </Link>
                  <button
                    className="btn btn-teal py-1.5"
                    onClick={() => {
                      setApptStatus(a.id, "Completed");
                      toast.success("Visit completed");
                    }}
                  >
                    Complete
                  </button>
                </>
              )}
              <Link to="/doctor/history" search={{ patient: a.patient }} className="text-sm font-semibold text-clinical">
                History
              </Link>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
