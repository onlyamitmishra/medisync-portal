# MediSync

A full-stack healthcare portal combining appointment booking, diagnostic medical records, and cashless billing across Patient, Doctor, and Admin/Reception views.

## Features

- **Patient Portal** (`/patient`): Dashboard overview, 24/7 appointment booking/rescheduling/cancellation, medical records vault with watermarked PDF downloads, and cashless checkout (UPI, Card, Net Banking) with refund requests.
- **Patient Registration** (`/register`): Multi-step healthcare onboarding with personal details, ABHA ID, emergency contact, medical profile, preferred doctor selection, insurance details, and consent verification.
- **Doctor Portal** (`/doctor`): Daily consultation schedule, longitudinal patient history, digital prescription builder, and lab/imaging report review queue.
- **Admin / Reception Portal** (`/admin`): Clinic room allocation, walk-in registration with emergency priority overrides, billing reconciliation & refund approvals, and searchable audit logs.
- **Backend API** (`server/`): Built with Node.js and built-in SQLite (`node:sqlite`), featuring salted `scrypt` password hashing, HS256 JWT authentication, 6-digit MFA verification, and persistent storage for patients, appointments, records, invoices, rooms, and audit events.

## Doctors

| Doctor | Department |
| --- | --- |
| Dr. Amit Mishra | Cardiology |
| Dr. Hamid Hussain | Cardiology |
| Dr. Chinmay M | General Medicine |
| Dr. Dhritiman Samanta | Orthopedics |
| Dr. Nikhil G | Dermatology |
| Dr. Shreyank | Pediatrics |

## Getting Started

Requires Node.js 22+ (SQLite support via `node:sqlite`).

1. Install dependencies:
   ```sh
   npm install
   ```

2. Start the backend API server (runs on `http://localhost:4000`):
   ```sh
   npm run server
   ```

3. In another terminal, start the frontend dev server (proxies `/api` to port `4000`):
   ```sh
   npm run dev
   ```

4. Build for production:
   ```sh
   npm run build
   ```

## Demo Accounts

- **Patient:** `amit.mishra@gmail.com` / `demo1234`
- **Doctor:** `dr.amit@medisync.in` / `demo1234`
- **Admin / Reception:** `reception@medisync.in` / `demo1234`

Use any 6-digit code shown on the MFA verification step to complete sign-in. You can also register a new patient account at `/register`.

## Running Tests

```sh
npm test
```
