import { useState } from "react";
import { ArrowLeftIcon } from "./icons";
import {
  CONTACT_METHODS,
  EMPTY_REFERRAL,
  STATUSES,
  STATUS_HELP,
  YES_NO,
  clearSkippedFields,
  maskEmail,
  maskName,
  maskPhone,
  maskText,
} from "./referrals";

// `value` is what gets saved (and what Metrics and Lookup filter on, see
// referrals.js); `label` is the wording from the Figma form.
const TYPE_OPTIONS = [
  { value: "Health care", label: "Healthcare" },
  { value: "Social service", label: "Social Service" },
  { value: "Other", label: "Other" },
];

// Listed row by row for the two-column grid, as in the Figma.
const HEALTH_OPTIONS = [
  { value: "Primary care", label: "Primary Care" },
  { value: "Ambulance", label: "Ambulance" },
  { value: "Urgent care", label: "Urgent Care" },
  { value: "Specialist", label: "Specialist" },
  { value: "Emergency room", label: "Emergency Room" },
  { value: "Other", label: "Other" },
];

const SOCIAL_OPTIONS = [
  "Education",
  "Housing",
  "Employment",
  "Violence",
  "Food",
  "Other",
];

const LAYOUTS = { list: null, grid: "radio-grid", inline: "radio-inline" };

function RadioGroup({
  title,
  name,
  options,
  value,
  onChange,
  layout = "list",
  disabled = false,
}) {
  const titleId = name + "-title";
  const radios = options.map((option) => {
    const { value: optionValue, label } =
      typeof option === "string" ? { value: option, label: option } : option;
    return (
      <label key={optionValue} className="radio">
        <input
          type="radio"
          name={name}
          value={optionValue}
          checked={value === optionValue}
          onChange={() => onChange(optionValue)}
          disabled={disabled}
        />
        {label}
      </label>
    );
  });

  return (
    <div
      className={"group" + (disabled ? " is-disabled" : "")}
      role="radiogroup"
      aria-labelledby={titleId}
    >
      <div className="group-title" id={titleId}>
        {title}
      </div>
      {LAYOUTS[layout] ? (
        <div className={LAYOUTS[layout]}>{radios}</div>
      ) : (
        radios
      )}
    </div>
  );
}

// Always a real date input, so typing a date works. While empty and not
// focused, CSS hides the "mm/dd/yyyy" text so it looks blank like the Figma
// (`data-empty`, see site.css). The calendar icon opens the picker.
function DateInput({ id, value, onChange, disabled }) {
  return (
    <input
      className="input date-input"
      id={id}
      type="date"
      value={value}
      data-empty={value ? undefined : "true"}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
    />
  );
}

