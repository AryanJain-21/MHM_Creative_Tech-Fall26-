import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";
import FormsService from "./forms/formsService";
import { FormResponse } from "./forms/types";

const DATE_KEYS = [
  "referralDate",
  "appointmentDate",
  "createdDate",
  "updatedDate",
];

function sampleForm(userId: string) {
  return {
    clientId: "",
    referralDate: new Date().toISOString(),
    patientName: "Test Patient",
    preferredLanguage: "English",
    referralType: "Health Care",
    healthcareProviderType: "Primary Care",
    socialServiceProviderType: "Food",
    organizationName: "Test Org",
    referralReason: "Testing",
    referralOutcomeConsent: true,
    contactMethod: "Email",
    phoneNumber: "6175551234",
    phoneNumberPreferredContactMethod: "Text",
    followupEmail: "test@example.com",
    otherContactInfo: "",
    appointmentMade: true,
    appointmentDate: new Date().toISOString(),
    referralStatus: "Created",
    createdBy: userId,
  };
}

// JSON can't carry Date objects, so revive the known date fields before zod validation.
function reviveDates(obj: Record<string, unknown>) {
  const parsedObj = { ...obj };
  for (const key of DATE_KEYS) {
    if (typeof parsedObj[key] === "string")
      parsedObj[key] = new Date(parsedObj[key] as string);
  }
  return parsedObj;
}

export default function SupabaseTester() {
  const formsService = FormsService();
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formId, setFormId] = useState("");
  const [formObj, setFormObj] = useState("{}");
  const [output, setOutput] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session)
      setFormObj(JSON.stringify(sampleForm(session.user.id), null, 2));
  }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Runs an action, showing its result or error in the output pane.
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      const res: any = await fn();
      setOutput(
        res?.data !== undefined && res?.status
          ? { status: res.status, data: res.data }
          : res,
      );
    } catch (e: any) {
      setOutput({ error: e?.response?.data ?? e?.message ?? String(e) });
    } finally {
      setBusy(false);
    }
  };

  const signUp = () =>
    run(async () => supabase.auth.signUp({ email, password }));

  const signIn = () =>
    run(async () => supabase.auth.signInWithPassword({ email, password }));
  const signOut = () => run(async () => supabase.auth.signOut());

  const parsed = () => reviveDates(JSON.parse(formObj));

  const sendNewForm = async () => {
    const newForm = {
      ...parsed(),
      createdBy: session?.user.id,
      createdDate: new Date(),
    };
    run(() => formsService.sendNewFormResponse(newForm));
  };

  const updateForm = async () => {
    run(() =>
      formsService.updateFormResponse({
        ...parsed(),
        updatedDate: new Date(),
        updatedBy: session?.user.id,
      }),
    );
  };

  const listForms = () => run(() => formsService.getAllForms());
  const getForm = () => run(() => formsService.getFormById(formId));
  const deleteForm = () => run(() => formsService.deleteFormResponse(formId));

  return (
    <div className="container my-4" style={{ maxWidth: 800 }}>
      <h3>Supabase tester</h3>

      <section className="mb-4">
        <h5>Auth</h5>
        <p className="mb-2">
          {session
            ? `Signed in as ${session.user.email} (${session.user.id})`
            : "Signed out"}
        </p>
        <div className="d-flex gap-2 mb-2">
          <input
            className="form-control"
            placeholder="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="form-control"
            type="password"
            placeholder="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-primary" disabled={busy} onClick={signIn}>
            Sign in
          </button>
          <button
            className="btn btn-outline-primary"
            disabled={busy}
            onClick={signUp}
          >
            Sign up
          </button>
          <button
            className="btn btn-outline-secondary"
            disabled={busy || !session}
            onClick={signOut}
          >
            Sign out
          </button>
        </div>
      </section>

      <section className="mb-4">
        <h5>Form CRUD</h5>
        <input
          className="form-control mb-2"
          placeholder="formId (for get / update / delete)"
          value={formId}
          onChange={(e) => setFormId(e.target.value)}
        />
        <textarea
          className="form-control mb-2 font-monospace"
          rows={14}
          value={formObj}
          onChange={(e) => setFormObj(e.target.value)}
        />
        <div className="d-flex gap-2 flex-wrap">
          <button
            className="btn btn-success"
            disabled={busy}
            onClick={sendNewForm}
          >
            Create
          </button>
          <button
            className="btn btn-outline-dark"
            disabled={busy}
            onClick={listForms}
          >
            List all
          </button>
          <button
            className="btn btn-outline-dark"
            disabled={busy || !formId}
            onClick={getForm}
          >
            Get by ID
          </button>
          <button
            className="btn btn-warning"
            disabled={busy || !formId}
            onClick={updateForm}
          >
            Update
          </button>
          <button
            className="btn btn-danger"
            disabled={busy || !formId}
            onClick={deleteForm}
          >
            Delete
          </button>
        </div>
      </section>

      <section>
        <h5>Output</h5>
        <pre
          className="bg-light p-3 border rounded"
          style={{ maxHeight: 400, overflow: "auto" }}
        >
          {output === null ? "—" : JSON.stringify(output, null, 2)}
        </pre>
      </section>
    </div>
  );
}
