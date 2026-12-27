import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, CreditCard, FileText, ShieldCheck, Clock, UserPlus } from "lucide-react";
import { Brand, RoleSwitcher } from "@/components/Layout";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MediSync — One portal for care, records & payments" },
      { name: "description", content: "An integrated 3-in-1 healthcare web app combining appointments, diagnostic reports and cashless payments." },
      { property: "og:title", content: "MediSync — One portal for care, records & payments" },
      { property: "og:description", content: "Appointments, diagnostic records and cashless billing in one role-aware portal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const pillars = [
  { tag: "BOOK", tone: "text-teal", icon: CalendarCheck, title: "Appointments without the queue" },
  { tag: "ACCESS", tone: "text-clinical", icon: FileText, title: "Records when they are ready" },
  { tag: "PAY", tone: "text-amber", icon: CreditCard, title: "Simple, transparent checkout" },
];

const solves = [
  { bar: "bg-teal", t: "24/7 Self-Service Scheduling", d: "Patients can book, modify, or cancel appointments without depending on clinic operating hours." },
  { bar: "bg-clinical", t: "Instant Report Access", d: "Mobile-friendly access to lab results and prescriptions as soon as they are released." },
  { bar: "bg-amber", t: "Cashless Payments", d: "A seamless checkout flow supporting modern digital payment methods." },
  { bar: "bg-emerald", t: "Less Administrative Work", d: "Automated reminders, invoices, payment tracking, and organized digital records." },
];

const portals = [
  { l: "P", c: "bg-teal", t: "Patient", to: "/patient", f: "Book appointments • View records • Pay bills", s: "Self-service healthcare journey" },
  { l: "D", c: "bg-clinical", t: "Doctor", to: "/doctor", f: "Schedule • Patient history • Prescriptions • Reports", s: "Clinical workspace" },
  { l: "A", c: "bg-amber", t: "Admin / Reception", to: "/admin", f: "Room allocation • Walk-ins • Billing • Audit logs", s: "Operational control center" },
];

function Landing() {
  return (
    <div className="min-h-screen">
      <section className="hero-glow text-on-dark">
        <div className="mx-auto max-w-6xl px-5 py-5">
          <div className="flex items-center justify-between gap-4">
            <Brand />
            <div className="flex items-center gap-3">
              <div className="hidden w-72 md:block">
                <RoleSwitcher />
              </div>
              <Link to="/register" className="btn btn-outline-dark px-4 py-2 text-xs sm:text-sm">
                <UserPlus className="h-4 w-4" />
                Register
              </Link>
            </div>
          </div>
          <div className="grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
            <div className="animate-rise">
              <span className="eyebrow inline-block rounded-full border border-on-dark/20 px-3 py-1.5 text-teal">
                Healthcare • Web platform
              </span>
              <h1 className="mt-6 text-5xl font-extrabold tracking-tight sm:text-7xl">MediSync</h1>
              <p className="mt-4 text-xl font-medium text-on-dark/90 sm:text-2xl">
                A cleaner way to experience healthcare. One portal for care, records &amp; payments.
              </p>
              <p className="mt-4 max-w-lg text-on-dark/60">
                An integrated 3-in-1 healthcare web application combining appointments, diagnostic reports &amp; payments through a modern, role-aware interface.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/login" className="btn btn-teal px-6 py-3">
                  Launch Portal <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/register" className="btn btn-outline-dark px-6 py-3">
                  Create Patient Account
                </Link>
                <a href="#features" className="btn px-4 py-3 text-on-dark/70 hover:text-on-dark">
                  Explore Features
                </a>
              </div>
            </div>
            <Link
              to="/login"
              className="block rounded-3xl bg-card p-6 text-foreground shadow-[var(--shadow-lift)] transition hover:-translate-y-1 animate-rise"
            >
              <div className="flex items-center justify-between">
                <p className="text-lg font-bold">Good morning, Amit</p>
                <span className="eyebrow rounded-full bg-teal/15 px-2.5 py-1 text-teal">Live</span>
              </div>
              <div className="mt-5 rounded-2xl bg-teal/10 p-4">
                <p className="eyebrow text-teal">Today • 10:30 AM</p>
                <p className="mt-1 font-semibold">Cardiology — Dr. Amit Mishra</p>
                <p className="text-sm text-muted-foreground">Room 101 • Arrive 10 min early</p>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-2xl bg-panel p-4">
                <div>
                  <p className="text-sm font-semibold">Report ready: Blood Panel</p>
                  <p className="text-xs text-emerald">Ready to view</p>
                </div>
                <span className="text-sm font-semibold text-clinical">View record →</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  ["04", "Appts"],
                  ["12", "Records"],
                  ["₹1,250", "Due"],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-2xl bg-panel p-3">
                    <p className="tnum font-extrabold">{v}</p>
                    <p className="text-xs text-muted-foreground">{l}</p>
                  </div>
                ))}
              </div>
            </Link>
          </div>
          <div id="features" className="grid gap-4 pb-16 md:grid-cols-3">
            {pillars.map((p) => (
              <div key={p.tag} className="rounded-3xl border border-on-dark/10 bg-navy-soft p-6">
                <p.icon className={"h-6 w-6 " + p.tone} />
                <p className={"eyebrow mt-4 " + p.tone}>{p.tag}</p>
                <p className="mt-2 text-xl font-bold">{p.title}</p>
                <p className="mt-1 text-sm text-on-dark/50">Patient-first workflow</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <p className="eyebrow text-teal">What MediSync solves</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Less waiting. Less paperwork.</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {solves.map((s) => (
            <div key={s.t} className="card-surface relative overflow-hidden p-6 pl-8">
              <span className={"absolute inset-y-0 left-0 w-1.5 " + s.bar} />
              <p className="text-lg font-bold">{s.t}</p>
              <p className="mt-2 text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <p className="eyebrow text-clinical">Three role-based portals</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          One platform, the right view for everyone.
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {portals.map((p) => (
            <Link to={p.to} key={p.t} className="card-surface p-6 transition hover:-translate-y-1">
              <span className={"grid h-12 w-12 place-items-center rounded-2xl text-lg font-extrabold text-on-dark " + p.c}>
                {p.l}
              </span>
              <p className="mt-4 text-xl font-bold">{p.t}</p>
              <p className="mt-2 text-sm">{p.f}</p>
              <p className="mt-3 text-sm text-muted-foreground">{p.s}</p>
            </Link>
          ))}
        </div>
        <div className="mt-10 grid gap-3 rounded-3xl bg-navy p-6 text-on-dark sm:grid-cols-4">
          {["Role-Based Interfaces", "Core Workflows", "Security Layer — JWT • MFA • Encryption", "Data & Audit"].map(
            (l, i) => (
              <div key={l} className="rounded-2xl bg-navy-soft p-4">
                <p className="eyebrow text-on-dark/40">Layer 0{i + 1}</p>
                <p className="mt-1 flex items-center gap-2 font-semibold">
                  {i === 2 ? <ShieldCheck className="h-4 w-4 shrink-0 text-emerald" /> : <Clock className="h-4 w-4 shrink-0 text-teal" />}
                  {l}
                </p>
              </div>
            ),
          )}
        </div>
      </section>
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © 2026 MediSync • Integrated Healthcare Portal
      </footer>
    </div>
  );
}
