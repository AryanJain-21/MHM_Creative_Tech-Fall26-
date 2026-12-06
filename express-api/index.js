import "dotenv/config.js";
import bodyParser from "body-parser";
import express from "express";
import cors from "cors";
import FormsRoutes from "./forms/routes.js";
import { missingSupabaseConfig } from "./forms/dao.js";

const app = express();
const PORT = process.env.PORT || 8080;

const missing = missingSupabaseConfig();
if (missing.length) {
  console.error(
    `${missing.join(" and ")} not set. Copy express-api/.env.example to express-api/.env and add the Supabase project's values.`,
  );
  process.exit(1);
}

app.use(bodyParser.json());
app.use(cors());

FormsRoutes(app);

// Anything that slips past the route handlers comes back as JSON so the
// dashboard can show the message.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).send({
    message: "Database request failed: " + err.message,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
