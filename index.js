import express from "express";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

/* ===============================
   FIX __dirname FOR ES MODULE
================================ */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ===============================
   APP SETUP
================================ */
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

/* ===============================
   BASIC ENV VALIDATION
================================ */
if (!process.env.RETELL_API_KEY) {
  console.error("❌ RETELL_API_KEY missing in .env");
}

if (!process.env.KB_ID) {
  console.error("❌ KB_ID missing in .env");
}

/* ===============================
   SIMULATED KB STORAGE
   (STABLE + WORKING)
================================ */
const SIM_FILE = path.join(__dirname, "simulated_kb.json");

function loadKB() {
  if (!fs.existsSync(SIM_FILE)) {
    fs.writeFileSync(SIM_FILE, JSON.stringify([], null, 2));
  }
  return JSON.parse(fs.readFileSync(SIM_FILE, "utf-8"));
}

function saveKB(data) {
  fs.writeFileSync(SIM_FILE, JSON.stringify(data, null, 2));
}

/* ===============================
   ROUTE: ADD TEXT TO KB
================================ */
app.post("/kb/add-text", (req, res) => {
  try {
    const { texts } = req.body;

    if (!Array.isArray(texts) || texts.length === 0) {
      return res.status(400).json({
        error: "texts array is required",
        example: {
          texts: [
            { title: "Sample title", text: "Sample text" }
          ]
        }
      });
    }

    for (const item of texts) {
      if (
        typeof item.title !== "string" ||
        typeof item.text !== "string"
      ) {
        return res.status(400).json({
          error: "Each text must have title and text strings"
        });
      }
    }

    const kb = loadKB();

    const saved = texts.map(t => ({
      id: "txt_" + Date.now() + Math.random().toString(36).slice(2),
      title: t.title,
      text: t.text,
      created_at: new Date().toISOString()
    }));

    kb.push(...saved);
    saveKB(kb);

    return res.status(201).json({
      success: true,
      knowledge_base_id: process.env.KB_ID,
      added: saved.length,
      data: saved
    });

  } catch (err) {
    console.error("SERVER ERROR:", err);
    return res.status(500).json({
      error: "Internal server error"
    });
  }
});

/* ===============================
   HEALTH CHECK
================================ */
app.get("/", (req, res) => {
  res.json({
    status: "OK",
    message: "KB server running",
    time: new Date().toISOString()
  });
});

/* ===============================
   START SERVER
================================ */
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
