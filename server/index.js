import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { generateIdeas } from "./services/gemini.js";
import { ensureSchema, getRecentIdeas, saveIdeaBatch } from "./services/storage.js";

dotenv.config({ override: true });

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "programming-capstone-idea-generator" });
});

app.get("/api/ideas", async (_req, res) => {
  try {
    const ideas = await getRecentIdeas();
    res.json({ ideas });
  } catch (error) {
    console.error("Failed to fetch ideas", error);
    res.status(500).json({ message: "Could not load saved capstone ideas." });
  }
});

app.post("/api/generate", async (req, res) => {
  try {
    const payload = validateRequest(req.body);
    const ideas = await generateIdeas(payload);
    const saved = await saveIdeaBatch(payload, ideas);

    res.json({
      ideas: saved.length > 0 ? saved : ideas,
      persisted: saved.length > 0
    });
  } catch (error) {
    console.error("Failed to generate ideas", error);
    res.status(error.status || 500).json({
      message: error.message || "Could not generate programming capstone ideas right now."
    });
  }
});

function validateRequest(body) {
  const requiredFields = ["course", "interests", "problems"];
  const payload = {};

  for (const field of requiredFields) {
    const value = String(body?.[field] || "").trim();
    if (!value) {
      const error = new Error(`Please provide ${field}.`);
      error.status = 400;
      throw error;
    }
    payload[field] = value;
  }

  payload.skills = "";

  const requestedCount = Number(body?.count || 3);
  payload.count = Number.isFinite(requestedCount)
    ? Math.min(Math.max(Math.round(requestedCount), 1), 5)
    : 3;

  return payload;
}

ensureSchema()
  .catch((error) => {
    console.warn("Database schema was not initialized:", error.message);
  })
  .finally(() => {
    app.listen(port, () => {
      console.log(`API running on http://localhost:${port}`);
    });
  });
