import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { apiRequest, setStoredToken } from "@/lib/helpers";

export type Role = "patient" | "doctor" | "admin";
export type ApptStatus = "Upcoming" | "Waiting" | "In Consultation" | "Completed" | "Cancelled";

export interface PatientProfile {
  name: string;
  id: string;
  email?: string;
}

export interface Appointment {
  id: string;
  patient: string;
  patientId: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  room: string;
  status: ApptStatus;
  fee: number;
  invoiceId?: string;
  priority?: boolean;
}

export interface LabRow {
  test: string;
  value: string;
  range: string;
  flag?: "High" | "Low";
}

export interface Med {
  drug: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface MedRecord {
  id: string;
  title: string;
  sub: string;
  date: string;
  category: "LAB" | "RX";
  status: "Ready" | "Pending Review";
  patient: string;
  lab?: LabRow[];
  meds?: Med[];
  notes?: string;
  remarks?: string;
}

export type InvStatus = "Pending" | "Paid" | "Refund Requested" | "Refunded" | "Refund Rejected";

export interface Invoice {
  id: string;
  title: string;
  doctor: string;
  base: number;
  gst: number;
  status: InvStatus;
  method?: string;
  paidAt?: string;
  date: string;
  patient: string;
  refundReason?: string;
}

export interface Room {
  id: string;
  name: string;
  dept: string;
  doctor: string;
  status: "Occupied" | "Available" | "Maintenance";
}

export interface Audit {
  id: string;
  ts: string;
  user: string;
  role: string;
  action: string;
  detail: string;
  security: string;
}

export interface DoctorInfo {
  name: string;
  yrs: number;
  slots: string[];
  fee: number;
  room: string;
}

export const PATIENT: PatientProfile = {
  name: "Amit Mishra",
  id: "MS-PT-20417",
  email: "amit.mishra@gmail.com",
};
export const DOCTOR = "Dr. Amit Mishra";

export const today = () => new Date().toISOString().slice(0, 10);
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const total = (i: Invoice) => i.base + i.gst;
export const fmtDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
const uid = (p: string) => p + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();

export const DOCTORS: Record<string, DoctorInfo[]> = {
  Cardiology: [
    { name: "Dr. Amit Mishra", yrs: 12, slots: ["10:30 AM", "11:15 AM", "04:00 PM"], fee: 1000, room: "Room 101" },
    { name: "Dr. Hamid Hussain", yrs: 10, slots: ["12:00 PM", "02:00 PM", "05:00 PM"], fee: 950, room: "Room 102" },
  ],
  "General Medicine": [
    { name: "Dr. Chinmay M", yrs: 9, slots: ["09:00 AM", "11:00 AM", "03:00 PM"], fee: 650, room: "Room 103" },
  ],
  Orthopedics: [
    { name: "Dr. Dhritiman Samanta", yrs: 14, slots: ["10:00 AM", "02:30 PM", "04:30 PM"], fee: 1100, room: "Room 104" },
  ],
  Dermatology: [
    { name: "Dr. Nikhil G", yrs: 8, slots: ["11:30 AM", "01:30 PM", "04:15 PM"], fee: 800, room: "Room 105" },
  ],
  Pediatrics: [
    { name: "Dr. Shreyank", yrs: 11, slots: ["09:30 AM", "12:30 PM", "03:30 PM"], fee: 750, room: "Room 106" },
  ],
};

export const ALL_DOCTORS = Object.entries(DOCTORS).flatMap(([specialty, list]) =>
  list.map((d) => ({ ...d, specialty })),
);

const blood: LabRow[] = [
  { test: "Haemoglobin", value: "14.2 g/dL", range: "13.0 – 17.0" },
  { test: "WBC Count", value: "7,800 /µL", range: "4,000 – 11,000" },
  { test: "Platelets", value: "2.6 lakh /µL", range: "1.5 – 4.0 lakh" },
  { test: "Fasting Glucose", value: "108 mg/dL", range: "70 – 100", flag: "High" },
  { test: "LDL Cholesterol", value: "142 mg/dL", range: "< 130", flag: "High" },
  { test: "HDL Cholesterol", value: "46 mg/dL", range: "> 40" },
  { test: "Creatinine", value: "0.9 mg/dL", range: "0.7 – 1.3" },
];

const ecg: LabRow[] = [
  { test: "Heart Rate", value: "76 bpm", range: "60 – 100" },
  { test: "PR Interval", value: "160 ms", range: "120 – 200" },
  { test: "QRS Duration", value: "92 ms", range: "< 120" },
  { test: "QTc", value: "410 ms", range: "< 440" },
  { test: "Rhythm", value: "Normal sinus", range: "Sinus" },
];

const mk = (
  id: string,
  title: string,
  sub: string,
  date: string,
  category: "LAB" | "RX",
  extra: Partial<MedRecord> = {},
): MedRecord => ({ id, title, sub, date, category, status: "Ready", patient: PATIENT.name, ...extra });

function seed() {
  const t = today();
  const appointments: Appointment[] = [
    { id: "AP-1001", patient: PATIENT.name, patientId: PATIENT.id, doctor: DOCTOR, specialty: "Cardiology", date: t, time: "10:30 AM", room: "Room 101", status: "Waiting", fee: 1000, invoiceId: "MS-2026-1042" },
    { id: "AP-1002", patient: "Priya Nair", patientId: "MS-PT-20388", doctor: DOCTOR, specialty: "Cardiology", date: t, time: "11:15 AM", room: "Room 101", status: "Upcoming", fee: 1000 },
    { id: "AP-1003", patient: "Rahul Verma", patientId: "MS-PT-20311", doctor: DOCTOR, specialty: "Cardiology", date: t, time: "09:30 AM", room: "Room 101", status: "Completed", fee: 1000 },
    { id: "AP-1004", patient: "Sunita Devi", patientId: "MS-PT-20290", doctor: DOCTOR, specialty: "Cardiology", date: t, time: "04:00 PM", room: "Room 101", status: "Upcoming", fee: 1000 },
    { id: "AP-0990", patient: PATIENT.name, patientId: PATIENT.id, doctor: "Dr. Chinmay M", specialty: "General Medicine", date: "2026-10-14", time: "09:00 AM", room: "Room 103", status: "Completed", fee: 650 },
    { id: "AP-0975", patient: PATIENT.name, patientId: PATIENT.id, doctor: "Dr. Hamid Hussain", specialty: "Cardiology", date: "2026-09-28", time: "12:00 PM", room: "Room 102", status: "Completed", fee: 950 },
    { id: "AP-0960", patient: PATIENT.name, patientId: PATIENT.id, doctor: "Dr. Nikhil G", specialty: "Dermatology", date: "2026-09-21", time: "11:30 AM", room: "Room 105", status: "Completed", fee: 800 },
  ];

  const records: MedRecord[] = [
    mk("RC-12", "Comprehensive Blood Panel", "Laboratory", "2026-09-28", "LAB", { lab: blood }),
    mk("RC-11", "Prescription — Cardiology", "Dr. Amit Mishra", "2026-09-28", "RX", {
      meds: [
        { drug: "Atorvastatin 20 mg", dosage: "1 tablet", frequency: "Once daily (night)", duration: "90 days" },
        { drug: "Metoprolol 25 mg", dosage: "1 tablet", frequency: "Twice daily", duration: "30 days" },
        { drug: "Aspirin 75 mg", dosage: "1 tablet", frequency: "Once daily after lunch", duration: "30 days" },
      ],
      notes: "Low-salt diet, 30 min brisk walk daily. Review lipid profile in 3 months.",
    }),
    mk("RC-10", "ECG Report", "Cardiology", "2026-09-21", "LAB", { lab: ecg }),
    mk("RC-09", "Thyroid Profile", "Laboratory", "2026-09-10", "LAB", {
      lab: [
        { test: "TSH", value: "2.4 µIU/mL", range: "0.4 – 4.0" },
        { test: "Free T4", value: "1.2 ng/dL", range: "0.8 – 1.8" },
      ],
    }),
    mk("RC-08", "Prescription — Dermatology", "Dr. Nikhil G", "2026-09-21", "RX", {
      meds: [{ drug: "Cetirizine 10 mg", dosage: "1 tablet", frequency: "At bedtime", duration: "10 days" }],
      notes: "Avoid harsh soaps.",
    }),
    mk("RC-07", "HbA1c", "Laboratory", "2026-08-30", "LAB", {
      lab: [{ test: "HbA1c", value: "5.9 %", range: "< 5.7", flag: "High" }],
    }),
    mk("RC-06", "Chest X-Ray", "Radiology", "2026-08-12", "LAB", {
      lab: [
        { test: "Lung fields", value: "Clear", range: "Clear" },
        { test: "Cardiac silhouette", value: "Normal", range: "Normal" },
      ],
    }),
    mk("RC-05", "Vitamin D & B12", "Laboratory", "2026-07-25", "LAB", {
      lab: [
        { test: "Vitamin D", value: "18 ng/mL", range: "30 – 100", flag: "Low" },
        { test: "Vitamin B12", value: "410 pg/mL", range: "200 – 900" },
      ],
    }),
    mk("RC-04", "Prescription — General Medicine", "Dr. Chinmay M", "2026-07-25", "RX", {
      meds: [{ drug: "Cholecalciferol 60,000 IU", dosage: "1 sachet", frequency: "Weekly", duration: "8 weeks" }],
    }),
    mk("RC-03", "Lipid Profile", "Laboratory", "2026-06-18", "LAB", {
      lab: [{ test: "Total Cholesterol", value: "228 mg/dL", range: "< 200", flag: "High" }],
    }),
    mk("RC-02", "Urine Routine", "Laboratory", "2026-05-02", "LAB", {
      lab: [
        { test: "Protein", value: "Nil", range: "Nil" },
        { test: "Glucose", value: "Nil", range: "Nil" },
      ],
    }),
    mk("RC-01", "2D Echocardiogram", "Cardiology", "2026-04-15", "LAB", {
      lab: [{ test: "Ejection Fraction", value: "60 %", range: "55 – 70" }],
    }),
    mk("RC-13", "Treadmill Stress Test (TMT)", "Cardiology", t, "LAB", {
      status: "Pending Review",
      lab: [
        { test: "Max HR achieved", value: "152 bpm", range: "> 85% target" },
        { test: "ST changes", value: "None", range: "None" },
        { test: "Duration", value: "9 min (Bruce)", range: "—" },
      ],
    }),
    mk("RC-14", "Holter Monitoring 24h", "Cardiology", t, "LAB", {
      status: "Pending Review",
      patient: "Priya Nair",
      lab: [
        { test: "Avg HR", value: "78 bpm", range: "60 – 100" },
        { test: "PVCs", value: "Occasional", range: "< 1%" },
      ],
    }),
  ];

  const invoices: Invoice[] = [
    { id: "MS-2026-1042", title: "Cardiology Consultation", doctor: DOCTOR, base: 1000, gst: 180, status: "Pending", date: t, patient: PATIENT.name },
    { id: "MS-2026-1039", title: "Sample Collection Fee", doctor: "Laboratory", base: 70, gst: 0, status: "Pending", date: "2026-09-28", patient: PATIENT.name },
    { id: "MS-2026-1021", title: "General Medicine Consultation", doctor: "Dr. Chinmay M", base: 650, gst: 117, status: "Paid", method: "UPI", paidAt: "2026-10-14", date: "2026-10-14", patient: PATIENT.name },
    { id: "MS-2026-0998", title: "Comprehensive Blood Panel", doctor: "Laboratory", base: 1800, gst: 324, status: "Paid", method: "Card", paidAt: "2026-09-28", date: "2026-09-28", patient: PATIENT.name },
    { id: "MS-2026-0974", title: "Dermatology Consultation", doctor: "Dr. Nikhil G", base: 800, gst: 144, status: "Refunded", method: "Net Banking", paidAt: "2026-09-19", date: "2026-09-19", patient: PATIENT.name },
    { id: "MS-2026-1040", title: "ECG", doctor: "Cardiology", base: 500, gst: 90, status: "Paid", method: "UPI", paidAt: t, date: t, patient: "Priya Nair" },
    { id: "MS-2026-1041", title: "Orthopedics Consultation", doctor: "Dr. Dhritiman Samanta", base: 1100, gst: 198, status: "Refund Requested", method: "Card", paidAt: t, date: t, patient: "Rohan Das", refundReason: "Doctor unavailable — rescheduled by clinic" },
  ];

  const rooms: Room[] = [
    { id: "101", name: "Room 101", dept: "Cardiology", doctor: "Dr. Amit Mishra", status: "Occupied" },
    { id: "102", name: "Room 102", dept: "Cardiology", doctor: "Dr. Hamid Hussain", status: "Occupied" },
    { id: "103", name: "Room 103", dept: "General Medicine", doctor: "Dr. Chinmay M", status: "Available" },
    { id: "104", name: "Room 104", dept: "Orthopedics", doctor: "Dr. Dhritiman Samanta", status: "Occupied" },
    { id: "105", name: "Room 105", dept: "Dermatology", doctor: "Dr. Nikhil G", status: "Available" },
    { id: "106", name: "Room 106", dept: "Pediatrics", doctor: "Dr. Shreyank", status: "Available" },
  ];

  const now = Date.now();
  const at = (m: number) => new Date(now - m * 60000).toISOString();
  const audit: Audit[] = [
    { id: "AU-6", ts: at(5), user: "Amit Mishra", role: "Patient", action: "Login", detail: "JWT issued • MFA verified", security: "MFA ✓" },
    { id: "AU-5", ts: at(32), user: "Dr. Amit Mishra", role: "Doctor", action: "Viewed Medical Record", detail: "ECG Report — Amit Mishra", security: "AES-256" },
    { id: "AU-4", ts: at(64), user: "Reception — Meera", role: "Admin", action: "Room Override", detail: "Room 103 → Available (Dr. Chinmay M)", security: "RBAC ✓" },
    { id: "AU-3", ts: at(95), user: "Priya Nair", role: "Patient", action: "Processed Payment", detail: "MS-2026-1040 • ₹590 • UPI", security: "TLS 1.3" },
    { id: "AU-2", ts: at(180), user: "Dr. Amit Mishra", role: "Doctor", action: "Issued Prescription", detail: "Rahul Verma", security: "Signed" },
    { id: "AU-1", ts: at(260), user: "Unknown", role: "—", action: "Failed Login", detail: "3 invalid OTP attempts — locked 15 min", security: "Blocked" },
  ];

  return { appointments, records, invoices, rooms, audit };
}

type Data = ReturnType<typeof seed>;

interface ClinicStore extends Data {
  role: Role;
  setRole: (r: Role) => void;
  authed: boolean;
  setAuthed: (b: boolean) => void;
  currentPatient: PatientProfile;
  setCurrentPatient: (p: PatientProfile) => void;
  apiOnline: boolean;
  log: (a: Omit<Audit, "id" | "ts">) => void;
  bookAppointment: (a: { specialty: string; doctor: string; time: string; date: string; fee: number }) => Appointment;
  cancelAppointment: (id: string) => void;
  rescheduleAppointment: (id: string, date: string, time: string) => void;
  setApptStatus: (id: string, s: ApptStatus) => void;
  addWalkIn: (p: { name: string; specialty: string; doctor: string; room: string; time: string; priority: boolean }) => void;
  payInvoice: (id: string, method: string) => void;
  requestRefund: (id: string, reason: string) => void;
  resolveRefund: (id: string, approve: boolean) => void;
  issuePrescription: (patient: string, meds: Med[], notes: string) => void;
  releaseRecord: (id: string, remarks: string) => void;
  updateRoom: (id: string, patch: Partial<Room>) => void;
  signOut: () => void;
  reset: () => void;
}

const ClinicCtx = createContext<ClinicStore | null>(null);
const STORAGE_KEY = "medisync-state-v2";

const ROLE_USER: Record<Role, [string, string]> = {
  patient: [PATIENT.name, "Patient"],
  doctor: [DOCTOR, "Doctor"],
  admin: ["Reception — Meera", "Admin"],
};

export function ClinicProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(seed);
  const [role, setRoleState] = useState<Role>("patient");
  const [authed, setAuthed] = useState(false);
  const [currentPatient, setCurrentPatient] = useState<PatientProfile>(PATIENT);
  const [apiOnline, setApiOnline] = useState(false);
  const loaded = useRef(false);

