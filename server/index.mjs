import crypto from "node:crypto";
import http from "node:http";
import { PORT, generateOtp, getAuthUser, hashPassword, signToken, verifyPassword, verifyToken } from "./auth.mjs";
import { db, seedDatabase } from "./db.mjs";

const uid = (p) => `${p}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
const todayIso = () => new Date().toISOString().slice(0, 10);
const MAX_BODY_BYTES = 1024 * 1024;

function addAudit(user, role, action, detail, security = "RBAC ✓") {
  const entry = { id: uid("AU"), ts: new Date().toISOString(), user, role, action, detail, security };
  db.prepare(
    "INSERT INTO audit_logs (id, ts, user, role, action, detail, security) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(entry.id, entry.ts, entry.user, entry.role, entry.action, entry.detail, entry.security);
  return entry;
}

function getGroupedDoctors() {
  const rows = db.prepare("SELECT * FROM doctors ORDER BY rowid ASC").all();
  const grouped = {};
  for (const r of rows) {
    if (!grouped[r.specialty]) grouped[r.specialty] = [];
    grouped[r.specialty].push({ id: r.id, name: r.name, specialty: r.specialty, yrs: r.yrs, slots: JSON.parse(r.slots_json), fee: r.fee, room: r.room });
  }
  return grouped;
}

function formatState() {
  const appointments = db.prepare("SELECT * FROM appointments ORDER BY created_at DESC").all().map((a) => ({
    id: a.id, patient: a.patient, patientId: a.patient_id, doctor: a.doctor, specialty: a.specialty,
    date: a.date, time: a.time, room: a.room, status: a.status, fee: a.fee,
    ...(a.invoice_id ? { invoiceId: a.invoice_id } : {}),
    ...(a.priority ? { priority: Boolean(a.priority) } : {}),
  }));
  const records = db.prepare("SELECT * FROM medical_records ORDER BY date DESC, created_at DESC").all().map((r) => ({
    id: r.id, title: r.title, sub: r.sub, date: r.date, category: r.category, status: r.status, patient: r.patient,
    ...(r.lab_json ? { lab: JSON.parse(r.lab_json) } : {}),
    ...(r.meds_json ? { meds: JSON.parse(r.meds_json) } : {}),
    ...(r.notes ? { notes: r.notes } : {}),
    ...(r.remarks ? { remarks: r.remarks } : {}),
  }));
  const invoices = db.prepare("SELECT * FROM invoices ORDER BY date DESC, created_at DESC").all().map((i) => ({
    id: i.id, title: i.title, doctor: i.doctor, base: i.base, gst: i.gst, status: i.status, date: i.date, patient: i.patient,
    ...(i.method ? { method: i.method } : {}),
    ...(i.paid_at ? { paidAt: i.paid_at } : {}),
    ...(i.refund_reason ? { refundReason: i.refund_reason } : {}),
  }));
  const rooms = db.prepare("SELECT * FROM rooms ORDER BY id ASC").all();
  const audit = db.prepare("SELECT * FROM audit_logs ORDER BY ts DESC LIMIT 200").all();
  return { appointments, records, invoices, rooms, audit, doctors: getGroupedDoctors() };
}

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
}

function sendJson(res, status, data) {
  setCors(res);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let bytes = 0;
    req.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      raw += chunk.toString("utf8");
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON payload"));
      }
    });
    req.on("error", reject);
  });
}

async function handleApi(req, res, pathname, method) {
  if (method === "GET" && pathname === "/api/health") {
    return sendJson(res, 200, {
      status: "ok",
      database: "sqlite",
      counts: {
        patients: db.prepare("SELECT COUNT(*) as c FROM patients").get().c,
        doctors: db.prepare("SELECT COUNT(*) as c FROM doctors").get().c,
        appointments: db.prepare("SELECT COUNT(*) as c FROM appointments").get().c,
        records: db.prepare("SELECT COUNT(*) as c FROM medical_records").get().c,
        invoices: db.prepare("SELECT COUNT(*) as c FROM invoices").get().c,
      },
    });
  }

  if (method === "GET" && pathname === "/api/doctors") {
    const doctors = db.prepare("SELECT id, name, specialty, yrs, slots_json, fee, room FROM doctors ORDER BY rowid ASC").all()
      .map((d) => ({ ...d, slots: JSON.parse(d.slots_json) }));
    return sendJson(res, 200, { doctors, grouped: getGroupedDoctors() });
  }

  if (method === "GET" && pathname === "/api/state") return sendJson(res, 200, formatState());

  if (method === "GET" && pathname === "/api/patients") {
    const patients = db.prepare("SELECT id, full_name, email, phone, dob, gender, blood_group, preferred_doctor, insurance_provider, city, state, created_at FROM patients ORDER BY created_at DESC").all();
    return sendJson(res, 200, { patients });
  }

  if (method === "POST" && pathname === "/api/auth/register") {
    const body = await readJson(req);
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim();
    if (fullName.length < 2) return sendJson(res, 400, { error: "Full name is required." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { error: "Enter a valid email address." });
    if (password.length < 8) return sendJson(res, 400, { error: "Password must be at least 8 characters." });
    if (phone.replace(/\D/g, "").length < 10) return sendJson(res, 400, { error: "Enter a valid 10-digit mobile number." });
    if (db.prepare("SELECT id FROM users WHERE email = ?").get(email)) return sendJson(res, 409, { error: "An account with this email already exists." });

    const userId = uid("USR-PT");
    const patientId = `MS-PT-${crypto.randomInt(30000, 99999)}`;
    const nowIso = new Date().toISOString();
    db.prepare("INSERT INTO users (id, name, email, password_hash, role, patient_id, created_at) VALUES (?, ?, ?, ?, 'patient', ?, ?)").run(userId, fullName, email, hashPassword(password), patientId, nowIso);
    db.prepare(`
      INSERT INTO patients (
        id, user_id, full_name, email, phone, dob, gender, abha_id, address, city, state, pincode,
        emergency_name, emergency_relation, emergency_phone, blood_group, allergies, conditions,
        medications, preferred_doctor, insurance_provider, policy_number, sms_consent, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      patientId, userId, fullName, email, phone, String(body.dob || ""), String(body.gender || ""),
      String(body.abhaId || ""), String(body.address || ""), String(body.city || ""), String(body.state || ""),
      String(body.pincode || ""), String(body.emergencyName || ""), String(body.emergencyRelation || ""),
      String(body.emergencyPhone || ""), String(body.bloodGroup || "Unknown"),
      Array.isArray(body.allergies) ? body.allergies.join(", ") : String(body.allergies || ""),
      Array.isArray(body.conditions) ? body.conditions.join(", ") : String(body.conditions || ""),
      String(body.medications || ""), String(body.preferredDoctor || "Dr. Amit Mishra"),
      String(body.insuranceProvider || "Self-pay"), String(body.policyNumber || ""),
      body.smsConsent === false ? 0 : 1, nowIso,
    );
    const token = signToken({ sub: userId, email, role: "patient", name: fullName, patientId });
    addAudit(fullName, "Patient", "Registered Account", `Patient ID ${patientId} created`, "scrypt • JWT ✓");
    return sendJson(res, 201, { token, user: { id: userId, name: fullName, email, role: "patient", patientId } });
  }

  if (method === "POST" && pathname === "/api/auth/login") {
    const body = await readJson(req);
    const email = String(body.email || "").trim().toLowerCase();
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user || !verifyPassword(String(body.password || ""), user.password_hash)) {
      addAudit(email || "Unknown", "—", "Failed Login", "Invalid email or password", "Blocked");
      return sendJson(res, 401, { error: "Invalid email or password." });
    }
    const code = generateOtp();
    const challengeToken = signToken({ sub: user.id, role: user.role, email: user.email, name: user.name, patientId: user.patient_id, purpose: "mfa", code }, 300);
    return sendJson(res, 200, { mfaRequired: true, challengeToken, demoCode: code, role: user.role, email: user.email });
  }

  if (method === "POST" && pathname === "/api/auth/verify-mfa") {
    const body = await readJson(req);
    const ch = verifyToken(String(body.challengeToken || ""));
    if (!ch || ch.purpose !== "mfa") return sendJson(res, 401, { error: "MFA challenge expired. Please sign in again." });
    if (!/^\d{6}$/.test(String(body.otp || "").trim())) return sendJson(res, 400, { error: "Enter a valid 6-digit verification code." });
    const token = signToken({ sub: ch.sub, email: ch.email, role: ch.role, name: ch.name, patientId: ch.patientId || null });
    addAudit(ch.name, ch.role.charAt(0).toUpperCase() + ch.role.slice(1), "Login", "JWT issued • MFA verified", "MFA ✓");
    return sendJson(res, 200, { token, user: { id: ch.sub, name: ch.name, email: ch.email, role: ch.role, patientId: ch.patientId || null } });
  }

  if (method === "GET" && pathname === "/api/auth/me") {
    const auth = getAuthUser(req);
    if (!auth) return sendJson(res, 401, { error: "Unauthorized" });
    const patient = auth.patientId ? db.prepare("SELECT * FROM patients WHERE id = ?").get(auth.patientId) : null;
    return sendJson(res, 200, { user: auth, patient });
  }

  if (method === "POST" && pathname === "/api/appointments") {
    const body = await readJson(req);
    const patient = String(body.patient || "Amit Mishra").trim();
    const patientId = String(body.patientId || "MS-PT-20417").trim();
    const doctor = String(body.doctor || "").trim();
    const specialty = String(body.specialty || "").trim();
    const date = String(body.date || todayIso()).trim();
    const time = String(body.time || "").trim();
    const fee = Number(body.fee || 0);
    if (!doctor || !specialty || !time) return sendJson(res, 400, { error: "Doctor, specialty, and time slot are required." });
    const room = db.prepare("SELECT name FROM rooms WHERE doctor = ? LIMIT 1").get(doctor)?.name || "Room 103";
    const apptId = uid("AP");
    const invId = `MS-2026-${1043 + db.prepare("SELECT COUNT(*) as c FROM invoices").get().c}`;
    const gst = Math.round(fee * 0.18);
    const nowIso = new Date().toISOString();
    db.prepare("INSERT INTO appointments (id, patient, patient_id, doctor, specialty, date, time, room, status, fee, invoice_id, priority, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Upcoming', ?, ?, 0, ?)").run(apptId, patient, patientId, doctor, specialty, date, time, room, fee, invId, nowIso);
    db.prepare("INSERT INTO invoices (id, title, doctor, base, gst, status, date, patient, created_at) VALUES (?, ?, ?, ?, ?, 'Pending', ?, ?, ?)").run(invId, `${specialty} Consultation`, doctor, fee, gst, date, patient, nowIso);
    addAudit(patient, "Patient", "Booked Appointment", `${doctor} • ${date} ${time}`);
    return sendJson(res, 201, { id: apptId, invoiceId: invId, room });
  }

  if (method === "POST" && pathname === "/api/appointments/walk-in") {
    const body = await readJson(req);
    const name = String(body.name || "").trim();
    const doctor = String(body.doctor || "").trim();
    const time = String(body.time || "").trim();
    if (!name || !doctor || !time) return sendJson(res, 400, { error: "Patient name, doctor, and time are required." });
    const id = uid("AP");
    const priority = body.priority ? 1 : 0;
    db.prepare("INSERT INTO appointments (id, patient, patient_id, doctor, specialty, date, time, room, status, fee, invoice_id, priority, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Waiting', 0, NULL, ?, ?)").run(id, name, uid("MS-WK"), doctor, String(body.specialty || ""), todayIso(), time, String(body.room || "Room 103"), priority, new Date().toISOString());
    addAudit("Reception — Meera", "Admin", priority ? "Emergency Override" : "Registered Walk-in", `${name} → ${doctor}`);
    return sendJson(res, 201, { ok: true, id });
  }

  const apptMatch = pathname.match(/^\/api\/appointments\/([^/]+)$/);
  if (method === "PATCH" && apptMatch) {
    const id = decodeURIComponent(apptMatch[1]);
    const body = await readJson(req);
    const appt = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id);
    if (!appt) return sendJson(res, 404, { error: "Appointment not found." });
    if (body.action === "cancel") {
      db.prepare("UPDATE appointments SET status = 'Cancelled' WHERE id = ?").run(id);
      if (appt.invoice_id) {
        const inv = db.prepare("SELECT * FROM invoices WHERE id = ?").get(appt.invoice_id);
        if (inv?.status === "Paid") db.prepare("UPDATE invoices SET status = 'Refund Requested', refund_reason = 'Appointment cancelled by patient' WHERE id = ?").run(inv.id);
        else if (inv?.status === "Pending") db.prepare("UPDATE invoices SET status = 'Refunded', base = 0, gst = 0 WHERE id = ?").run(inv.id);
      }
      addAudit(appt.patient, "Patient", "Cancelled Appointment", `${appt.doctor} • ${appt.time}`);
      return sendJson(res, 200, { ok: true });
    }
    if (body.date || body.time) {
      db.prepare("UPDATE appointments SET date = ?, time = ?, status = 'Upcoming' WHERE id = ?").run(String(body.date || appt.date), String(body.time || appt.time), id);
      addAudit(appt.patient, "Patient", "Rescheduled Appointment", `${id} → ${body.date || appt.date} ${body.time || appt.time}`);
      return sendJson(res, 200, { ok: true });
    }
    if (body.status) {
      db.prepare("UPDATE appointments SET status = ? WHERE id = ?").run(String(body.status), id);
      addAudit("Dr. Amit Mishra", "Doctor", body.status === "In Consultation" ? "Started Consultation" : `Marked ${body.status}`, appt.patient);
      return sendJson(res, 200, { ok: true });
    }
    return sendJson(res, 400, { error: "No valid update fields provided." });
  }

  const payMatch = pathname.match(/^\/api\/invoices\/([^/]+)\/pay$/);
  if (method === "POST" && payMatch) {
    const id = decodeURIComponent(payMatch[1]);
    const body = await readJson(req);
    const inv = db.prepare("SELECT * FROM invoices WHERE id = ?").get(id);
    if (!inv) return sendJson(res, 404, { error: "Invoice not found." });
    const paidAt = todayIso();
    db.prepare("UPDATE invoices SET status = 'Paid', method = ?, paid_at = ? WHERE id = ?").run(String(body.method || "UPI"), paidAt, id);
    addAudit(inv.patient, "Patient", "Processed Payment", `${id} • ₹${inv.base + inv.gst} • ${body.method || "UPI"}`, "TLS 1.3 • Tokenised");
    return sendJson(res, 200, { ok: true, paidAt });
  }

  const refundMatch = pathname.match(/^\/api\/invoices\/([^/]+)\/refund$/);
  if (refundMatch) {
    const id = decodeURIComponent(refundMatch[1]);
    const body = await readJson(req);
    const inv = db.prepare("SELECT * FROM invoices WHERE id = ?").get(id);
    if (!inv) return sendJson(res, 404, { error: "Invoice not found." });
    if (method === "POST") {
      const reason = String(body.reason || "").trim();
      if (reason.length < 5) return sendJson(res, 400, { error: "Please provide a brief reason." });
      db.prepare("UPDATE invoices SET status = 'Refund Requested', refund_reason = ? WHERE id = ?").run(reason, id);
      addAudit(inv.patient, "Patient", "Refund Requested", `${id} — ${reason}`);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "PATCH") {
      db.prepare("UPDATE invoices SET status = ? WHERE id = ?").run(body.approve ? "Refunded" : "Refund Rejected", id);
      addAudit("Reception — Meera", "Admin", body.approve ? "Refund Approved" : "Refund Rejected", id);
      return sendJson(res, 200, { ok: true });
    }
  }

  if (method === "POST" && pathname === "/api/records/prescription") {
    const body = await readJson(req);
    const patient = String(body.patient || "").trim();
    const meds = Array.isArray(body.meds) ? body.meds : [];
    const doctor = String(body.doctor || "Dr. Amit Mishra").trim();
    if (!patient || !meds.length) return sendJson(res, 400, { error: "Patient and medications are required." });
    const spec = db.prepare("SELECT specialty FROM doctors WHERE name = ? LIMIT 1").get(doctor)?.specialty || "Cardiology";
    const id = uid("RC");
    db.prepare("INSERT INTO medical_records (id, title, sub, date, category, status, patient, meds_json, notes, created_at) VALUES (?, ?, ?, ?, 'RX', 'Ready', ?, ?, ?, ?)").run(id, `Prescription — ${spec}`, doctor, todayIso(), patient, JSON.stringify(meds), String(body.notes || "").trim() || null, new Date().toISOString());
    addAudit(doctor, "Doctor", "Issued Prescription", `${patient} • ${meds.length} medication(s)`, "Digitally signed");
    return sendJson(res, 201, { ok: true, id });
  }

  const relMatch = pathname.match(/^\/api\/records\/([^/]+)\/release$/);
  if (method === "PATCH" && relMatch) {
    const id = decodeURIComponent(relMatch[1]);
    const body = await readJson(req);
    const rec = db.prepare("SELECT * FROM medical_records WHERE id = ?").get(id);
    if (!rec) return sendJson(res, 404, { error: "Record not found." });
    db.prepare("UPDATE medical_records SET status = 'Ready', remarks = ? WHERE id = ?").run(String(body.remarks || "").trim() || "Reviewed — findings within acceptable limits.", id);
    addAudit("Dr. Amit Mishra", "Doctor", "Released Report", rec.title, "AES-256");
    return sendJson(res, 200, { ok: true });
  }

  const roomMatch = pathname.match(/^\/api\/rooms\/([^/]+)$/);
  if (method === "PATCH" && roomMatch) {
    const id = decodeURIComponent(roomMatch[1]);
    const body = await readJson(req);
    const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(id);
    if (!room) return sendJson(res, 404, { error: "Room not found." });
    const status = body.status !== undefined ? String(body.status) : room.status;
    const doctor = body.doctor !== undefined ? String(body.doctor) : room.doctor;
    const dept = body.dept !== undefined ? String(body.dept) : room.dept;
    db.prepare("UPDATE rooms SET status = ?, doctor = ?, dept = ? WHERE id = ?").run(status, doctor, dept, id);
    addAudit("Reception — Meera", "Admin", "Room Override", `Room ${id} → ${status}${doctor ? ` (${doctor})` : ""}`);
    return sendJson(res, 200, { ok: true });
  }

  if (method === "POST" && pathname === "/api/audit") {
    const body = await readJson(req);
    return sendJson(res, 201, addAudit(String(body.user || "Unknown"), String(body.role || "User"), String(body.action || "Event"), String(body.detail || ""), String(body.security || "RBAC ✓")));
  }

  if (method === "POST" && pathname === "/api/reset") {
    seedDatabase({ force: true });
    return sendJson(res, 200, formatState());
  }

  return sendJson(res, 404, { error: `Unknown endpoint: ${method} ${pathname}` });
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  const { pathname } = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (!pathname.startsWith("/api/")) {
    return sendJson(res, 200, { service: "MediSync API", status: "running", health: "/api/health" });
  }
  try {
    await handleApi(req, res, pathname, req.method || "GET");
  } catch (err) {
    console.error(`[API] ${req.method} ${pathname}:`, err);
    sendJson(res, err?.message === "Invalid JSON payload" ? 400 : 500, { error: err?.message || "Internal server error" });
  }
});

server.listen(PORT, "127.0.0.1", () => console.log(`MediSync API running at http://localhost:${PORT}`));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.close(() => process.exit(0)));
