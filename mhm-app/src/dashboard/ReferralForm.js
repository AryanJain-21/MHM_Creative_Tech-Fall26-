import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeftIcon } from "./icons";
import {
  CONTACT_METHODS,
  EMPTY_REFERRAL,
  STATUSES,
  STATUS_HELP,
  YES_NO,
  checkReferral,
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

// Fields that checkReferral can flag, in the order they appear on the form,
// with the element to focus when one needs fixing.
const CHECKED_FIELDS = [
  ["clientId", "#clientId"],
  ["date", "#dateMade"],
  ["patient", "#clientName"],
  ["healthProvider", 'input[name="healthProvider"]'],
  ["socialProvider", 'input[name="socialProvider"]'],
  ["reason", "#reason"],
  ["contactMethod", 'input[name="contactMethod"]'],
  ["phone", "#phone"],
  ["email", "#email"],
  ["otherContact", "#otherContact"],
  ["appointmentDate", "#apptDate"],
];
const SENSITIVE_FIELDS = ["patient", "phone", "email", "otherContact"];

// One square of the graph-paper background (--cell in dashboard.css).
const GRID = 48;

// Rounds each grey panel's height up to whole grid squares, so the rows
// after it stay on the grid lines. Runs after every render and when the
// window resizes or the fonts finish loading.
function useSnapPanelsToGrid(formRef) {
  const snap = useRef(() => {
    if (!formRef.current) return;
    for (const panel of formRef.current.querySelectorAll(".panel")) {
      panel.style.minHeight = "";
      const height = panel.getBoundingClientRect().height;
      panel.style.minHeight = Math.ceil((height - 0.5) / GRID) * GRID + "px";
    }
  }).current;
  useLayoutEffect(snap);
  useEffect(() => {
    document.fonts?.ready.then(snap);
    window.addEventListener("resize", snap);
    return () => window.removeEventListener("resize", snap);
  }, [snap]);
}

function FieldError({ field, message }) {
  return message ? (
    <p className="field-error" id={field + "-error"}>
      {message}
    </p>
  ) : null;
}

function RadioGroup({
  title,
  name,
  options,
  value,
  onChange,
  layout = "list",
  disabled = false,
  error = "",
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
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? name + "-error" : undefined}
    >
      <div className="group-title" id={titleId}>
        {title}
      </div>
      {LAYOUTS[layout] ? (
        <div className={LAYOUTS[layout]}>{radios}</div>
      ) : (
        radios
      )}
      <FieldError field={name} message={error} />
    </div>
  );
}

