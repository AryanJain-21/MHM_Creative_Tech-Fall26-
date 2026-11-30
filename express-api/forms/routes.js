import FormsDao, { initSupabaseClient } from "./dao.js";

// Reads the caller's Supabase access token and attaches a DAO that runs as that user.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).send({ error: "Missing bearer token" });
  }
  req.formsDao = FormsDao(initSupabaseClient(token));
  next();
}

// Wraps a handler so thrown Supabase errors become HTTP errors.
const handle = (fn) => async (req, res) => {
  try {
    res.send(await fn(req));
  } catch (error) {
    // 42501 = RLS / permission denied; PGRST301 = invalid or expired JWT
    const status =
      error.code === "42501" ? 403 : error.code === "PGRST301" ? 401 : 400;
    res.status(status).send({ error: error.message, code: error.code });
  }
};

export default async function FormsRoutes(app) {
  app.get(
    "/api/forms",
    requireAuth,
    handle((req) => req.formsDao.getAllForms()),
  );
  app.get(
    "/api/forms/:formId",
    requireAuth,
    handle((req) => req.formsDao.getFormById(req.params.formId)),
  );
  app.post(
    "/api/forms",
    requireAuth,
    handle((req) => req.formsDao.insertForm(req.body)),
  );
  app.delete(
    "/api/forms/:formId",
    requireAuth,
    handle((req) => req.formsDao.deleteForm(req.params.formId)),
  );
  app.put(
    "/api/forms",
    requireAuth,
    handle((req) => req.formsDao.updateForm(req.body)),
  );
}
