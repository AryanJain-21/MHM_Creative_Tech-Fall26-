import "dotenv/config.js";
import bodyParser from "body-parser";
import express from "express";
import cors from "cors";
import SheetsRoutes from "./sheets/routes.js";

const app = express();
const PORT = process.env.PORT || 8080;

if (!process.env.SHEET_ID) {
  console.error(
    "SHEET_ID is not set. Copy express-api/.env.example to express-api/.env and add the Google Sheet's ID.",
  );
  process.exit(1);
}

app.use(bodyParser.json());
app.use(cors());

try {
  await SheetsRoutes(app);
} catch (err) {
  console.error("Couldn't connect to Google Sheets:", err.message);
  process.exit(1);
}

// Errors thrown by the Google Sheets client (bad sheet ID, no access, ...)
// come back as JSON so the dashboard can show the message.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).send({
    message: "Google Sheets request failed: " + err.message,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
