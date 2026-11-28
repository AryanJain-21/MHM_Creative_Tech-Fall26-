import SheetsDao from "./dao.js";

/**
 * Sends a DAO result. DAO methods return `{ error: <HTTP status>, message }`
 * when something goes wrong, so pass that status through instead of a 200.
 */
function sendResult(res, result, successStatus = 200) {
  if (result && typeof result === "object" && "error" in result) {
    res.status(result.error).send({ message: result.message });
    return;
  }
  res.status(successStatus).send(result);
}

export default async function SheetsRoutes(app) {
  const sheetsDao = await SheetsDao();

  const readAllForms = async (req, res) => {
    const rows = await sheetsDao.readAllForms();
    res.send(rows);
  };

  const getFormById = async (req, res) => {
    const form = await sheetsDao.getFormById(req.params.formId);
    if (!form) {
      res.status(404).send({ message: `Form with ID ${req.params.formId} not found.` });
      return;
    }
    res.send(form);
  };

  const insertForm = async (req, res) => {
    const response = await sheetsDao.insertForm(req.body);
    sendResult(res, response, 201);
  };

  const deleteForm = async (req, res) => {
    const response = await sheetsDao.deleteForm(req.params.formId);
    sendResult(res, response);
  };

  const updateForm = async (req, res) => {
    if (!req.body?.formId) {
      res.status(400).send({ message: "formId is required to update a form." });
      return;
    }
    const response = await sheetsDao.updateForm(req.body);
    sendResult(res, response);
  };

  app.get("/api/sheet", readAllForms);
  app.get("/api/sheet/:formId", getFormById);
  app.post("/api/sheet", insertForm);
  app.delete("/api/sheet/:formId", deleteForm);
  app.put("/api/sheet", updateForm);
}
