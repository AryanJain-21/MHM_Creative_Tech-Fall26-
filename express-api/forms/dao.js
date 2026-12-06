import { createClient } from "@supabase/supabase-js";

const TABLE = "FORM_RESPONSES";

// Columns the database or server sets; never taken from the request body.
const SERVER_FIELDS = ["formId", "createdBy", "createdDate", "updatedBy", "updatedDate"];

export function missingSupabaseConfig() {
  return ["SUPABASE_PROJECT_URL", "SUPABASE_PUBLISHABLE_KEY"].filter(
    (name) => !process.env[name],
  );
}

// A Supabase client that runs every query as the user who owns `accessToken`,
// so the table's row-level security policies apply.
export function initSupabaseClient(accessToken) {
  return createClient(
    process.env.SUPABASE_PROJECT_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

function withoutServerFields(form) {
  const copy = { ...form };
  for (const key of SERVER_FIELDS) delete copy[key];
  return copy;
}

function notFound(formId) {
  return Object.assign(new Error(`Form with ID ${formId} not found.`), { status: 404 });
}

export default function FormsDao(supabaseClient, user) {
  async function run(query) {
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  const getAllForms = () =>
    run(supabaseClient.from(TABLE).select().order("referralDate", { ascending: false }));

  async function getFormById(formId) {
    const form = await run(supabaseClient.from(TABLE).select().eq("formId", formId).maybeSingle());
    if (!form) throw notFound(formId);
    return form;
  }

  const insertForm = (form) =>
    run(
      supabaseClient
        .from(TABLE)
        .insert({ ...withoutServerFields(form), createdBy: user.id })
        .select()
        .single(),
    );

  async function updateForm(form) {
    const updated = await run(
      supabaseClient
        .from(TABLE)
        .update({
          ...withoutServerFields(form),
          updatedBy: user.id,
          updatedDate: new Date().toISOString(),
        })
        .eq("formId", form.formId)
        .select()
        .maybeSingle(),
    );
    if (!updated) throw notFound(form.formId);
    return updated;
  }

  async function deleteForm(formId) {
    const deleted = await run(
      supabaseClient.from(TABLE).delete().eq("formId", formId).select().maybeSingle(),
    );
    if (!deleted) throw notFound(formId);
    return deleted;
  }

  return { getAllForms, getFormById, insertForm, updateForm, deleteForm };
}
