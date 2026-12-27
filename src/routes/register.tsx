import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  HeartPulse,
  Lock,
  MapPin,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/Layout";
import { ALL_DOCTORS, useClinic } from "@/context/ClinicContext";
import { apiRequest, setStoredToken } from "@/lib/helpers";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Patient Registration — MediSync" },
      { name: "description", content: "Create your MediSync patient account with medical profile, emergency contacts, and insurance details." },
      { property: "og:title", content: "Patient Registration — MediSync" },
      { property: "og:description", content: "Secure onboarding for MediSync healthcare portal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});

const INDIAN_STATES = [
  "Karnataka",
  "Maharashtra",
  "Delhi",
  "Tamil Nadu",
  "Telangana",
  "West Bengal",
  "Gujarat",
  "Rajasthan",
  "Uttar Pradesh",
  "Kerala",
  "Punjab",
  "Haryana",
  "Odisha",
  "Assam",
  "Bihar",
  "Madhya Pradesh",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];
const ALLERGY_OPTIONS = ["None", "Penicillin", "Sulfa drugs", "Aspirin", "Peanuts", "Latex", "Dust / Pollen"];
const CONDITION_OPTIONS = ["None", "Hypertension", "Diabetes", "Asthma", "Thyroid", "Heart Disease", "Arthritis"];
const INSURANCE_PROVIDERS = [
  "Self-pay (No insurance)",
  "Star Health",
  "HDFC ERGO",
  "ICICI Lombard",
  "Niva Bupa",
  "Care Health",
  "CGHS / Government Scheme",
  "Corporate Group Insurance",
];

const STEPS = [
  { id: 1, title: "Personal & Account", desc: "Identity & login", icon: User },
  { id: 2, title: "Address & Emergency", desc: "Contact details", icon: MapPin },
  { id: 3, title: "Medical Profile", desc: "Health & doctor", icon: HeartPulse },
  { id: 4, title: "Review & Consent", desc: "Verify & create", icon: ShieldCheck },
];

interface RegisterResponse {
  token: string;
  user: { id: string; name: string; email: string; role: "patient"; patientId: string };
}

function getAge(dob: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob + "T00:00:00");
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
}

function getPasswordStrength(pw: string): { label: string; score: number; bar: string } {
  if (!pw) return { label: "", score: 0, bar: "bg-border" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: "Weak", score: 1, bar: "bg-coral" };
  if (score === 2) return { label: "Fair", score: 2, bar: "bg-amber" };
  if (score === 3) return { label: "Good", score: 3, bar: "bg-clinical" };
  return { label: "Strong", score: 4, bar: "bg-emerald" };
}

