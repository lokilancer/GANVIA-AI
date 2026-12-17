import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { sendToProvider } from "./providers.js";

const app = express();
const port = Number(process.env.PORT || 8787);
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:5173")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed"));
  },
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type", "X-GANVIA-Provider-Key"],
}));
app.use(express.json({ limit: "32kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false }));

app.get("/health", (_req, res) => res.json({ status: "ok", service: "ganvia-api" }));

const chatSchema = z.object({
  provider: z.enum(["openai", "openrouter", "anthropic", "gemini"]),
  model: z.string().trim().min(1).max(120),
  messages: z.array(z.object({
    role: z.enum(["system", "user", "assistant"]),
    content: z.string().min(1).max(20_000),
  })).min(1).max(40),
}).strict();

app.post("/api/chat", async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid chat request", details: parsed.error.issues.map(({ path, message }) => ({ path, message })) });
  }

  const apiKey = req.get("X-GANVIA-Provider-Key");
  if (!apiKey || apiKey.length > 512 || /[\r\n]/.test(apiKey)) {
    return res.status(401).json({ error: "Add your provider API key to send a request." });
  }

  try {
    const answer = await sendToProvider({ ...parsed.data, apiKey });
    return res.json({ provider: parsed.data.provider, model: parsed.data.model, message: answer });
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status : 502;
    // Do not return provider response bodies, credentials, or stack traces to clients.
    return res.status(status).json({ error: error.publicMessage || "The provider request failed. Check your model, key, and provider status." });
  }
});

app.use((err, _req, res, _next) => {
  if (err.message === "Origin not allowed") return res.status(403).json({ error: "This website origin is not allowed." });
  return res.status(400).json({ error: "Invalid request." });
});

app.listen(port, () => {
  console.log(`GANVIA API listening on port ${port}`);
});