  // Restore local state first, then sync from backend API if available
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.data) setData(parsed.data);
        if (parsed.role) setRoleState(parsed.role);
        if (typeof parsed.authed === "boolean") setAuthed(parsed.authed);
        if (parsed.currentPatient) setCurrentPatient(parsed.currentPatient);
      }
    } catch {
      // ignore corrupted storage
    }
    loaded.current = true;

    apiRequest<Data>("/api/state")
      .then((remote) => {
        setData({
          appointments: remote.appointments,
          records: remote.records,
          invoices: remote.invoices,
          rooms: remote.rooms,
          audit: remote.audit,
        });
        setApiOnline(true);
      })
      .catch(() => {
        setApiOnline(false);
      });
  }, []);

  useEffect(() => {
    if (loaded.current) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, role, authed, currentPatient }));
      } catch {
        // ignore quota errors
      }
    }
  }, [data, role, authed, currentPatient]);

  const entry = (a: Omit<Audit, "id" | "ts">): Audit => ({
    ...a,
    id: uid("AU"),
    ts: new Date().toISOString(),
  });

  const act = (r: Role, action: string, detail: string, security = "RBAC ✓") => {
    const [user, rl] = r === "patient" ? [currentPatient.name, "Patient"] : ROLE_USER[r];
    return entry({ user, role: rl, action, detail, security });
  };

  const sync = (path: string, options: RequestInit) => {
    apiRequest(path, options)
      .then(() => setApiOnline(true))
      .catch(() => setApiOnline(false));
  };

  const store: ClinicStore = {
    ...data,
    role,
    authed,
    setAuthed,
    currentPatient,
    setCurrentPatient,
    apiOnline,

    setRole: (r) => {
      setRoleState(r);
      const a = act(r, "Role Switch", `Entered ${ROLE_USER[r][1]} portal`, "JWT scope ✓");
      setData((d) => ({ ...d, audit: [a, ...d.audit] }));
      sync("/api/audit", { method: "POST", body: JSON.stringify(a) });
    },

    log: (a) => {
      const e = entry(a);
      setData((d) => ({ ...d, audit: [e, ...d.audit] }));
      sync("/api/audit", { method: "POST", body: JSON.stringify(a) });
    },

    bookAppointment: (a) => {
      const invId = "MS-2026-" + (1043 + data.invoices.length);
      const room = data.rooms.find((r) => r.doctor === a.doctor)?.name ?? "Room 103";
      const appt: Appointment = {
        id: uid("AP"),
        patient: currentPatient.name,
        patientId: currentPatient.id,
        doctor: a.doctor,
        specialty: a.specialty,
        date: a.date,
        time: a.time,
        room,
        status: "Upcoming",
        fee: a.fee,
        invoiceId: invId,
      };
      const inv: Invoice = {
        id: invId,
        title: `${a.specialty} Consultation`,
        doctor: a.doctor,
        base: a.fee,
        gst: Math.round(a.fee * 0.18),
        status: "Pending",
        date: a.date,
        patient: currentPatient.name,
      };
      setData((d) => ({
        ...d,
        appointments: [appt, ...d.appointments],
        invoices: [inv, ...d.invoices],
        audit: [act("patient", "Booked Appointment", `${a.doctor} • ${fmtDate(a.date)} ${a.time}`), ...d.audit],
      }));
      sync("/api/appointments", {
        method: "POST",
        body: JSON.stringify({ ...a, patient: currentPatient.name, patientId: currentPatient.id }),
      });
      return appt;
    },

    cancelAppointment: (id) => {
      setData((d) => {
        const ap = d.appointments.find((x) => x.id === id);
        const inv = d.invoices.find((i) => i.id === ap?.invoiceId);
        const invoices = d.invoices.map((i) =>
          i.id !== ap?.invoiceId
            ? i
            : i.status === "Paid"
              ? { ...i, status: "Refund Requested" as InvStatus, refundReason: "Appointment cancelled by patient" }
              : i.status === "Pending"
                ? { ...i, status: "Refunded" as InvStatus, base: 0, gst: 0 }
                : i,
        );
        return {
          ...d,
          invoices,
          appointments: d.appointments.map((x) => (x.id === id ? { ...x, status: "Cancelled" } : x)),
          audit: [
            act("patient", "Cancelled Appointment", `${ap?.doctor} • ${ap?.time}${inv?.status === "Paid" ? " • refund requested" : ""}`),
            ...d.audit,
          ],
        };
      });
      sync(`/api/appointments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "cancel" }),
      });
    },

    rescheduleAppointment: (id, date, time) => {
      setData((d) => ({
        ...d,
        appointments: d.appointments.map((x) => (x.id === id ? { ...x, date, time, status: "Upcoming" } : x)),
        audit: [act("patient", "Rescheduled Appointment", `${id} → ${fmtDate(date)} ${time}`), ...d.audit],
      }));
      sync(`/api/appointments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ date, time }),
      });
    },

    setApptStatus: (id, s) => {
      setData((d) => ({
        ...d,
        appointments: d.appointments.map((x) => (x.id === id ? { ...x, status: s } : x)),
        audit: [
          act("doctor", s === "In Consultation" ? "Started Consultation" : `Marked ${s}`, d.appointments.find((x) => x.id === id)?.patient ?? ""),
          ...d.audit,
        ],
      }));
      sync(`/api/appointments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: s }),
      });
    },

    addWalkIn: (p) => {
      setData((d) => ({
        ...d,
        appointments: [
          {
            id: uid("AP"),
            patient: p.name,
            patientId: uid("MS-WK"),
            doctor: p.doctor,
            specialty: p.specialty,
            date: today(),
            time: p.time,
            room: p.room,
            status: "Waiting",
            fee: 0,
            priority: p.priority,
          },
          ...d.appointments,
        ],
        audit: [
          act("admin", p.priority ? "Emergency Override" : "Registered Walk-in", `${p.name} → ${p.doctor}, ${p.room} @ ${p.time}`),
          ...d.audit,
        ],
      }));
      sync("/api/appointments/walk-in", { method: "POST", body: JSON.stringify(p) });
    },

    payInvoice: (id, method) => {
      setData((d) => {
        const inv = d.invoices.find((i) => i.id === id);
        if (!inv) return d;
        return {
          ...d,
          invoices: d.invoices.map((i) => (i.id === id ? { ...i, status: "Paid", method, paidAt: today() } : i)),
          audit: [act("patient", "Processed Payment", `${id} • ${inr(total(inv))} • ${method}`, "TLS 1.3 • Tokenised"), ...d.audit],
        };
      });
      sync(`/api/invoices/${encodeURIComponent(id)}/pay`, {
        method: "POST",
        body: JSON.stringify({ method }),
      });
    },

    requestRefund: (id, reason) => {
      setData((d) => ({
        ...d,
        invoices: d.invoices.map((i) => (i.id === id ? { ...i, status: "Refund Requested", refundReason: reason } : i)),
        audit: [act("patient", "Refund Requested", `${id} — ${reason}`), ...d.audit],
      }));
      sync(`/api/invoices/${encodeURIComponent(id)}/refund`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
    },

    resolveRefund: (id, approve) => {
      setData((d) => ({
        ...d,
        invoices: d.invoices.map((i) => (i.id === id ? { ...i, status: approve ? "Refunded" : "Refund Rejected" } : i)),
        audit: [act("admin", approve ? "Refund Approved" : "Refund Rejected", id), ...d.audit],
      }));
      sync(`/api/invoices/${encodeURIComponent(id)}/refund`, {
        method: "PATCH",
        body: JSON.stringify({ approve }),
      });
    },

    issuePrescription: (patient, meds, notes) => {
      setData((d) => ({
        ...d,
        records: [
          {
            id: uid("RC"),
            title: "Prescription — Cardiology",
            sub: DOCTOR,
            date: today(),
            category: "RX",
            status: "Ready",
            patient,
            meds,
            notes,
          },
          ...d.records,
        ],
        audit: [act("doctor", "Issued Prescription", `${patient} • ${meds.length} medication(s)`, "Digitally signed"), ...d.audit],
      }));
      sync("/api/records/prescription", {
        method: "POST",
        body: JSON.stringify({ patient, meds, notes, doctor: DOCTOR }),
      });
    },

    releaseRecord: (id, remarks) => {
      setData((d) => ({
        ...d,
        records: d.records.map((r) => (r.id === id ? { ...r, status: "Ready", remarks } : r)),
        audit: [act("doctor", "Released Report", d.records.find((r) => r.id === id)?.title ?? id, "AES-256"), ...d.audit],
      }));
      sync(`/api/records/${encodeURIComponent(id)}/release`, {
        method: "PATCH",
        body: JSON.stringify({ remarks }),
      });
    },

    updateRoom: (id, patch) => {
      setData((d) => ({
        ...d,
        rooms: d.rooms.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        audit: [
          act("admin", "Room Override", `Room ${id} → ${patch.status ?? ""}${patch.doctor !== undefined ? ` ${patch.doctor || "unassigned"}` : ""}`),
          ...d.audit,
        ],
      }));
      sync(`/api/rooms/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
    },

    signOut: () => {
      setStoredToken(null);
      setAuthed(false);
      setCurrentPatient(PATIENT);
    },

    reset: () => {
      setData(seed());
      sync("/api/reset", { method: "POST" });
    },
  };

  return <ClinicCtx.Provider value={store}>{children}</ClinicCtx.Provider>;
}

export const useClinic = () => {
  const s = useContext(ClinicCtx);
  if (!s) throw new Error("ClinicProvider missing");
  return s;
};
