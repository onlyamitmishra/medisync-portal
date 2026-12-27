import { DatabaseSync } from "node:sqlite";
import { DB_PATH, hashPassword } from "./auth.mjs";

export const DOCTORS_SEED = [
  {
    id: "DR-101",
    name: "Dr. Amit Mishra",
    specialty: "Cardiology",
    yrs: 12,
    slots: ["10:30 AM", "11:15 AM", "04:00 PM"],
    fee: 1000,
    room: "Room 101",
    email: "dr.amit@medisync.in",
  },
  {
    id: "DR-102",
    name: "Dr. Hamid Hussain",
    specialty: "Cardiology",
    yrs: 10,
    slots: ["12:00 PM", "02:00 PM", "05:00 PM"],
    fee: 950,
    room: "Room 102",
    email: "dr.hamid@medisync.in",
  },
  {
    id: "DR-103",
    name: "Dr. Chinmay M",
    specialty: "General Medicine",
    yrs: 9,
    slots: ["09:00 AM", "11:00 AM", "03:00 PM"],
    fee: 650,
    room: "Room 103",
    email: "dr.chinmay@medisync.in",
  },
  {
    id: "DR-104",
    name: "Dr. Dhritiman Samanta",
    specialty: "Orthopedics",
    yrs: 14,
    slots: ["10:00 AM", "02:30 PM", "04:30 PM"],
    fee: 1100,
    room: "Room 104",
    email: "dr.dhritiman@medisync.in",
  },
  {
    id: "DR-105",
    name: "Dr. Nikhil G",
    specialty: "Dermatology",
    yrs: 8,
    slots: ["11:30 AM", "01:30 PM", "04:15 PM"],
    fee: 800,
    room: "Room 105",
    email: "dr.nikhil@medisync.in",
  },
  {
    id: "DR-106",
    name: "Dr. Shreyank",
    specialty: "Pediatrics",
    yrs: 11,
    slots: ["09:30 AM", "12:30 PM", "03:30 PM"],
    fee: 750,
    room: "Room 106",
    email: "dr.shreyank@medisync.in",
  },
];

const BLOOD_PANEL = [
  { test: "Haemoglobin", value: "14.2 g/dL", range: "13.0 – 17.0" },
  { test: "WBC Count", value: "7,800 /µL", range: "4,000 – 11,000" },
  { test: "Platelets", value: "2.6 lakh /µL", range: "1.5 – 4.0 lakh" },
  { test: "Fasting Glucose", value: "108 mg/dL", range: "70 – 100", flag: "High" },
  { test: "LDL Cholesterol", value: "142 mg/dL", range: "< 130", flag: "High" },
  { test: "HDL Cholesterol", value: "46 mg/dL", range: "> 40" },
  { test: "Creatinine", value: "0.9 mg/dL", range: "0.7 – 1.3" },
];

const ECG_REPORT = [
  { test: "Heart Rate", value: "76 bpm", range: "60 – 100" },
  { test: "PR Interval", value: "160 ms", range: "120 – 200" },
  { test: "QRS Duration", value: "92 ms", range: "< 120" },
  { test: "QTc", value: "410 ms", range: "< 440" },
  { test: "Rhythm", value: "Normal sinus", range: "Sinus" },
];

const todayIso = () => new Date().toISOString().slice(0, 10);

