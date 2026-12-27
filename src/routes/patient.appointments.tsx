import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, Status } from "@/components/Layout";
import { type Appointment, DOCTORS, fmtDate, inr, today, useClinic } from "@/context/ClinicContext";

export const Route = createFileRoute("/patient/appointments")({
  validateSearch: (s: Record<string, unknown>): { book?: boolean } =>
    s["book"] === true || s["book"] === "true" ? { book: true } : {},
  head: () => ({
    meta: [
      { title: "Appointments — MediSync" },
      { name: "description", content: "Book, reschedule or cancel appointments 24/7." },
      { property: "og:title", content: "Appointments — MediSync" },
      { property: "og:description", content: "Self-service appointment booking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Appointments,
});

const SPECS = Object.keys(DOCTORS);
const dayOptions = () =>
  Array.from({ length: 5 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });

function Appointments() {
  const { book } = Route.useSearch();
  const nav = useNavigate();
  const { appointments, invoices, cancelAppointment, currentPatient } = useClinic();
  const [resch, setResch] = useState<Appointment | null>(null);
  const [cancel, setCancel] = useState<Appointment | null>(null);
  const mine = appointments.filter((a) => a.patient === currentPatient.name);
  const upcoming = mine.filter((a) => a.status === "Upcoming" || a.status === "Waiting");
  const past = mine.filter((a) => !(a.status === "Upcoming" || a.status === "Waiting"));
  const paid = (a: Appointment) => invoices.find((i) => i.id === a.invoiceId)?.status === "Paid";

  if (book) {
    return <Wizard onDone={() => nav({ to: "/patient" })} onBack={() => nav({ to: "/patient/appointments", search: {} })} />;
  }

  const Row = ({ a }: { a: Appointment }) => (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-panel p-4">
      <div className="min-w-0">
        <p className="truncate font-semibold">
          {a.doctor} <span className="font-normal text-muted-foreground">• {a.specialty}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {fmtDate(a.date)} • {a.time} • {a.room}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Status s={a.status} />
        {(a.status === "Upcoming" || a.status === "Waiting") && (
          <>
            <button className="btn btn-ghost bg-card py-1.5" onClick={() => setResch(a)}>
              Modify
            </button>
            <button className="btn py-1.5 text-coral" onClick={() => setCancel(a)}>
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title="My Appointments"
        sub="Book, modify or cancel anytime — 24/7 self-service"
        actions={
          <button className="btn btn-teal" onClick={() => nav({ to: "/patient/appointments", search: { book: true } })}>
            <Plus className="h-4 w-4" />
            Book
          </button>
        }
      />
      <section className="card-surface p-6">
        <p className="eyebrow mb-3 text-teal">Upcoming</p>
        <div className="space-y-2">
          {upcoming.length ? (
            upcoming.map((a) => <Row key={a.id} a={a} />)
          ) : (
            <p className="text-sm text-muted-foreground">No upcoming appointments — book one above.</p>
          )}
        </div>
      </section>
      <section className="card-surface mt-4 p-6">
        <p className="eyebrow mb-3 text-muted-foreground">Past &amp; cancelled</p>
        <div className="space-y-2">
          {past.length ? past.map((a) => <Row key={a.id} a={a} />) : <p className="text-sm text-muted-foreground">No past visits yet.</p>}
        </div>
      </section>
      {resch && <Reschedule a={resch} onClose={() => setResch(null)} />}
      <Dialog open={!!cancel} onOpenChange={(o) => !o && setCancel(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>Cancel appointment?</DialogTitle>
          </DialogHeader>
          {cancel && (
            <>
              <p className="text-sm">
                {cancel.doctor} • {fmtDate(cancel.date)} {cancel.time}
              </p>
              <div className="rounded-2xl bg-amber/10 p-4 text-sm">
                {paid(cancel)
                  ? "Refund policy: this visit is already paid. A full refund request will be raised automatically and processed by reception within 3–5 working days."
                  : "No payment has been made yet — the pending invoice will be voided."}
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={() => setCancel(null)}>
                  Keep
                </button>
                <button
                  className="btn btn-amber"
                  onClick={() => {
                    cancelAppointment(cancel.id);
                    toast.success("Appointment cancelled", {
                      description: paid(cancel) ? "Refund request submitted" : "Invoice voided",
                    });
                    setCancel(null);
                  }}
                >
                  Confirm cancel
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Reschedule({ a, onClose }: { a: Appointment; onClose: () => void }) {
  const { rescheduleAppointment } = useClinic();
  const doc = Object.values(DOCTORS)
    .flat()
    .find((d) => d.name === a.doctor);
  const [date, setDate] = useState(a.date);
  const [time, setTime] = useState(a.time);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle>Reschedule with {a.doctor}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          {dayOptions().map((d) => (
            <button
              key={d}
              onClick={() => setDate(d)}
              className={"rounded-xl px-3 py-2 text-sm font-semibold " + (date === d ? "bg-teal text-on-dark" : "bg-panel")}
            >
              {fmtDate(d)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(doc?.slots ?? [a.time]).map((t) => (
            <button
              key={t}
              onClick={() => setTime(t)}
              className={"rounded-xl px-3 py-2 text-sm font-semibold " + (time === t ? "bg-clinical text-on-dark" : "bg-panel")}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          className="btn btn-teal"
          onClick={() => {
            rescheduleAppointment(a.id, date, time);
            toast.success("Rescheduled", { description: `${fmtDate(date)} • ${time}` });
            onClose();
          }}
        >
          Save new slot
        </button>
      </DialogContent>
    </Dialog>
  );
}

function Wizard({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const { bookAppointment } = useClinic();
  const [spec, setSpec] = useState("Cardiology");
  const [doc, setDoc] = useState<string>("");
  const [time, setTime] = useState("");
  const [date, setDate] = useState(today());
  const [step, setStep] = useState(1);
  const d = DOCTORS[spec]?.find((x) => x.name === doc);
  const steps = [
    ["01", "Choose specialty"],
    ["02", "Choose doctor"],
    ["03", "Select slot"],
    ["04", "Confirm"],
  ];
  const confirm = () => {
    if (!d) return;
    bookAppointment({ specialty: spec, doctor: d.name, time, date, fee: d.fee });
    toast.success("Appointment booked!", {
      description: `${d.name} • ${fmtDate(date)} ${time} — invoice added to Billing`,
    });
    onDone();
  };
  return (
    <>
      <PageHeader
        title="Book an appointment"
        sub="Select your preferred care option"
        actions={
          <button className="btn btn-ghost" onClick={onBack}>
            ← Back
          </button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <ol className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-5">
          {steps.map(([n, l], i) => (
            <li key={n} className="flex shrink-0 items-center gap-3">
              <span
                className={
                  "grid h-10 w-10 place-items-center rounded-2xl text-sm font-extrabold " +
                  (step > i + 1
                    ? "bg-emerald text-on-dark"
                    : step === i + 1
                      ? i === 3
                        ? "bg-clinical text-on-dark"
                        : "bg-teal text-on-dark"
                      : "bg-card text-muted-foreground")
                }
              >
                {step > i + 1 ? <Check className="h-4 w-4" /> : n}
              </span>
              <span className={"text-sm font-semibold " + (step === i + 1 ? "" : "text-muted-foreground")}>{l}</span>
            </li>
          ))}
        </ol>
        <div className="card-surface p-6">
          <h2 className="text-lg font-bold">Book an appointment</h2>
          <p className="text-sm text-muted-foreground">Select your preferred care option</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {SPECS.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setSpec(s);
                  setDoc("");
                  setTime("");
                  setStep(2);
                }}
                className={"eyebrow rounded-full px-4 py-2 " + (spec === s ? "bg-teal text-on-dark" : "bg-panel text-muted-foreground")}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {dayOptions().map((x) => (
              <button
                key={x}
                onClick={() => setDate(x)}
                className={"rounded-xl px-3 py-1.5 text-xs font-semibold " + (date === x ? "bg-navy text-on-dark" : "bg-panel")}
              >
                {x === today() ? "Today" : fmtDate(x)}
              </button>
            ))}
          </div>
          <div className="mt-5 space-y-3">
            {DOCTORS[spec]?.map((x) => (
              <div
                key={x.name}
                className={"rounded-2xl border p-4 transition " + (doc === x.name ? "border-teal bg-teal/5" : "border-transparent bg-panel")}
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-clinical text-sm font-bold text-on-dark">
                    DR
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{x.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {spec} • {x.yrs} yrs • {x.room} • {inr(x.fee)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {x.slots.map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        setDoc(x.name);
                        setTime(t);
                        setStep(4);
                      }}
                      className={"tnum rounded-xl px-3 py-1.5 text-sm font-semibold " + (doc === x.name && time === t ? "bg-teal text-on-dark" : "bg-card")}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {d && time && (
            <div className="mt-5 rounded-2xl bg-panel p-4 text-sm">
              <p className="eyebrow mb-2 text-clinical">04 Confirm</p>
              {[
                ["Specialty", spec],
                ["Doctor", d.name],
                ["Date & time", `${fmtDate(date)} • ${time}`],
                ["Consultation fee", inr(d.fee) + " + 18% GST"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-1">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-semibold">{v}</span>
                </div>
              ))}
            </div>
          )}
          <button disabled={!d || !time} onClick={confirm} className="btn btn-teal mt-5 w-full py-3">
            {d && time ? "Confirm Booking" : "Continue"} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );
}
