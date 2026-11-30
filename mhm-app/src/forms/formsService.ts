import * as z from "zod";
import axios from "axios";
import { supabase } from "../supabaseClient";
import { FormResponse, NewFormResponse, FormResponseUpdate } from "./types";

// Attaches the signed-in user's Supabase access token to every API request.
// getSession() returns a fresh token (supabase-js auto-refreshes it).
async function authConfig() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    throw new Error("Not signed in");
  }
  return { headers: { Authorization: `Bearer ${session.access_token}` } };
}

export default function FormsService() {
  const url = process.env.REACT_APP_EXPRESS_API_URL as string;

  const getAllForms = async () => {
    const res = await axios.get(`${url}/api/forms`, await authConfig());
    const parsedForms = res.data.map(
      (obj: object) => FormResponse.safeParse(obj).data,
    );
    return parsedForms;
  };

  const getFormById = async (formId: string) => {
    const res = await axios.get(
      `${url}/api/forms/${formId}`,
      await authConfig(),
    );
    if (res.data?.length == 0) {
      return { error: `Form with ID ${formId} not found.` };
    }
    const form = FormResponse.safeParse(res.data[0]);
    return form.data ? form.data : form.error;
  };

  const sendNewFormResponse = async (form: object) => {
    const formParseObj = NewFormResponse.safeParse(form);
    if (!formParseObj.success) {
      return { error: "Form validation failed", zodError: formParseObj.error };
    }
    const res = await axios.post(
      `${url}/api/forms`,
      formParseObj.data,
      await authConfig(),
    );
    return res.data;
  };

  const updateFormResponse = async (form: object) => {
    const formUpdateObj = FormResponseUpdate.safeParse(form);
    if (!formUpdateObj.success) {
      return {
        error: "Form update validation failed",
        zodError: formUpdateObj.error,
      };
    }
    const res = await axios.put(
      `${url}/api/forms`,
      formUpdateObj.data,
      await authConfig(),
    );
    return res;
  };

  const deleteFormResponse = async (formId: string) => {
    const res = await axios.delete(
      `${url}/api/forms/${formId}`,
      await authConfig(),
    );
    return res;
  };

  return {
    getAllForms,
    getFormById,
    sendNewFormResponse,
    updateFormResponse,
    deleteFormResponse,
    FormResponse,
    NewFormResponse,
  };
}
