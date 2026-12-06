// Client for express-api's /api/forms routes (Supabase "FORM_RESPONSES" table).
//
// The dashboard and the database name things differently, so this file converts
// between the two:
//   dashboard referral (see dashboard/referrals.js)  <->  database row (see forms/types.js)
//
// Every request carries the signed-in user's Supabase access token; express-api
// runs the query as that user, so the table's row-level security applies.
import axios from "axios";
import { isSupabaseConfigured, supabase } from "../supabaseClient";
import { PHONE_PREFERENCES, STATUSES } from "../dashboard/referrals";
import { FormResponseUpdate, NewFormResponse } from "./types";

const API_URL = process.env.REACT_APP_EXPRESS_API_URL;

// Without the API and Supabase settings, the dashboard falls back to sample data.
export const isApiConfigured = Boolean(API_URL) && isSupabaseConfigured;

const http = axios.create({ baseURL: API_URL, timeout: 20000 });

// ---- Dashboard labels -> database values ----

const DB_REFERRAL_TYPES = {
  "Health care": "Health Care",
  "Social service": "Social Service",
  Other: "Other",
};

const DB_HEALTH_PROVIDERS = {
  "Primary care": "Primary Care",
  "Urgent care": "Urgent Care",
  "Emergency room": "Emergency room",
  Ambulance: "Ambulance",
  Specialist: "Specialist",
  Other: "Other",
};

function invert(map) {
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));
}
const DASHBOARD_REFERRAL_TYPES = invert(DB_REFERRAL_TYPES);
const DASHBOARD_HEALTH_PROVIDERS = invert(DB_HEALTH_PROVIDERS);

// "" (a skipped question) is stored as null.
function orNull(value) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed === "" ? null : trimmed;
}

const toBool = (yesNo) => (yesNo === "Yes" ? true : yesNo === "No" ? false : null);
const toYesNo = (bool) => (bool === true ? "Yes" : bool === false ? "No" : "");

// Postgres sends "2026-11-30" for date columns and a full timestamp for
// timestamp columns; the dashboard works with the YYYY-MM-DD part.
const toISODate = (value) => (value ? String(value).slice(0, 10) : "");

// ---- Converting between the two shapes ----

export function toDbForm(r) {
  const phonePreference = PHONE_PREFERENCES.filter((p) => (r.phonePreference || []).includes(p));
  return {
    ...(r.id !== null && r.id !== undefined ? { formId: Number(r.id) } : {}),
    clientId: r.clientId,
    referralDate: orNull(r.date),
    patientName: r.patient,
    preferredLanguage: orNull(r.language),
    referralType: DB_REFERRAL_TYPES[r.type] ?? r.type,
    healthcareProviderType: orNull(DB_HEALTH_PROVIDERS[r.healthProvider] ?? r.healthProvider),
    socialServiceProviderType: orNull(r.socialProvider),
    referralOtherDescription: orNull(r.otherType),
    organizationName: orNull(r.organization),
    referralReason: r.reason,
    referralOutcomeConsent: toBool(r.okToContact),
    contactMethod: orNull(r.contactMethod),
    phoneNumber: orNull(r.phone),
    phoneNumberPreferredContactMethod: orNull(phonePreference.join(", ")),
    followupEmail: orNull(r.email),
    otherContactInfo: orNull(r.otherContact),
    appointmentMade: toBool(r.appointmentMade),
    appointmentDate: orNull(r.appointmentDate),
    referralStatus: r.status,
    followupNotes: orNull(r.notes),
  };
}

export function fromDbForm(f) {
  const text = (value) => (value === undefined || value === null ? "" : String(value));
  // Rows saved before the dashboard existed use "None" for a skipped provider.
  const provider = (value) => (value === "None" ? "" : text(value));
  return {
    id: f.formId,
    clientId: text(f.clientId),
    date: toISODate(f.referralDate),
    patient: text(f.patientName),
    language: text(f.preferredLanguage),
    type: DASHBOARD_REFERRAL_TYPES[f.referralType] ?? (text(f.referralType) || "Other"),
    healthProvider:
      DASHBOARD_HEALTH_PROVIDERS[f.healthcareProviderType] ?? provider(f.healthcareProviderType),
    socialProvider: provider(f.socialServiceProviderType),
    otherType: text(f.referralOtherDescription),
    organization: text(f.organizationName),
    reason: text(f.referralReason),
    okToContact: toYesNo(f.referralOutcomeConsent),
    contactMethod: text(f.contactMethod),
    phone: text(f.phoneNumber),
    phonePreference: text(f.phoneNumberPreferredContactMethod)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    email: text(f.followupEmail),
    otherContact: text(f.otherContactInfo),
    appointmentMade: toYesNo(f.appointmentMade),
    appointmentDate: toISODate(f.appointmentDate),
    status: STATUSES.includes(f.referralStatus) ? f.referralStatus : "New",
    notes: text(f.followupNotes),
    createdDate: text(f.createdDate),
    updatedDate: text(f.updatedDate),
  };
}

function validate(schema, form) {
  const result = schema.safeParse(form);
  if (!result.success) {
    throw new Error(result.error.issues.map((issue) => issue.message).join(" "));
  }
  return result.data;
}

// ---- HTTP ----

// The signed-in user's access token. getSession() refreshes it when needed.
async function authHeaders() {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  if (!session) throw new Error("You're signed out. Sign in again to continue.");
  return { headers: { Authorization: `Bearer ${session.access_token}` } };
}

// Turns axios errors into one readable sentence for the UI.
async function request(method, path, body) {
  const config = await authHeaders();
  try {
    const { data } = await http.request({ method, url: path, data: body, ...config });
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
  const rows = await request("get", "/api/forms");
  return rows.map(fromDbForm);
}

export async function getReferral(id) {
  return fromDbForm(await request("get", `/api/forms/${encodeURIComponent(id)}`));
}

export async function createReferral(referral) {
  const { formId, ...form } = toDbForm(referral);
  return fromDbForm(await request("post", "/api/forms", validate(NewFormResponse, form)));
}

export async function updateReferral(referral) {
  const form = validate(FormResponseUpdate, toDbForm(referral));
  return fromDbForm(await request("put", "/api/forms", form));
}

export async function deleteReferral(id) {
  return request("delete", `/api/forms/${encodeURIComponent(id)}`);
}
