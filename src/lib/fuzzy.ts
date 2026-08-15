/**
 * Smart Fuzzy Column Matcher, Phone Cleaner, Date Parser, and Status Normalizer
 */

export const CRM_COLUMNS = [
  { key: "name", label: "Candidate Name", required: true },
  { key: "phone", label: "Phone Number", required: true },
  { key: "alternatePhone", label: "Alternate Phone", required: false },
  { key: "email", label: "Email Address", required: false },
  { key: "company", label: "Company", required: false },
  { key: "designation", label: "Designation / Role", required: false },
  { key: "recruiterName", label: "Recruiter", required: false },
  { key: "ctc", label: "CTC (Annual ₹)", required: false },
  { key: "selectionDate", label: "Selection Date", required: false },
  { key: "joiningDate", label: "Joining Date", required: false },
  { key: "expectedJoiningDate", label: "Expected Joining", required: false },
  { key: "status", label: "Candidate Status", required: false },
  { key: "paymentAmount", label: "Placement Fee (₹)", required: false },
  { key: "notes", label: "Notes", required: false },
];

export const SYNONYMS: Record<string, string[]> = {
  name: [
    "name",
    "full name",
    "candidate name",
    "applicant",
    "candidate",
    "person",
    "emp name",
    "employee name",
    "applicant name",
  ],
  phone: [
    "phone",
    "number",
    "mobile",
    "contact",
    "ph",
    "mob",
    "cell",
    "whatsapp",
    "contact no",
    "phone no",
    "mobile no",
    "contact number",
    "mobile number",
    "ph no",
    "tel",
  ],
  alternatePhone: [
    "alt phone",
    "alternate phone",
    "alt contact",
    "secondary phone",
    "other number",
    "alt mobile",
  ],
  email: ["email", "e-mail", "mail", "email id", "mail id", "email address"],
  company: [
    "company",
    "organisation",
    "organization",
    "client",
    "employer",
    "firm",
    "company name",
    "client name",
  ],
  designation: [
    "designation",
    "process",
    "role",
    "position",
    "job title",
    "post",
    "profile",
    "job role",
    "stream",
  ],
  recruiterName: [
    "recruiter",
    "rec",
    "sourced by",
    "consultant",
    "hr",
    "hired by",
    "recruiter name",
    "spoc",
    "agent",
  ],
  ctc: [
    "ctc",
    "salary",
    "package",
    "lpa",
    "annual salary",
    "offered ctc",
    "gross salary",
    "fixed ctc",
  ],
  selectionDate: [
    "selection",
    "selected on",
    "select date",
    "date of selection",
    "dos",
    "selection date",
    "interview date",
    "selected date",
  ],
  joiningDate: [
    "joining",
    "doj",
    "date of joining",
    "join date",
    "joining date",
    "actual joining",
    "actual doj",
    "joining month",
    "start date",
  ],
  expectedJoiningDate: [
    "expected joining",
    "expected doj",
    "tentative joining",
    "target joining",
    "expected date",
  ],
  status: ["status", "stage", "current status", "pipeline", "candidate status"],
  paymentAmount: [
    "payout",
    "payment",
    "amount",
    "fee",
    "placement fee",
    "billing amount",
    "invoice amount",
    "commission",
    "commercial",
  ],
  notes: ["notes", "remarks", "comments", "feedback", "notes / remarks", "sheet"],
};

export const STATUS_MAP: Record<string, string> = {
  active: "Selected",
  selected: "Selected",
  shortlisted: "Selected",
  offered: "Selected",
  "in process": "Selected",
  "interview scheduled": "Interview Scheduled",
  interview: "Interview Scheduled",
  joined: "Joined",
  onboarded: "Joined",
  working: "Joined",
  confirmed: "Joined",
  "completed 30 days": "Completed 30 Days",
  "completed 60 days": "Completed 60 Days",
  "completed 90 days": "Completed 90 Days",
  "30 days": "Completed 30 Days",
  "60 days": "Completed 60 Days",
  "90 days": "Completed 90 Days",
  drop: "Drop",
  dropout: "Drop",
  "no show": "Drop",
  rejected: "Drop",
  declined: "Drop",
  absconded: "Drop",
  paid: "Payment Received",
  "payment received": "Payment Received",
  "payment pending": "Payment Pending",
};

function normalizeStr(s: string): string {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .trim();
}

function getBigrams(str: string): string[] {
  const s = str.replace(/\s+/g, "");
  const bigrams: string[] = [];
  for (let i = 0; i < s.length - 1; i++) {
    bigrams.push(s.slice(i, i + 2));
  }
  return bigrams;
}

function stringSimilarity(s1: string, s2: string): number {
  const n1 = normalizeStr(s1);
  const n2 = normalizeStr(s2);
  if (n1 === n2) return 1.0;
  if (!n1 || !n2) return 0.0;
  if (n1.includes(n2) || n2.includes(n1)) return 0.88;

  const pairs1 = getBigrams(n1);
  const pairs2 = getBigrams(n2);
  const union = pairs1.length + pairs2.length;
  if (union === 0) return 0.0;

  let hits = 0;
  for (const p of pairs1) {
    if (pairs2.includes(p)) hits++;
  }
  return (2.0 * hits) / union;
}

export function autoGuessColumnMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  const usedCrmKeys = new Set<string>();

  for (const rawHeader of headers) {
    const header = String(rawHeader || "").trim();
    if (!header || header.startsWith("__EMPTY")) continue;

    let bestKey = "";
    let bestScore = 0;

    for (const [crmKey, synonyms] of Object.entries(SYNONYMS)) {
      if (usedCrmKeys.has(crmKey)) continue;

      for (const syn of synonyms) {
        const score = stringSimilarity(header, syn);
        if (score > bestScore) {
          bestScore = score;
          bestKey = crmKey;
        }
      }
    }

    if (bestScore >= 0.58 && bestKey) {
      mapping[header] = bestKey;
      usedCrmKeys.add(bestKey);
    } else {
      mapping[header] = "";
    }
  }

  return mapping;
}

export function normalizeCandidateStatus(raw: string): string {
  if (!raw) return "Selected";
  const clean = normalizeStr(raw);
  return STATUS_MAP[clean] || "Selected";
}

export function cleanPhone(val: any): string {
  if (val === null || val === undefined) return "";
  let s = String(val).replace(/[\s\-\(\)\+\.]/g, "").trim();
  if (s.endsWith(".0")) s = s.slice(0, -2);
  if (s.startsWith("91") && s.length === 12) s = s.slice(2);
  return s;
}

export function parseFlexibleDate(val: any): Date | null {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) return val;

  // If Excel numeric serial date (e.g. 45321)
  if (typeof val === "number" && val > 20000 && val < 60000) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    return new Date(excelEpoch.getTime() + val * 86400000);
  }

  let s = String(val).trim();
  // Strip ordinal suffixes like 12th, 22nd, 1st, 3rd
  s = s.replace(/(\d+)(st|nd|rd|th)/gi, "$1");

  // Try direct Date parse
  let d = new Date(s);
  if (!isNaN(d.getTime())) return d;

  // Try splitting by delimiter
  const parts = s.split(/[\/\-\.\s]+/);
  if (parts.length === 3) {
    const [p1, p2, p3] = parts;
    const d1 = new Date(`${p3}-${p2}-${p1}`);
    if (!isNaN(d1.getTime())) return d1;
  }

  return null;
}
