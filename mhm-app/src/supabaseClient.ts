import { createClient } from "@supabase/supabase-js";

// Create React App only exposes env vars prefixed with REACT_APP_
export const supabase = createClient(
  process.env.REACT_APP_SUPABASE_PROJECT_URL as string,
  process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY as string,
);
