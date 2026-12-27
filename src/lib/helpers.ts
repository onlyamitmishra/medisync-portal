import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Tailwind class merge helper
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Local JWT token storage and API fetch wrapper
const TOKEN_KEY = "medisync-token";

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

// Minimal PDF generator with diagonal watermark
const esc = (s: string) =>
  s
    .replace(/₹/g, "Rs. ")
    .replace(/[^\x20-\x7E]/g, (c) => ({ "—": "-", "–": "-", "•": "*", "µ": "u", "✓": "OK", "≥": ">=" } as Record<string, string>)[c] ?? "")
    .replace(/([()\\])/g, "\\$1");

export function buildPdf(title: string, lines: string[], watermark: string): Blob {
  let y = 730;
  const ops: string[] = [
    `q 0.92 0.94 0.96 rg BT /F2 34 Tf 0.7071 0.7071 -0.7071 0.7071 120 230 Tm (${esc(watermark)}) Tj ET Q`,
    "0.04 0.12 0.23 rg 0 760 612 82 re f",
    "BT 1 1 1 rg /F2 20 Tf 40 800 Td (+ MediSync) Tj ET",
    `BT 1 1 1 rg /F1 10 Tf 40 780 Td (${esc(title)}) Tj ET`,
    "0.04 0.12 0.23 rg",
  ];
  for (const l of lines) {
    const bold = l.startsWith("#");
    ops.push(`BT /${bold ? "F2" : "F1"} ${bold ? 13 : 10.5} Tf 40 ${y} Td (${esc(bold ? l.slice(1) : l)}) Tj ET`);
    y -= bold ? 22 : 16;
    if (y < 60) break;
  }
  ops.push(`BT 0.4 0.45 0.5 rg /F1 8 Tf 40 30 Td (${esc(watermark + " | Patient-owned data | Encrypted at rest (AES-256)")}) Tj ET`);
  const stream = ops.join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offs: number[] = [];
  objs.forEach((o, i) => {
    offs.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([out], { type: "application/pdf" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
