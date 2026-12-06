// Values and validation for rows in public."FORM_RESPONSES".
// Keep in sync with express-api/forms/types.js and supabase/migrations.
//
// Plain JavaScript on purpose: react-scripts 5 only supports TypeScript 4.9,
// and zod 4's types need TypeScript 5.5+.
import * as z from "zod";

export const ReferralType = Object.freeze({
  HEALTH_CARE: "Health Care",
  SOCIAL_SERVICE: "Social Service",
  OTHER: "Other",
});

export const HealthCareProvider = Object.freeze({
  PRIMARY_CARE: "Primary Care",
  URGENT_CARE: "Urgent Care",
  EMERGENCY_ROOM: "Emergency room",
  AMBULANCE: "Ambulance",
  SPECIALIST: "Specialist",
  OTHER: "Other",
  NONE: "None",
});

export const SocialServiceProviderType = Object.freeze({
  EDUCATION: "Education",
  EMPLOYMENT: "Employment",
  FOOD: "Food",
  HOUSING: "Housing",
  VIOLENCE: "Violence",
  OTHER: "Other",
  NONE: "None",
});

export const ContactMethod = Object.freeze({
  PHONE: "Phone",
  EMAIL: "Email",
  OTHER: "Other",
});

export const PhoneNumberContactMethod = Object.freeze({
  CALL: "Call",
  TEXT: "Text",
});

export const ReferralStatus = Object.freeze({
  NEW: "New",
  CONTACTED: "Contacted",
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
});

// ---- Validation of what gets written to the database ----

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a full date (YYYY-MM-DD).");
const text = z.string().nullable();
const required = (message) => z.string().trim().min(1, message);

const formShape = {
  clientId: required("Client ID is required."),
  referralDate: isoDate.nullable(),
  patientName: required("Client/patient name is required."),
  preferredLanguage: text,
  referralType: z.enum(Object.values(ReferralType)),
  healthcareProviderType: z.enum(Object.values(HealthCareProvider)).nullable(),
  socialServiceProviderType: z.enum(Object.values(SocialServiceProviderType)).nullable(),
  referralOtherDescription: text,
  organizationName: text,
  referralReason: required("Reason for referral is required."),
  referralOutcomeConsent: z.boolean().nullable(),
  contactMethod: z.enum(Object.values(ContactMethod)).nullable(),
  phoneNumber: text,
  phoneNumberPreferredContactMethod: z.enum(["Call", "Text", "Call, Text"]).nullable(),
  followupEmail: z.email("Enter a valid client email address.").nullable(),
  otherContactInfo: text,
  appointmentMade: z.boolean().nullable(),
  appointmentDate: isoDate.nullable(),
  referralStatus: z.enum(Object.values(ReferralStatus)),
  followupNotes: text,
};

function checkContactDetails(form, ctx) {
  if (form.contactMethod === ContactMethod.PHONE && !form.phoneNumber) {
    ctx.addIssue({ code: "custom", message: "Add a phone number, or pick a different contact method." });
  }
  if (form.contactMethod === ContactMethod.EMAIL && !form.followupEmail) {
    ctx.addIssue({ code: "custom", message: "Add an email address, or pick a different contact method." });
  }
}

// Body of POST /api/forms. formId, createdBy and createdDate are set by the database.
export const NewFormResponse = z.object(formShape).superRefine(checkContactDetails);

// Body of PUT /api/forms. updatedBy and updatedDate are set by express-api.
export const FormResponseUpdate = z
  .object({ ...formShape, formId: z.number().int() })
  .superRefine(checkContactDetails);