export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('patient', 'doctor', 'admin')),
      patient_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      dob TEXT,
      gender TEXT,
      abha_id TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      pincode TEXT,
      emergency_name TEXT,
      emergency_relation TEXT,
      emergency_phone TEXT,
      blood_group TEXT,
      allergies TEXT,
      conditions TEXT,
      medications TEXT,
      preferred_doctor TEXT,
      insurance_provider TEXT,
      policy_number TEXT,
      sms_consent INTEGER DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      specialty TEXT NOT NULL,
      yrs INTEGER NOT NULL,
      slots_json TEXT NOT NULL,
      fee INTEGER NOT NULL,
      room TEXT NOT NULL,
      email TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      patient TEXT NOT NULL,
      patient_id TEXT NOT NULL,
      doctor TEXT NOT NULL,
      specialty TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      room TEXT NOT NULL,
      status TEXT NOT NULL,
      fee INTEGER NOT NULL,
      invoice_id TEXT,
      priority INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS medical_records (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      sub TEXT NOT NULL,
      date TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('LAB', 'RX')),
      status TEXT NOT NULL,
      patient TEXT NOT NULL,
      lab_json TEXT,
      meds_json TEXT,
      notes TEXT,
      remarks TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      doctor TEXT NOT NULL,
      base INTEGER NOT NULL,
      gst INTEGER NOT NULL,
      status TEXT NOT NULL,
      method TEXT,
      paid_at TEXT,
      date TEXT NOT NULL,
      patient TEXT NOT NULL,
      refund_reason TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      dept TEXT NOT NULL,
      doctor TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      ts TEXT NOT NULL,
      user TEXT NOT NULL,
      role TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      security TEXT NOT NULL
    );
  `);
}

export function seedDatabase({ force = false } = {}) {
  const existing = db.prepare("SELECT COUNT(*) as count FROM doctors").get();
  if (!force && existing.count > 0) return;

  if (force) {
    db.exec(`
      DELETE FROM audit_logs;
      DELETE FROM rooms;
      DELETE FROM invoices;
      DELETE FROM medical_records;
      DELETE FROM appointments;
      DELETE FROM doctors;
      DELETE FROM patients;
      DELETE FROM users;
    `);
  }

  const nowIso = new Date().toISOString();
  const t = todayIso();

  // Seed users
  const insertUser = db.prepare(
    "INSERT OR IGNORE INTO users (id, name, email, password_hash, role, patient_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  insertUser.run("USR-PT-001", "Amit Mishra", "amit.mishra@gmail.com", hashPassword("demo1234"), "patient", "MS-PT-20417", nowIso);
  insertUser.run("USR-DR-001", "Dr. Amit Mishra", "dr.amit@medisync.in", hashPassword("demo1234"), "doctor", null, nowIso);
  insertUser.run("USR-AD-001", "Reception — Meera", "reception@medisync.in", hashPassword("demo1234"), "admin", null, nowIso);

  // Seed default patient profile
  const insertPatient = db.prepare(`
    INSERT OR IGNORE INTO patients (
      id, user_id, full_name, email, phone, dob, gender, abha_id, address, city, state, pincode,
      emergency_name, emergency_relation, emergency_phone, blood_group, allergies, conditions,
      medications, preferred_doctor, insurance_provider, policy_number, sms_consent, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertPatient.run(
    "MS-PT-20417",
    "USR-PT-001",
    "Amit Mishra",
    "amit.mishra@gmail.com",
    "+91 98765 43210",
    "1994-06-15",
    "Male",
    "91-4821-7734-1029",
    "42 Indiranagar 100 Feet Rd",
    "Bengaluru",
    "Karnataka",
    "560038",
    "Sunita Mishra",
    "Mother",
    "+91 98765 11122",
    "O+",
    "Penicillin",
    "Mild Hypertension",
    "Aspirin 75 mg",
    "Dr. Amit Mishra",
    "Star Health",
    "SH-2026-88412",
    1,
    nowIso,
  );

  // Seed the exact 6 doctors
  const insertDoc = db.prepare(
    "INSERT OR REPLACE INTO doctors (id, name, specialty, yrs, slots_json, fee, room, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const d of DOCTORS_SEED) {
    insertDoc.run(d.id, d.name, d.specialty, d.yrs, JSON.stringify(d.slots), d.fee, d.room, d.email);
  }

  // Seed appointments
  const insertAppt = db.prepare(
    "INSERT INTO appointments (id, patient, patient_id, doctor, specialty, date, time, room, status, fee, invoice_id, priority, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const appts = [
    ["AP-1001", "Amit Mishra", "MS-PT-20417", "Dr. Amit Mishra", "Cardiology", t, "10:30 AM", "Room 101", "Waiting", 1000, "MS-2026-1042", 0],
    ["AP-1002", "Priya Nair", "MS-PT-20388", "Dr. Amit Mishra", "Cardiology", t, "11:15 AM", "Room 101", "Upcoming", 1000, null, 0],
    ["AP-1003", "Rahul Verma", "MS-PT-20311", "Dr. Amit Mishra", "Cardiology", t, "09:30 AM", "Room 101", "Completed", 1000, null, 0],
    ["AP-1004", "Sunita Devi", "MS-PT-20290", "Dr. Amit Mishra", "Cardiology", t, "04:00 PM", "Room 101", "Upcoming", 1000, null, 0],
    ["AP-0990", "Amit Mishra", "MS-PT-20417", "Dr. Chinmay M", "General Medicine", "2026-10-14", "09:00 AM", "Room 103", "Completed", 650, null, 0],
    ["AP-0975", "Amit Mishra", "MS-PT-20417", "Dr. Hamid Hussain", "Cardiology", "2026-09-28", "12:00 PM", "Room 102", "Completed", 950, null, 0],
    ["AP-0960", "Amit Mishra", "MS-PT-20417", "Dr. Nikhil G", "Dermatology", "2026-09-21", "11:30 AM", "Room 105", "Completed", 800, null, 0],
  ];
  for (const a of appts) insertAppt.run(...a, nowIso);

  // Seed medical records
  const insertRec = db.prepare(
    "INSERT INTO medical_records (id, title, sub, date, category, status, patient, lab_json, meds_json, notes, remarks, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const recs = [
    ["RC-12", "Comprehensive Blood Panel", "Laboratory", "2026-09-28", "LAB", "Ready", "Amit Mishra", JSON.stringify(BLOOD_PANEL), null, null, null],
    [
      "RC-11",
      "Prescription — Cardiology",
      "Dr. Amit Mishra",
      "2026-09-28",
      "RX",
      "Ready",
      "Amit Mishra",
      null,
      JSON.stringify([
        { drug: "Atorvastatin 20 mg", dosage: "1 tablet", frequency: "Once daily (night)", duration: "90 days" },
        { drug: "Metoprolol 25 mg", dosage: "1 tablet", frequency: "Twice daily", duration: "30 days" },
        { drug: "Aspirin 75 mg", dosage: "1 tablet", frequency: "Once daily after lunch", duration: "30 days" },
      ]),
      "Low-salt diet, 30 min brisk walk daily. Review lipid profile in 3 months.",
      null,
    ],
    ["RC-10", "ECG Report", "Cardiology", "2026-09-21", "LAB", "Ready", "Amit Mishra", JSON.stringify(ECG_REPORT), null, null, null],
    ["RC-09", "Thyroid Profile", "Laboratory", "2026-09-10", "LAB", "Ready", "Amit Mishra", JSON.stringify([{ test: "TSH", value: "2.4 µIU/mL", range: "0.4 – 4.0" }, { test: "Free T4", value: "1.2 ng/dL", range: "0.8 – 1.8" }]), null, null, null],
    ["RC-08", "Prescription — Dermatology", "Dr. Nikhil G", "2026-09-21", "RX", "Ready", "Amit Mishra", null, JSON.stringify([{ drug: "Cetirizine 10 mg", dosage: "1 tablet", frequency: "At bedtime", duration: "10 days" }]), "Avoid harsh soaps.", null],
    ["RC-07", "HbA1c", "Laboratory", "2026-08-30", "LAB", "Ready", "Amit Mishra", JSON.stringify([{ test: "HbA1c", value: "5.9 %", range: "< 5.7", flag: "High" }]), null, null, null],
    ["RC-06", "Chest X-Ray", "Radiology", "2026-08-12", "LAB", "Ready", "Amit Mishra", JSON.stringify([{ test: "Lung fields", value: "Clear", range: "Clear" }, { test: "Cardiac silhouette", value: "Normal", range: "Normal" }]), null, null, null],
    ["RC-05", "Vitamin D & B12", "Laboratory", "2026-07-25", "LAB", "Ready", "Amit Mishra", JSON.stringify([{ test: "Vitamin D", value: "18 ng/mL", range: "30 – 100", flag: "Low" }, { test: "Vitamin B12", value: "410 pg/mL", range: "200 – 900" }]), null, null, null],
    ["RC-04", "Prescription — General Medicine", "Dr. Chinmay M", "2026-07-25", "RX", "Ready", "Amit Mishra", null, JSON.stringify([{ drug: "Cholecalciferol 60,000 IU", dosage: "1 sachet", frequency: "Weekly", duration: "8 weeks" }]), null, null],
    ["RC-03", "Lipid Profile", "Laboratory", "2026-06-18", "LAB", "Ready", "Amit Mishra", JSON.stringify([{ test: "Total Cholesterol", value: "228 mg/dL", range: "< 200", flag: "High" }]), null, null, null],
    ["RC-02", "Urine Routine", "Laboratory", "2026-05-02", "LAB", "Ready", "Amit Mishra", JSON.stringify([{ test: "Protein", value: "Nil", range: "Nil" }, { test: "Glucose", value: "Nil", range: "Nil" }]), null, null, null],
    ["RC-01", "2D Echocardiogram", "Cardiology", "2026-04-15", "LAB", "Ready", "Amit Mishra", JSON.stringify([{ test: "Ejection Fraction", value: "60 %", range: "55 – 70" }]), null, null, null],
    ["RC-13", "Treadmill Stress Test (TMT)", "Cardiology", t, "LAB", "Pending Review", "Amit Mishra", JSON.stringify([{ test: "Max HR achieved", value: "152 bpm", range: "> 85% target" }, { test: "ST changes", value: "None", range: "None" }, { test: "Duration", value: "9 min (Bruce)", range: "—" }]), null, null, null],
    ["RC-14", "Holter Monitoring 24h", "Cardiology", t, "LAB", "Pending Review", "Priya Nair", JSON.stringify([{ test: "Avg HR", value: "78 bpm", range: "60 – 100" }, { test: "PVCs", value: "Occasional", range: "< 1%" }]), null, null, null],
  ];
  for (const r of recs) insertRec.run(...r, nowIso);

  // Seed invoices
  const insertInv = db.prepare(
    "INSERT INTO invoices (id, title, doctor, base, gst, status, method, paid_at, date, patient, refund_reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const invs = [
    ["MS-2026-1042", "Cardiology Consultation", "Dr. Amit Mishra", 1000, 180, "Pending", null, null, t, "Amit Mishra", null],
    ["MS-2026-1039", "Sample Collection Fee", "Laboratory", 70, 0, "Pending", null, null, "2026-09-28", "Amit Mishra", null],
    ["MS-2026-1021", "General Medicine Consultation", "Dr. Chinmay M", 650, 117, "Paid", "UPI", "2026-10-14", "2026-10-14", "Amit Mishra", null],
    ["MS-2026-0998", "Comprehensive Blood Panel", "Laboratory", 1800, 324, "Paid", "Card", "2026-09-28", "2026-09-28", "Amit Mishra", null],
    ["MS-2026-0974", "Dermatology Consultation", "Dr. Nikhil G", 800, 144, "Refunded", "Net Banking", "2026-09-19", "2026-09-19", "Amit Mishra", null],
    ["MS-2026-1040", "ECG", "Cardiology", 500, 90, "Paid", "UPI", t, t, "Priya Nair", null],
    ["MS-2026-1041", "Orthopedics Consultation", "Dr. Dhritiman Samanta", 1100, 198, "Refund Requested", "Card", t, t, "Rohan Das", "Doctor unavailable — rescheduled by clinic"],
  ];
  for (const inv of invs) insertInv.run(...inv, nowIso);

  // Seed rooms matching the 6 doctors
  const insertRoom = db.prepare(
    "INSERT INTO rooms (id, name, dept, doctor, status) VALUES (?, ?, ?, ?, ?)",
  );
  const rooms = [
    ["101", "Room 101", "Cardiology", "Dr. Amit Mishra", "Occupied"],
    ["102", "Room 102", "Cardiology", "Dr. Hamid Hussain", "Occupied"],
    ["103", "Room 103", "General Medicine", "Dr. Chinmay M", "Available"],
    ["104", "Room 104", "Orthopedics", "Dr. Dhritiman Samanta", "Occupied"],
    ["105", "Room 105", "Dermatology", "Dr. Nikhil G", "Available"],
    ["106", "Room 106", "Pediatrics", "Dr. Shreyank", "Available"],
  ];
  for (const rm of rooms) insertRoom.run(...rm);

  // Seed audit logs
  const now = Date.now();
  const at = (mins) => new Date(now - mins * 60000).toISOString();
  const insertAudit = db.prepare(
    "INSERT INTO audit_logs (id, ts, user, role, action, detail, security) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  const logs = [
    ["AU-6", at(5), "Amit Mishra", "Patient", "Login", "JWT issued • MFA verified", "MFA ✓"],
    ["AU-5", at(32), "Dr. Amit Mishra", "Doctor", "Viewed Medical Record", "ECG Report — Amit Mishra", "AES-256"],
    ["AU-4", at(64), "Reception — Meera", "Admin", "Room Override", "Room 103 → Available (Dr. Chinmay M)", "RBAC ✓"],
    ["AU-3", at(95), "Priya Nair", "Patient", "Processed Payment", "MS-2026-1040 • ₹590 • UPI", "TLS 1.3"],
    ["AU-2", at(180), "Dr. Amit Mishra", "Doctor", "Issued Prescription", "Rahul Verma", "Signed"],
    ["AU-1", at(260), "Unknown", "—", "Failed Login", "3 invalid OTP attempts — locked 15 min", "Blocked"],
  ];
  for (const l of logs) insertAudit.run(...l);
}

initSchema();
seedDatabase();
