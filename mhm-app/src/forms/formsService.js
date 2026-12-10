// Reads and saves referrals in the Supabase "FORM_RESPONSES" table.
//
// The dashboard and the database name things differently, so this file converts
// between the two:
//   dashboard referral (see dashboard/referrals.js)  <->  database row (see forms/types.js)
//
// Queries run as the signed-in user (Supabase sends their access token), so the
// table's row-level security decides what they can see and change: signed-in
// staff only.
import { isSupabaseConfigured, supabase } from "../supabaseClient";
import { PHONE_PREFERENCES, STATUSES } from "../dashboard/referrals";
import { FormResponseUpdate, NewFormResponse } from "./types";

const TABLE = "FORM_RESPONSES";

// Without the Supabase settings, the dashboard falls back to sample data.
export const isApiConfigured = isSupabaseConfigured;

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
    patientName: r.patient || "",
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

// ---- Database ----

// The signed-in user. getSession() refreshes their access token when needed.
async function currentUser() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("You're signed out. Sign in again to continue.");
  return data.session.user;
}

// Runs a query and turns a failure into one readable sentence for the UI.
async function run(query) {
  const { data, error } = await query;
  if (error) throw new Error(`The database returned an error: ${error.message}`);
  return data;
}

export async function listReferrals() {
  await currentUser();
  const rows = await run(
    supabase.from(TABLE).select().order("referralDate", { ascending: false }),
  );
  return rows.map(fromDbForm);
}

// formId, createdBy and createdDate are filled in by the database.
export async function createReferral(referral) {
  await currentUser();
  const { formId, ...form } = toDbForm(referral);
  const row = await run(
    supabase.from(TABLE).insert(validate(NewFormResponse, form)).select().single(),
  );
  return fromDbForm(row);
}

export async function updateReferral(referral) {
  const user = await currentUser();
  const { formId, ...form } = validate(FormResponseUpdate, toDbForm(referral));
  const row = await run(
    supabase
      .from(TABLE)
      .update({ ...form, updatedBy: user.id, updatedDate: new Date().toISOString() })
      .eq("formId", formId)
      .select()
      .maybeSingle(),
  );
  if (!row) throw new Error("This referral was deleted or can't be changed.");
  return fromDbForm(row);
}
