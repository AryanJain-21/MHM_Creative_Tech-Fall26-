// Client for express-api (Google Sheets "UI Responses" tab).
//
// The dashboard and the sheet name things differently, so this file converts
// between the two:
//   dashboard referral (see dashboard/referrals.js)  <->  sheet form (express-api/sheets/dao.js)
//
// Plain JavaScript on purpose: react-scripts 5 only supports TypeScript 4.9,
// and zod 4's types need TypeScript 5.5+.
import axios from "axios";
import * as z from "zod";

const API_URL = process.env.REACT_APP_SHEET_API_URL;

// Without an API URL the dashboard falls back to sample data.
export const isApiConfigured = Boolean(API_URL);

const http = axios.create({ baseURL: API_URL, timeout: 20000 });

// ---- Values as stored in the sheet (match express-api/sheets/types.js) ----

const SHEET_REFERRAL_TYPES = {
  "Health care": "Health Care",
  "Social service": "Social Service",
  Other: "Other",
};

const SHEET_HEALTH_PROVIDERS = {
  "Primary care": "Primary Care",
  "Urgent care": "Urgent Care",
  "Emergency room": "Emergency room",
  Ambulance: "Ambulance",
  Specialist: "Specialist",
  Other: "Other",
};

const SHEET_SOCIAL_PROVIDERS = ["Education", "Employment", "Food", "Housing", "Violence", "Other"];
const SHEET_CONTACT_METHODS = ["Phone", "Email", "Other"];
const SHEET_STATUSES = ["New", "Contacted", "Scheduled", "Completed"];
const YES_NO = ["Yes", "No"];

function invert(map) {
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));
}
const DASHBOARD_REFERRAL_TYPES = invert(SHEET_REFERRAL_TYPES);
const DASHBOARD_HEALTH_PROVIDERS = invert(SHEET_HEALTH_PROVIDERS);

// ---- Validation of what gets written to the sheet ----

const optional = (schema) => schema.or(z.literal(""));
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a full date (YYYY-MM-DD).");

const SheetForm = z
  .object({
    formId: z.string().optional(),
    clientId: z.string().trim().min(1, "Client ID is required."),
    referralDate: optional(isoDate),
    patientName: z.string().trim().min(1, "Client/patient name is required."),
    preferredLanguage: z.string(),
    referralType: z.enum(Object.values(SHEET_REFERRAL_TYPES)),
    healthcareProviderType: optional(z.enum(Object.values(SHEET_HEALTH_PROVIDERS))),
    socialServiceProviderType: optional(z.enum(SHEET_SOCIAL_PROVIDERS)),
    referralOtherDescription: z.string(),
    organizationName: z.string(),
    referralReason: z.string().trim().min(1, "Reason for referral is required."),
    referralOutcomeConsent: optional(z.enum(YES_NO)),
    contactMethod: optional(z.enum(SHEET_CONTACT_METHODS)),
    phoneNumber: z.string(),
    phoneNumberPreferredContactMethod: z.string(),
    followupEmail: optional(z.email("Enter a valid client email address.")),
    otherContactInfo: z.string(),
    appointmentMade: optional(z.enum(YES_NO)),
    appointmentDate: optional(isoDate),
    referralStatus: z.enum(SHEET_STATUSES),
    followupNotes: z.string(),
  })
  .superRefine((form, ctx) => {
    if (form.contactMethod === "Phone" && !form.phoneNumber.trim()) {
      ctx.addIssue({ code: "custom", message: "Add a phone number, or pick a different contact method." });
    }
    if (form.contactMethod === "Email" && !form.followupEmail) {
      ctx.addIssue({ code: "custom", message: "Add an email address, or pick a different contact method." });
    }
  });

// ---- Converting between the two shapes ----

export function toSheetForm(r) {
  return {
    ...(r.id !== null && r.id !== undefined ? { formId: String(r.id) } : {}),
    clientId: r.clientId,
    referralDate: r.date,
    patientName: r.patient,
    preferredLanguage: r.language,
    referralType: SHEET_REFERRAL_TYPES[r.type] ?? r.type,
    healthcareProviderType: SHEET_HEALTH_PROVIDERS[r.healthProvider] ?? r.healthProvider,
    socialServiceProviderType: r.socialProvider,
    referralOtherDescription: r.otherType,
    organizationName: r.organization,
    referralReason: r.reason,
    referralOutcomeConsent: r.okToContact,
    contactMethod: r.contactMethod,
    phoneNumber: r.phone,
    phoneNumberPreferredContactMethod: (r.phonePreference || []).join(", "),
    followupEmail: r.email.trim(),
    otherContactInfo: r.otherContact,
    appointmentMade: r.appointmentMade,
    appointmentDate: r.appointmentDate,
    referralStatus: r.status,
    followupNotes: r.notes,
  };
}

export function fromSheetForm(f) {
  const text = (value) => (value === undefined || value === null ? "" : String(value));
  return {
    id: f.formId,
    clientId: text(f.clientId),
    date: text(f.referralDate),
    patient: text(f.patientName),
    language: text(f.preferredLanguage),
    type: DASHBOARD_REFERRAL_TYPES[f.referralType] ?? (text(f.referralType) || "Other"),
    healthProvider: DASHBOARD_HEALTH_PROVIDERS[f.healthcareProviderType] ?? text(f.healthcareProviderType),
    socialProvider: text(f.socialServiceProviderType),
    otherType: text(f.referralOtherDescription),
    organization: text(f.organizationName),
    reason: text(f.referralReason),
    okToContact: text(f.referralOutcomeConsent),
    contactMethod: text(f.contactMethod),
    phone: text(f.phoneNumber),
    phonePreference: text(f.phoneNumberPreferredContactMethod)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    email: text(f.followupEmail),
    otherContact: text(f.otherContactInfo),
    appointmentMade: text(f.appointmentMade),
    appointmentDate: text(f.appointmentDate),
    status: SHEET_STATUSES.includes(f.referralStatus) ? f.referralStatus : "New",
    notes: text(f.followupNotes),
    createdDate: text(f.createdDate),
    updatedDate: text(f.updatedDate),
  };
}

function validate(form) {
  const result = SheetForm.safeParse(form);
  if (!result.success) {
    throw new Error(result.error.issues.map((issue) => issue.message).join(" "));
  }
  return result.data;
}

// Turns axios errors into one readable sentence for the UI.
async function request(promise) {
  try {
    const { data } = await promise;
    return data;
  } catch (err) {
    if (err.response) {
      const message = err.response.data?.message || err.message;
      throw new Error(`The referral server returned an error: ${message}`);
    }
    throw new Error(`Can't reach the referral server at ${API_URL}. Is express-api running?`);
  }
}

// ---- API calls ----

export async function listReferrals() {
  const forms = await request(http.get("/api/sheet"));
  return forms.map(fromSheetForm);
}

export async function getReferral(id) {
  return fromSheetForm(await request(http.get(`/api/sheet/${encodeURIComponent(id)}`)));
}

export async function createReferral(referral) {
  const { formId, ...form } = validate(toSheetForm(referral));
  return fromSheetForm(await request(http.post("/api/sheet", form)));
}

export async function updateReferral(referral) {
  const form = validate(toSheetForm(referral));
  return fromSheetForm(await request(http.put("/api/sheet", form)));
}

export async function deleteReferral(id) {
  return request(http.delete(`/api/sheet/${encodeURIComponent(id)}`));
}
