import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Download, Lock } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, Status } from "@/components/Layout";
import { type Invoice, fmtDate, inr, total, useClinic } from "@/context/ClinicContext";
import { buildPdf, downloadBlob } from "@/lib/helpers";

export const Route = createFileRoute("/patient/billing")({
  head: () => ({
    meta: [
      { title: "Billing & Payments — MediSync" },
      { name: "description", content: "Cashless checkout with UPI, cards and net banking." },
      { property: "og:title", content: "Billing & Payments — MediSync" },
      { property: "og:description", content: "Simple, transparent checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Billing,
});

export function receipt(i: Invoice, patientId: string) {
  downloadBlob(
    buildPdf(
      "PAYMENT RECEIPT",
      [
        `#Invoice ${i.id}`,
        `Patient: ${i.patient} (${patientId})`,
        `Service: ${i.title}`,
        `Provider: ${i.doctor}`,
        `Date: ${fmtDate(i.date)}`,
        "",
        `Consultation / service: ${inr(i.base)}`,
        `GST (18%): ${inr(i.gst)}`,
        `#Total paid: ${inr(total(i))}`,
        "",
        `Method: ${i.method ?? "-"}   Paid on: ${i.paidAt ? fmtDate(i.paidAt) : "-"}`,
        `Status: ${i.status}`,
      ],
      `RECEIPT ${i.id}`,
    ),
    `Receipt_${i.id}.pdf`,
  );
}

const REFUND_DAYS = 7;

function Billing() {
  const { invoices, payInvoice, requestRefund, currentPatient } = useClinic();
  const mine = invoices.filter((i) => i.patient === currentPatient.name);
  const pending = mine.filter((i) => i.status === "Pending");
  const [sel, setSel] = useState(pending[0]?.id ?? "");
  useEffect(() => {
    if (!pending.find((p) => p.id === sel)) setSel(pending[0]?.id ?? "");
  }, [pending.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const inv = pending.find((i) => i.id === sel);
  const [method, setMethod] = useState<"UPI" | "Card" | "Net Banking">("UPI");
  const [upi, setUpi] = useState("amit.mishra@okhdfc");
  const [card, setCard] = useState({ no: "4111 1111 1111 1111", exp: "08/29", cvv: "" });
  const [bank, setBank] = useState("HDFC Bank");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Invoice | null>(null);
  const [refund, setRefund] = useState<Invoice | null>(null);
  const [reason, setReason] = useState("");

  const pay = () => {
    if (!inv) return;
    if (method === "UPI" && !/^[\w.-]+@[\w]+$/.test(upi)) {
      toast.error("Enter a valid UPI ID (e.g. name@okhdfc)");
      return;
    }
    if (
      method === "Card" &&
      (card.no.replace(/\s/g, "").length < 15 || !/^\d{2}\/\d{2}$/.test(card.exp) || !/^\d{3}$/.test(card.cvv))
    ) {
      toast.error("Check card number, expiry (MM/YY) and 3-digit CVV");
      return;
    }
    setBusy(true);
    setTimeout(() => {
      payInvoice(inv.id, method);
      setDone({ ...inv, status: "Paid", method, paidAt: new Date().toISOString().slice(0, 10) });
      setBusy(false);
      toast.success(`Payment of ${inr(total(inv))} successful`);
    }, 900);
  };

  const eligible = (i: Invoice) =>
    i.status === "Paid" && i.paidAt && (Date.now() - new Date(i.paidAt).getTime()) / 864e5 <= REFUND_DAYS;

  const Radio = ({ v, l }: { v: typeof method; l: string }) => (
    <button
      onClick={() => setMethod(v)}
      className={
        "flex w-full items-center gap-3 rounded-2xl border p-4 text-left font-semibold " +
        (method === v ? "border-teal bg-teal/5" : "border-transparent bg-panel")
      }
    >
      <span className={"grid h-5 w-5 place-items-center rounded-full border-2 " + (method === v ? "border-teal" : "border-muted-foreground/40")}>
        {method === v && <span className="h-2.5 w-2.5 rounded-full bg-teal" />}
      </span>
      {l}
    </button>
  );

  return (
    <>
      <PageHeader title="Billing & Payments" sub="Cashless, secure checkout" />
      {inv ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-surface p-6">
            <p className="text-lg font-bold">Payment summary</p>
            {pending.length > 1 && (
              <select className="field mt-3" value={sel} onChange={(e) => setSel(e.target.value)}>
                {pending.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} — {p.title} ({inr(total(p))})
                  </option>
                ))}
              </select>
            )}
            <div className="mt-4 rounded-2xl bg-panel p-5">
              <p className="eyebrow text-muted-foreground">Invoice #{inv.id}</p>
              <p className="mt-2 font-bold">{inv.title}</p>
              <p className="text-sm text-muted-foreground">{inv.doctor}</p>
              <div className="tnum mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Consultation</span>
                  <span>{inr(inv.base)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST</span>
                  <span>{inr(inv.gst)}</span>
                </div>
                <div className="flex justify-between border-t pt-3 text-base font-extrabold">
                  <span>Total</span>
                  <span>{inr(total(inv))}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="card-surface p-6">
            <p className="text-lg font-bold">Choose payment method</p>
            <div className="mt-4 space-y-2">
              <Radio v="UPI" l="UPI" />
              <Radio v="Card" l="Credit / Debit" />
              <Radio v="Net Banking" l="Net Banking" />
            </div>
            <div className="mt-4">
              {method === "UPI" && (
                <input className="field" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="yourname@upi" />
              )}
              {method === "Card" && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="field col-span-2"
                    value={card.no}
                    onChange={(e) => setCard({ ...card, no: e.target.value })}
                    placeholder="Card number"
                  />
                  <input
                    className="field"
                    value={card.exp}
                    onChange={(e) => setCard({ ...card, exp: e.target.value })}
                    placeholder="MM/YY"
                  />
                  <input
                    className="field"
                    value={card.cvv}
                    maxLength={3}
                    onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "") })}
                    placeholder="CVV"
                  />
                </div>
              )}
              {method === "Net Banking" && (
                <select className="field" value={bank} onChange={(e) => setBank(e.target.value)}>
                  {["HDFC Bank", "State Bank of India", "ICICI Bank", "Axis Bank", "Kotak Mahindra"].map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              )}
            </div>
            <button disabled={busy} onClick={pay} className="btn btn-teal mt-4 w-full py-3">
              <Lock className="h-4 w-4" />
              {busy ? "Processing securely…" : `Pay ${inr(total(inv))}`}
            </button>
          </div>
        </div>
      ) : (
        <div className="card-surface flex items-center gap-3 p-6">
          <CheckCircle2 className="h-6 w-6 text-emerald" />
          <p className="font-semibold">All caught up — no pending bills.</p>
        </div>
      )}

      <section className="card-surface mt-6 overflow-x-auto p-6">
        <p className="text-lg font-bold">Payment Tracking &amp; Refunds</p>
        <p className="text-sm text-muted-foreground">
          Refunds can be requested within {REFUND_DAYS} days of payment, per clinic policy.
        </p>
        <table className="mt-4 w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="pb-2">Invoice</th>
              <th>Service</th>
              <th>Date</th>
              <th className="text-right">Amount</th>
              <th className="pl-4">Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {mine.map((i) => (
              <tr key={i.id} className="border-t">
                <td className="py-3 font-semibold">{i.id}</td>
                <td>{i.title}</td>
                <td>{fmtDate(i.date)}</td>
                <td className="tnum text-right">{inr(total(i))}</td>
                <td className="pl-4">
                  <Status s={i.status} />
                </td>
                <td className="space-x-2 text-right">
                  {i.status === "Paid" && (
                    <button className="font-semibold text-clinical" onClick={() => receipt(i, currentPatient.id)}>
                      Receipt
                    </button>
                  )}
                  {eligible(i) && (
                    <button
                      className="font-semibold text-amber"
                      onClick={() => {
                        setRefund(i);
                        setReason("");
                      }}
                    >
                      Request Refund
                    </button>
                  )}
                  {i.status === "Pending" && (
                    <button className="font-semibold text-teal" onClick={() => setSel(i.id)}>
                      Pay
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <Dialog open={!!done} onOpenChange={(o) => !o && setDone(null)}>
        <DialogContent className="rounded-3xl text-center">
          <DialogHeader>
            <DialogTitle className="text-center">Payment successful</DialogTitle>
          </DialogHeader>
          {done && (
            <>
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald" />
              <p className="tnum text-3xl font-extrabold">{inr(total(done))}</p>
              <p className="text-sm text-muted-foreground">
                {done.id} • {done.method} • Paid
              </p>
              <button className="btn btn-teal" onClick={() => receipt(done, currentPatient.id)}>
                <Download className="h-4 w-4" />
                Download Invoice Receipt
              </button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!refund} onOpenChange={(o) => !o && setRefund(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>Request refund — {refund?.id}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Refund of {refund && inr(total(refund))} to original {refund?.method} account. Reception reviews requests within 3–5 working days.
          </p>
          <textarea
            className="field min-h-24"
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for refund"
          />
          <button
            className="btn btn-amber"
            onClick={() => {
              if (reason.trim().length < 5) {
                toast.error("Please describe the reason");
                return;
              }
              requestRefund(refund!.id, reason.trim());
              toast.success("Refund requested");
              setRefund(null);
            }}
          >
            Submit request
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
