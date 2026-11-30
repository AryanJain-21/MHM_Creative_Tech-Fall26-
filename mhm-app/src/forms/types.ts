import z from "zod";

export enum ReferralType {
  HEALTH_CARE = "Health Care",
  SOCIAL_SERVICE = "Social Service",
  OTHER = "Other",
}

export enum HealthCareProvider {
  PRIMARY_CARE = "Primary Care",
  URGENT_CARE = "Urgent Care",
  EMERGENCY_ROOM = "Emergency room",
  AMBULANCE = "Ambulance",
  SPECIALIST = "Specialist",
  OTHER = "Other",
  NONE = "None"
}

export enum SocialServiceProviderType {
  EDUCATION = "Education",
  EMPLOYMENT = "Employment",
  FOOD = "Food",
  HOUSING = "Housing",
  VIOLENCE = "Violence",
  OTHER = "Other",
  NONE = "None"
}

export enum ContactMethod {
  PHONE = "Phone",
  EMAIL = "Email",
  OTHER = "Other",
}

export enum PhoneNumberContactMethod {
  CALL = "Call",
  TEXT = "Text",
}

export enum ReferralStatus {
  CREATED = "Created",
  COMPLETED = "Completed",
  CANCELLED = "Cancelled",
}

// Mirrors public."FORM_RESPONSES". JSON carries dates as ISO strings, so coerce
// them; they are re-serialized to ISO strings by JSON.stringify (axios) on the
// way out, which Postgres accepts for date / timestamp columns.
// Postgres returns "2026-11-30" (date) and "2026-11-30 03:21:32.532891"
// (timestamp, space separator + microseconds), which not every JS engine parses
// natively, so normalize to ISO with millisecond precision before building a Date.
const dateField = z.preprocess((v) => {
  if (typeof v !== "string") return v;
  return new Date(v.trim().replace(" ", "T").replace(/(\.\d{3})\d+/, "$1"));
}, z.date());

// Base shape (no defaults, so partial updates never overwrite fields with "").
const formShape = {
  formId: z.number(),
  clientId: z.string().nullable(),
  referralDate: dateField.nullable(),
  patientName: z.string().nullable(),
  preferredLanguage: z.string(),
  referralType: z.string(),
  healthcareProviderType: z.string(),
  socialServiceProviderType: z.string(),
  organizationName: z.string(),
  referralReason: z.string(),
  referralOutcomeConsent: z.boolean(),
  contactMethod: z.string(),
  phoneNumber: z.coerce.string(), // varchar in DB
  phoneNumberPreferredContactMethod: z.string(),
  followupEmail: z.email(),
  otherContactInfo: z.string().nullable(),
  appointmentMade: z.boolean(),
  appointmentDate: dateField.nullable(),
  referralStatus: z.string(),
  updatedDate: dateField.nullable(),
  updatedBy: z.uuid().nullable(),
  createdBy: z.uuid(), // DB default auth.uid()
  createdDate: dateField,
};

// Schema matches incoming responses from the database
export const FormResponse = z.object({
  ...formShape,
  clientId: z.string().nullable().default("").transform((v) => v ?? ""),
  otherContactInfo: z.string().nullable().default("").transform((v) => v ?? ""),
});

export const NewFormResponse = FormResponse.omit({
  formId: true,
  createdBy: true,
  createdDate: true,
  updatedBy: true,
  updatedDate: true
}).extend({
  referralType: z.enum(ReferralType),
  healthcareProviderType: z.enum(HealthCareProvider),
  referralStatus: z.literal(ReferralStatus.CREATED),
  socialServiceProviderType: z.enum(SocialServiceProviderType),
  contactMethod: z.enum(ContactMethod),
  phoneNumberPreferredContactMethod: z.enum(PhoneNumberContactMethod)
});

export const FormResponseUpdate = z
  .object(formShape)
  .partial()
  .required({ formId: true });

export type FormResponseType = z.infer<typeof FormResponse>;