function RegisterPage() {
  const nav = useNavigate();
  const { setCurrentPatient, setRole, setAuthed, log } = useClinic();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    dob: "",
    gender: "Male",
    email: "",
    phone: "",
    abhaId: "",
    password: "",
    confirmPassword: "",
    address: "",
    city: "",
    state: "Karnataka",
    pincode: "",
    emergencyName: "",
    emergencyRelation: "Parent",
    emergencyPhone: "",
    bloodGroup: "O+",
    allergies: [] as string[],
    customAllergy: "",
    conditions: [] as string[],
    medications: "",
    preferredDoctor: ALL_DOCTORS[0]?.name ?? "Dr. Amit Mishra",
    insuranceProvider: "Self-pay (No insurance)",
    policyNumber: "",
    termsAccepted: false,
    emrConsent: false,
    smsConsent: true,
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggleChip = (key: "allergies" | "conditions", item: string) => {
    setForm((prev) => {
      const current = prev[key];
      if (item === "None") return { ...prev, [key]: current.includes("None") ? [] : ["None"] };
      const withoutNone = current.filter((x) => x !== "None");
      return {
        ...prev,
        [key]: withoutNone.includes(item)
          ? withoutNone.filter((x) => x !== item)
          : [...withoutNone, item],
      };
    });
  };

  const age = useMemo(() => getAge(form.dob), [form.dob]);
  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);

  const validateStep = (target: number): string | null => {
    if (target === 1) {
      if (form.fullName.trim().length < 2) return "Please enter your full name.";
      if (!form.dob) return "Please select your date of birth.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a valid email address.";
      if (form.phone.replace(/\D/g, "").length < 10) return "Enter a valid 10-digit mobile number.";
      if (form.password.length < 8) return "Password must be at least 8 characters.";
      if (form.password !== form.confirmPassword) return "Passwords do not match.";
    }
    if (target === 2) {
      if (form.address.trim().length < 5) return "Please enter your residential address.";
      if (form.city.trim().length < 2) return "Please enter your city.";
      if (!/^\d{6}$/.test(form.pincode.trim())) return "Enter a valid 6-digit PIN code.";
      if (form.emergencyName.trim().length < 2) return "Please add an emergency contact name.";
      if (form.emergencyPhone.replace(/\D/g, "").length < 10) return "Enter a valid emergency phone number.";
    }
    if (target === 4) {
      if (!form.termsAccepted) return "Please accept the Terms of Service & Privacy Policy.";
      if (!form.emrConsent) return "Electronic medical record consent is required to register.";
    }
    return null;
  };

  const next = () => {
    const err = validateStep(step);
    if (err) {
      toast.error(err);
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const submit = async () => {
    const err = validateStep(4);
    if (err) {
      toast.error(err);
      return;
    }

    const allergyList = [
      ...form.allergies.filter((a) => a !== "None"),
      ...(form.customAllergy.trim() ? [form.customAllergy.trim()] : []),
    ];

    setBusy(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        dob: form.dob,
        gender: form.gender,
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        abhaId: form.abhaId.trim(),
        password: form.password,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state,
        pincode: form.pincode.trim(),
        emergencyName: form.emergencyName.trim(),
        emergencyRelation: form.emergencyRelation,
        emergencyPhone: form.emergencyPhone.trim(),
        bloodGroup: form.bloodGroup,
        allergies: allergyList,
        conditions: form.conditions.filter((c) => c !== "None"),
        medications: form.medications.trim(),
        preferredDoctor: form.preferredDoctor,
        insuranceProvider: form.insuranceProvider,
        policyNumber: form.policyNumber.trim(),
        smsConsent: form.smsConsent,
      };

      const res = await apiRequest<RegisterResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setStoredToken(res.token);
      setCurrentPatient({
        name: res.user.name,
        id: res.user.patientId,
        email: res.user.email,
      });
      setRole("patient");
      setAuthed(true);
      setCreatedId(res.user.patientId);
      toast.success("Account created successfully", { description: `Patient ID: ${res.user.patientId}` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.toLowerCase().includes("already exists") || msg.toLowerCase().includes("valid") || msg.toLowerCase().includes("required")) {
        toast.error(msg);
      } else {
        // Offline local fallback so the form still demonstrates end-to-end when API server isn't running
        const localId = `MS-PT-${Math.floor(30000 + Math.random() * 69999)}`;
        setCurrentPatient({
          name: form.fullName.trim(),
          id: localId,
          email: form.email.trim().toLowerCase(),
        });
        setRole("patient");
        setAuthed(true);
        log({
          user: form.fullName.trim(),
          role: "Patient",
          action: "Registered Account",
          detail: `Patient ID ${localId} created (local mode)`,
          security: "Consent ✓",
        });
        setCreatedId(localId);
        toast.success("Account created (local mode)", {
          description: `Patient ID: ${localId}. Start the backend server with "npm run server" to persist to SQLite.`,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  if (createdId) {
    return (
      <div className="hero-glow grid min-h-screen place-items-center p-4">
        <div className="w-full max-w-lg rounded-3xl bg-card p-8 text-center shadow-[var(--shadow-lift)] animate-rise">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald/15 text-emerald">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="eyebrow mt-5 text-emerald">Registration complete</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy">
            Welcome to MediSync, {form.fullName}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your digital health profile is active and linked with your care team.
          </p>
          <div className="mt-6 rounded-2xl bg-panel p-5 text-left text-sm">
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Patient ID</span>
              <span className="tnum font-extrabold text-teal">{createdId}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Email</span>
              <span className="font-semibold">{form.email}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Primary Doctor</span>
              <span className="font-semibold">{form.preferredDoctor}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Blood Group</span>
              <span className="font-semibold">{form.bloodGroup}</span>
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button className="btn btn-teal flex-1 py-3" onClick={() => nav({ to: "/patient" })}>
              Enter Patient Portal <ArrowRight className="h-4 w-4" />
            </button>
            <Link to="/patient/appointments" search={{ book: true }} className="btn btn-ghost flex-1 py-3">
              Book First Visit
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hero-glow min-h-screen px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Brand className="text-on-dark" />
          <div className="text-sm text-on-dark/70">
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-teal hover:underline">
              Sign in →
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
          {/* Left progress rail */}
          <aside className="rounded-3xl border border-on-dark/10 bg-navy-soft/80 p-6 text-on-dark h-fit">
            <span className="eyebrow inline-block rounded-full bg-teal/20 px-3 py-1 text-teal">
              Patient Onboarding
            </span>
            <h1 className="mt-4 text-2xl font-extrabold leading-tight">
              Create your health portal account
            </h1>
            <p className="mt-2 text-sm text-on-dark/60">
              Complete once for instant appointments, digital records, and cashless billing.
            </p>

            <ol className="mt-8 space-y-4">
              {STEPS.map((s) => {
                const done = step > s.id;
                const active = step === s.id;
                return (
                  <li key={s.id} className="flex items-start gap-3">
                    <span
                      className={
                        "grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-extrabold transition " +
                        (done
                          ? "bg-emerald text-on-dark"
                          : active
                            ? "bg-teal text-on-dark"
                            : "bg-navy text-on-dark/40")
                      }
                    >
                      {done ? <Check className="h-4 w-4" /> : `0${s.id}`}
                    </span>
                    <div className="min-w-0">
                      <p className={"text-sm font-bold " + (active || done ? "text-on-dark" : "text-on-dark/45")}>
                        {s.title}
                      </p>
                      <p className="text-xs text-on-dark/45">{s.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-8 space-y-2 rounded-2xl bg-navy p-4 text-xs text-on-dark/65">
              <p className="flex items-center gap-2 font-semibold text-on-dark">
                <Lock className="h-3.5 w-3.5 text-emerald" />
                Protected health data
              </p>
              <p>Passwords are salted &amp; hashed with scrypt. Your records are encrypted and strictly role-gated.</p>
            </div>
          </aside>

          {/* Main form card */}
          <section className="rounded-3xl bg-card p-6 shadow-[var(--shadow-lift)] sm:p-8 animate-rise">
            <div className="mb-6 flex items-center justify-between border-b pb-4">
              <div>
                <p className="eyebrow text-teal">Step 0{step} of 04</p>
                <h2 className="mt-1 text-xl font-extrabold text-navy">{STEPS[step - 1]!.title}</h2>
              </div>
              <span className="hidden rounded-full bg-panel px-3 py-1 text-xs font-semibold text-muted-foreground sm:inline">
                {Math.round((step / 4) * 100)}% complete
              </span>
            </div>

            {step === 1 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold sm:col-span-2">
                  Full legal name *
                  <input
                    className="field mt-1.5"
                    placeholder="e.g., Rohan Kulkarni"
                    value={form.fullName}
                    onChange={(e) => set("fullName", e.target.value)}
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Date of birth * {age !== null && <span className="ml-1 font-normal text-teal">({age} yrs)</span>}
                  <input
                    type="date"
                    className="field mt-1.5"
                    max={new Date().toISOString().slice(0, 10)}
                    value={form.dob}
                    onChange={(e) => set("dob", e.target.value)}
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Gender *
                  <select className="field mt-1.5" value={form.gender} onChange={(e) => set("gender", e.target.value)}>
                    {["Male", "Female", "Other", "Prefer not to say"].map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold">
                  Email address *
                  <input
                    type="email"
                    className="field mt-1.5"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Mobile number *
                  <input
                    type="tel"
                    className="field mt-1.5 tnum"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </label>

                <label className="block text-sm font-semibold sm:col-span-2">
                  ABHA Health ID <span className="font-normal text-muted-foreground">(optional — Ayushman Bharat)</span>
                  <input
                    className="field mt-1.5 tnum"
                    placeholder="91-XXXX-XXXX-XXXX"
                    value={form.abhaId}
                    onChange={(e) => set("abhaId", e.target.value)}
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Password *
                  <input
                    type="password"
                    className="field mt-1.5"
                    placeholder="Minimum 8 characters"
                    value={form.password}
                    onChange={(e) => set("password", e.target.value)}
                  />
                  {strength.label && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3, 4].map((i) => (
                          <span
                            key={i}
                            className={"h-1.5 flex-1 rounded-full " + (i <= strength.score ? strength.bar : "bg-panel")}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground">{strength.label}</span>
                    </div>
                  )}
                </label>

                <label className="block text-sm font-semibold">
                  Confirm password *
                  <input
                    type="password"
                    className="field mt-1.5"
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => set("confirmPassword", e.target.value)}
                  />
                </label>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold sm:col-span-2">
                    Street address / Apartment *
                    <input
                      className="field mt-1.5"
                      placeholder="House no., street, landmark"
                      value={form.address}
                      onChange={(e) => set("address", e.target.value)}
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    City *
                    <input
                      className="field mt-1.5"
                      placeholder="Bengaluru"
                      value={form.city}
                      onChange={(e) => set("city", e.target.value)}
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    State *
                    <select className="field mt-1.5" value={form.state} onChange={(e) => set("state", e.target.value)}>
                      {INDIAN_STATES.map((st) => (
                        <option key={st}>{st}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">
                    PIN code *
                    <input
                      className="field mt-1.5 tnum"
                      maxLength={6}
                      placeholder="560038"
                      value={form.pincode}
                      onChange={(e) => set("pincode", e.target.value.replace(/\D/g, ""))}
                    />
                  </label>
                </div>

                <div className="rounded-2xl bg-panel p-5">
                  <p className="eyebrow mb-3 text-clinical">Emergency Contact</p>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block text-sm font-semibold sm:col-span-1">
                      Contact name *
                      <input
                        className="field mt-1.5"
                        placeholder="Full name"
                        value={form.emergencyName}
                        onChange={(e) => set("emergencyName", e.target.value)}
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      Relationship *
                      <select
                        className="field mt-1.5"
                        value={form.emergencyRelation}
                        onChange={(e) => set("emergencyRelation", e.target.value)}
                      >
                        {["Parent", "Spouse", "Sibling", "Friend", "Guardian"].map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-sm font-semibold">
                      Phone number *
                      <input
                        type="tel"
                        className="field mt-1.5 tnum"
                        placeholder="+91 98765 00000"
                        value={form.emergencyPhone}
                        onChange={(e) => set("emergencyPhone", e.target.value)}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Blood group
                    <select
                      className="field mt-1.5"
                      value={form.bloodGroup}
                      onChange={(e) => set("bloodGroup", e.target.value)}
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg}>{bg}</option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-sm font-semibold">
                    Preferred primary doctor
                    <select
                      className="field mt-1.5"
                      value={form.preferredDoctor}
                      onChange={(e) => set("preferredDoctor", e.target.value)}
                    >
                      {ALL_DOCTORS.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name} — {d.specialty}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold">Known allergies</p>
                  <div className="flex flex-wrap gap-2">
                    {ALLERGY_OPTIONS.map((a) => (
                      <button
                        type="button"
                        key={a}
                        onClick={() => toggleChip("allergies", a)}
                        className={
                          "rounded-full px-3.5 py-1.5 text-xs font-semibold transition " +
                          (form.allergies.includes(a)
                            ? "bg-teal text-on-dark"
                            : "bg-panel text-muted-foreground hover:bg-teal/10")
                        }
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                  <input
                    className="field mt-2.5"
                    placeholder="Other allergies (optional)"
                    value={form.customAllergy}
                    onChange={(e) => set("customAllergy", e.target.value)}
                  />
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold">Existing medical conditions</p>
                  <div className="flex flex-wrap gap-2">
                    {CONDITION_OPTIONS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => toggleChip("conditions", c)}
                        className={
                          "rounded-full px-3.5 py-1.5 text-xs font-semibold transition " +
                          (form.conditions.includes(c)
                            ? "bg-clinical text-on-dark"
                            : "bg-panel text-muted-foreground hover:bg-clinical/10")
                        }
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block text-sm font-semibold">
                  Current medications <span className="font-normal text-muted-foreground">(optional)</span>
                  <textarea
                    className="field mt-1.5 min-h-20"
                    placeholder="List any ongoing prescriptions or supplements"
                    value={form.medications}
                    onChange={(e) => set("medications", e.target.value)}
                  />
                </label>

                <div className="rounded-2xl bg-panel p-5">
                  <p className="eyebrow mb-3 text-amber">Insurance Information (Optional)</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-semibold">
                      Provider
                      <select
                        className="field mt-1.5"
                        value={form.insuranceProvider}
                        onChange={(e) => set("insuranceProvider", e.target.value)}
                      >
                        {INSURANCE_PROVIDERS.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-sm font-semibold">
                      Policy / Member ID
                      <input
                        className="field mt-1.5"
                        placeholder="e.g., POL-2026-8841"
                        disabled={form.insuranceProvider.startsWith("Self-pay")}
                        value={form.policyNumber}
                        onChange={(e) => set("policyNumber", e.target.value)}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <div className="grid gap-3 rounded-2xl bg-panel p-5 text-sm sm:grid-cols-2">
                  <div>
                    <p className="eyebrow text-muted-foreground">Patient</p>
                    <p className="mt-1 font-bold">{form.fullName}</p>
                    <p className="text-muted-foreground">
                      {form.gender} {age !== null ? `• ${age} yrs` : ""} • Blood {form.bloodGroup}
                    </p>
                    <p className="text-muted-foreground">{form.email}</p>
                    <p className="text-muted-foreground">{form.phone}</p>
                  </div>
                  <div>
                    <p className="eyebrow text-muted-foreground">Care &amp; Address</p>
                    <p className="mt-1 font-bold">{form.preferredDoctor}</p>
                    <p className="text-muted-foreground">
                      {form.address}, {form.city}, {form.state} - {form.pincode}
                    </p>
                    <p className="text-muted-foreground">
                      Emergency: {form.emergencyName} ({form.emergencyRelation})
                    </p>
                  </div>
                  <div className="border-t pt-3 sm:col-span-2">
                    <p className="text-muted-foreground">
                      <span className="font-semibold text-foreground">Allergies:</span>{" "}
                      {[...form.allergies.filter((a) => a !== "None"), form.customAllergy.trim()].filter(Boolean).join(", ") || "None reported"}
                      {" • "}
                      <span className="font-semibold text-foreground">Insurance:</span> {form.insuranceProvider}
                      {form.policyNumber ? ` (${form.policyNumber})` : ""}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-teal"
                      checked={form.termsAccepted}
                      onChange={(e) => set("termsAccepted", e.target.checked)}
                    />
                    <span>
                      I agree to MediSync's <span className="font-semibold text-teal">Terms of Service</span> and{" "}
                      <span className="font-semibold text-teal">Privacy Policy</span>. *
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-teal"
                      checked={form.emrConsent}
                      onChange={(e) => set("emrConsent", e.target.checked)}
                    />
                    <span>
                      I consent to storing my medical records electronically and sharing them with my authorized doctors. *
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-panel p-4 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-teal"
                      checked={form.smsConsent}
                      onChange={(e) => set("smsConsent", e.target.checked)}
                    />
                    <span className="text-muted-foreground">
                      Send me automated appointment reminders and lab report alerts via SMS / email.
                    </span>
                  </label>
                </div>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-3 border-t pt-5">
              {step > 1 ? (
                <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              ) : (
                <Link to="/login" className="btn btn-ghost">
                  Cancel
                </Link>
              )}

              {step < 4 ? (
                <button type="button" className="btn btn-teal px-6" onClick={next}>
                  Continue <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button type="button" disabled={busy} className="btn btn-teal px-6" onClick={submit}>
                  <ShieldCheck className="h-4 w-4" />
                  {busy ? "Creating account…" : "Complete Registration"}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
