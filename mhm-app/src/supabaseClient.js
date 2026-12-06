import { createClient } from "@supabase/supabase-js";

// Create React App only exposes env vars prefixed with REACT_APP_.
const SUPABASE_URL = process.env.REACT_APP_SUPABASE_PROJECT_URL;
const SUPABASE_KEY = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

// null when not configured: the dashboard then runs on sample data (demo mode).
export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;