export default function ReferralForm({ referral, onBack, onSave }) {
  // Fill in any fields missing from older or partial records.
  const [form, setForm] = useState({ ...EMPTY_REFERRAL, ...referral });
  const isNew = referral.id === null;
  const canSave = form.patient.trim() && form.reason.trim();
  const wantsFollowUp = form.okToContact === "Yes";
  // Existing referrals open with name and contact details masked.
  const [revealed, setRevealed] = useState(isNew);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  // Props for a name/contact input: masked and read-only until revealed.
  function sensitive(field, mask, className = "input") {
    return revealed
      ? {
          className,
          value: form[field],
          onChange: (e) => update(field, e.target.value),
        }
      : {
          className: className + " is-masked",
          value: mask(form[field]),
          readOnly: true,
        };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSave || saving) return;
    setSaving(true);
    setSaveError("");
    try {
      // On success the dashboard navigates away from this form.
      await onSave(clearSkippedFields(form));
    } catch (err) {
      setSaveError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="form-page">
      <button type="button" className="back-btn" onClick={onBack}>
        <ArrowLeftIcon className="back-icon" />
        Back
      </button>

      <h1 className="form-title">
        {isNew ? "Create a New Referral" : "Referral " + form.clientId}
      </h1>

      <form onSubmit={handleSubmit} autoComplete="off">
        {!isNew && (
          <div className="panel followup-panel">
            <div className="privacy-row">
              <span>
                {revealed
                  ? "Name and contact details are visible."
                  : "Name and contact details are hidden."}
              </span>
              <button
                type="button"
                className="reveal-btn"
                onClick={() => setRevealed((r) => !r)}
              >
                {revealed ? "Hide contact details" : "Show contact details"}
              </button>
            </div>
            <RadioGroup
              title="Follow-up Status"
              name="status"
              options={STATUSES}
              value={form.status}
              onChange={(v) => update("status", v)}
              layout="inline"
            />
            <p className="field-help">{STATUS_HELP[form.status]}</p>
            <div className="field">
              <label htmlFor="notes">Follow-up Notes</label>
              <textarea
                className="input white"
                id="notes"
                rows="3"
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
                placeholder="Calls made, appointment details, next steps"
              />
            </div>
          </div>
        )}

        <div className="row two">
          <div className="field">
            <label htmlFor="clientId">Client ID</label>
            <input
              className="input"
              id="clientId"
              value={form.clientId}
              readOnly
            />
          </div>
          <div className="field">
            <label htmlFor="dateMade">Date Referral Made</label>
            <DateInput
              id="dateMade"
              value={form.date}
              onChange={(v) => update("date", v)}
            />
          </div>
        </div>

        <div className="row two">
          <div className="field">
            <label htmlFor="clientName">Client/Patient Name</label>
            <input id="clientName" {...sensitive("patient", maskName)} />
          </div>
          <div className="field">
            <label htmlFor="language">Client’s Preferred Language</label>
            <input
              className="input"
              id="language"
              value={form.language}
              onChange={(e) => update("language", e.target.value)}
            />
          </div>
        </div>

        <div className="panel">
          <RadioGroup
            title="Type of Referral"
            name="type"
            options={TYPE_OPTIONS}
            value={form.type}
            onChange={(v) => update("type", v)}
          />

          <div className="row two provider-row">
            <RadioGroup
              title="Healthcare Provider Type"
              name="healthProvider"
              options={HEALTH_OPTIONS}
              value={form.healthProvider}
              onChange={(v) => update("healthProvider", v)}
              layout="grid"
              disabled={form.type !== "Health care"}
            />
            <RadioGroup
              title="Social Service Provider Type"
              name="socialProvider"
              options={SOCIAL_OPTIONS}
              value={form.socialProvider}
              onChange={(v) => update("socialProvider", v)}
              layout="grid"
              disabled={form.type !== "Social service"}
            />
          </div>
        </div>

        <div className="row two">
          <div className="field">
            <label htmlFor="orgName">Name of Organization</label>
            <input
              className="input"
              id="orgName"
              value={form.organization}
              onChange={(e) => update("organization", e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="reason">Reason for Referral</label>
            <input
              className="input"
              id="reason"
              value={form.reason}
              onChange={(e) => update("reason", e.target.value)}
            />
          </div>
        </div>

        <div className="panel contact-panel">
          <div className="row two">
            <RadioGroup
              title="Client contactable?"
              name="okToContact"
              options={YES_NO}
              value={form.okToContact}
              onChange={(v) => update("okToContact", v)}
            />
            <RadioGroup
              title="Preferred Contact Method"
              name="contactMethod"
              options={CONTACT_METHODS}
              value={form.contactMethod}
              onChange={(v) => update("contactMethod", v)}
              disabled={!wantsFollowUp}
            />
          </div>

          <div className="row two contact-inputs">
            <div className="field">
              <label htmlFor="phone">Client Phone Number</label>
              <input
                type="tel"
                id="phone"
                {...sensitive("phone", maskPhone, "input white")}
                disabled={!wantsFollowUp || form.contactMethod !== "Phone"}
              />
            </div>
            <div className="field right-stack">
              <label htmlFor="email">Client Email Address</label>
              <input
                type="email"
                id="email"
                {...sensitive("email", maskEmail, "input white")}
                disabled={!wantsFollowUp || form.contactMethod !== "Email"}
              />
              <label htmlFor="otherContact" className="spaced">
                Other Contact Form/Information
              </label>
              <input
                id="otherContact"
                {...sensitive("otherContact", maskText, "input white")}
                disabled={!wantsFollowUp || form.contactMethod !== "Other"}
              />
            </div>
          </div>
        </div>

        <div className="row two van-row">
          <RadioGroup
            title="Appointment for referral via MHM Van?"
            name="appointmentMade"
            options={YES_NO}
            value={form.appointmentMade}
            onChange={(v) => update("appointmentMade", v)}
          />
          <div className="field">
            <label htmlFor="apptDate">Date of Appointment</label>
            <DateInput
              id="apptDate"
              value={form.appointmentDate}
              onChange={(v) => update("appointmentDate", v)}
              disabled={form.appointmentMade !== "Yes"}
            />
          </div>
        </div>

        <div className="submit-wrap">
          {saveError && (
            <p className="save-error" role="alert">
              Couldn't save this referral. {saveError}
            </p>
          )}
          {!canSave && (
            <p className="field-help">Patient name and reason are required.</p>
          )}
          <button
            type="submit"
            className="submit-btn"
            disabled={!canSave || saving}
          >
            {saving ? "Saving…" : isNew ? "Create Referral" : "Save Changes"}
          </button>
        </div>
      </form>
    </main>
  );
}