// Always a real date input, so typing a date works. While empty and not
// focused, CSS hides the "mm/dd/yyyy" text so it looks blank like the Figma
// (`data-empty`, see site.css). The calendar icon opens the picker.
function DateInput({ id, value, onChange, disabled, ...rest }) {
  return (
    <input
      {...rest}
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
  const formRef = useRef(null);
  useSnapPanelsToGrid(formRef);
  const isNew = referral.id === null;
  const wantsFollowUp = form.okToContact === "Yes";
  // Existing referrals open with name and contact details masked.
  const [revealed, setRevealed] = useState(isNew);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  // Problems are shown after the first try at saving, then update as you type.
  const [showErrors, setShowErrors] = useState(false);
  const errors = checkReferral(clearSkippedFields(form));
  const shown = showErrors ? errors : {};
  const errorCount = Object.keys(errors).length;

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  // Marks an input as invalid and links it to its message.
  function invalid(field) {
    return shown[field]
      ? { "aria-invalid": true, "aria-describedby": field + "-error" }
      : {};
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
    if (saving) return;
    if (errorCount) {
      setShowErrors(true);
      // A masked field can't be fixed, so show the details if one is flagged.
      if (SENSITIVE_FIELDS.some((f) => errors[f])) setRevealed(true);
      const [, selector] = CHECKED_FIELDS.find(([f]) => errors[f]) || [];
      if (selector) document.querySelector(".form-page " + selector)?.focus();
      return;
    }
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

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        autoComplete="off"
        noValidate
      >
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
            <label htmlFor="clientId">Patient ID</label>
            <input
              className="input"
              id="clientId"
              value={form.clientId}
              onChange={(e) => update("clientId", e.target.value)}
              {...invalid("clientId")}
            />
            <FieldError field="clientId" message={shown.clientId} />
          </div>
          <div className="field">
            <label htmlFor="dateMade">Date Referral Made</label>
            <DateInput
              id="dateMade"
              value={form.date}
              onChange={(v) => update("date", v)}
              {...invalid("date")}
            />
            <FieldError field="date" message={shown.date} />
          </div>
        </div>

        <div className="row two">
          <div className="field">
            <label htmlFor="clientName">Patient Name</label>
            <input
              id="clientName"
              {...sensitive("patient", maskName)}
              {...invalid("patient")}
            />
            <FieldError field="patient" message={shown.patient} />
          </div>
          <div className="field">
            <label htmlFor="language">Patient’s Preferred Language</label>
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
              error={shown.healthProvider}
            />
            <RadioGroup
              title="Social Service Provider Type"
              name="socialProvider"
              options={SOCIAL_OPTIONS}
              value={form.socialProvider}
              onChange={(v) => update("socialProvider", v)}
              layout="grid"
              disabled={form.type !== "Social service"}
              error={shown.socialProvider}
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
              {...invalid("reason")}
            />
            <FieldError field="reason" message={shown.reason} />
          </div>
        </div>

        <div className="panel contact-panel">
          <div className="row two">
            <RadioGroup
              title="Patient contactable?"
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
              error={shown.contactMethod}
            />
          </div>

          <div className="row two contact-inputs">
            <div className="field">
              <label htmlFor="phone">Patient Phone Number</label>
              <input
                type="tel"
                id="phone"
                {...sensitive("phone", maskPhone, "input white")}
                {...invalid("phone")}
                disabled={!wantsFollowUp || form.contactMethod !== "Phone"}
              />
              <FieldError field="phone" message={shown.phone} />
            </div>
            <div className="field right-stack">
              <label htmlFor="email">Patient Email Address</label>
              <input
                type="email"
                id="email"
                {...sensitive("email", maskEmail, "input white")}
                {...invalid("email")}
                disabled={!wantsFollowUp || form.contactMethod !== "Email"}
              />
              <FieldError field="email" message={shown.email} />
              <label htmlFor="otherContact" className="spaced">
                Other Contact Form/Information
              </label>
              <input
                id="otherContact"
                {...sensitive("otherContact", maskText, "input white")}
                {...invalid("otherContact")}
                disabled={!wantsFollowUp || form.contactMethod !== "Other"}
              />
              <FieldError field="otherContact" message={shown.otherContact} />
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
            layout="inline"
          />
          <div className="field">
            <label htmlFor="apptDate">Date of Appointment</label>
            <DateInput
              id="apptDate"
              value={form.appointmentDate}
              onChange={(v) => update("appointmentDate", v)}
              disabled={form.appointmentMade !== "Yes"}
              {...invalid("appointmentDate")}
            />
            <FieldError
              field="appointmentDate"
              message={shown.appointmentDate}
            />
          </div>
        </div>

        <div className="submit-wrap">
          {saveError && (
            <p className="save-error" role="alert">
              Couldn't save this referral. {saveError}
            </p>
          )}
          {showErrors && errorCount > 0 && (
            <p className="form-error-summary" role="alert">
              {errorCount === 1
                ? "Fix the highlighted field to save."
                : `Fix the ${errorCount} highlighted fields to save.`}
            </p>
          )}
          <button type="submit" className="submit-btn" disabled={saving}>
            {saving ? "Saving…" : isNew ? "Create Referral" : "Save Changes"}
          </button>
        </div>
      </form>
    </main>
  );
}
