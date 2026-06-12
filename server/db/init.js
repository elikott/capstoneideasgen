import dotenv from "dotenv";
import { ensureSchema } from "../services/storage.js";

dotenv.config({ override: true });

ensureSchema()
  .then(() => {
    console.log("Database schema is ready.");
  })
  .catch((error) => {
    console.error("Failed to initialize database schema:", error);
    process.exitCode = 1;
  });
