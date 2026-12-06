import FormsDao, { initSupabaseClient } from "./dao.js";

// Checks the caller's Supabase access token and attaches a DAO that runs as that user.
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).send({ message: "Sign in to use the referral server." });
  }
  const supabase = initSupabaseClient(token);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return res.status(401).send({ message: "Your session has expired. Sign in again." });
  }
  req.formsDao = FormsDao(supabase, data.user);
  next();
}

// Postgres / PostgREST error codes worth their own HTTP status.
function statusFor(error) {
  if (error.status) return error.status;
  if (error.code === "42501") return 403; // row-level security / permission denied
  if (error.code === "PGRST301") return 401; // invalid or expired JWT
  if (error.code === "23514" || error.code === "23502" || error.code === "22P02") return 400;
  return 500;
}

// Sends the handler's result, or the error as { message, code }.
const handle =
  (fn, successStatus = 200) =>
  async (req, res) => {
    try {
      res.status(successStatus).send(await fn(req));
    } catch (error) {
      const status = statusFor(error);
      if (status >= 500) console.error(error);
      res.status(status).send({ message: error.message, code: error.code });
    }
  };

export default function FormsRoutes(app) {
  app.get("/api/forms", requireAuth, handle((req) => req.formsDao.getAllForms()));
  app.get(
    "/api/forms/:formId",
    requireAuth,
    handle((req) => req.formsDao.getFormById(req.params.formId)),
  );
  app.post("/api/forms", requireAuth, handle((req) => req.formsDao.insertForm(req.body), 201));
  app.put(
    "/api/forms",
    requireAuth,
    handle((req) => {
      if (!req.body?.formId) {
        throw Object.assign(new Error("formId is required to update a form."), { status: 400 });
      }
      return req.formsDao.updateForm(req.body);
    }),
  );
  app.delete(
    "/api/forms/:formId",
    requireAuth,
    handle((req) => req.formsDao.deleteForm(req.params.formId)),
  );
}
