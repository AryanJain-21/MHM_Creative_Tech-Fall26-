import { createClient } from "@supabase/supabase-js/dist/index.cjs";
import "dotenv/config.js";

export function initSupabaseClient(accessToken) {
  return createClient(
    process.env.SUPABASE_PROJECT_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}

export default function FormsDao(supabaseClient) {
  async function getAllForms() {
    const { data, error } = await supabaseClient
      .from("FORM_RESPONSES")
      .select();
    if (error) throw error;
    return data;
  }

  async function getFormById(formId) {
    const { data, error } = await supabaseClient
      .from("FORM_RESPONSES")
      .select("*")
      .eq("formId", formId);
    if (error) throw error;
    return data;
  }

  async function insertForm(form) {
    const { data, error } = await supabaseClient
      .from("FORM_RESPONSES")
      .insert(form)
      .select();
    if (error) throw error;
    return data;
  }

  async function updateForm(formUpdates) {
    const { formId, ...updates } = formUpdates;
    const { data, error } = await supabaseClient
      .from("FORM_RESPONSES")
      .update(updates)
      .eq("formId", formId)
      .select();
    if (error) throw error;
    return data;
  }

  async function deleteForm(formId) {
    const { data, error } = await supabaseClient
      .from("FORM_RESPONSES")
      .delete()
      .eq("formId", formId)
      .select();
    if (error) throw error;
    return data;
  }

  return { getAllForms, getFormById, insertForm, updateForm, deleteForm };
}
