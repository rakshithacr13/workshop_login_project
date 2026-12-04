// ------------------------------------------------------------
// VV Login - server.ts
// This is the starting point of our application.
// It does 4 things:
//   1. Connects to MongoDB Atlas (our cloud database)
//   2. Serves the web pages in the "public" folder
//   3. Turns our browser TypeScript (client/*.ts) into JavaScript
//   4. Handles authentication, session, and account-management API requests
// ------------------------------------------------------------

// NOTE: Bun automatically reads the .env file, so values like
// process.env.MONGODB_URI are ready to use. No extra package needed!

import express from "express";
import mongoose from "mongoose";
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import path from "path";

import authRoutes from "./routes/auth";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST?.trim() || "127.0.0.1";
const TLS_CERT_PATH = process.env.TLS_CERT_PATH;
const TLS_KEY_PATH = process.env.TLS_KEY_PATH;
const TLS_ENABLED = Boolean(TLS_CERT_PATH && TLS_KEY_PATH);
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "::1", "localhost"]);
let tlsCredentials: { cert: Buffer; key: Buffer } | undefined;

if (Boolean(TLS_CERT_PATH) !== Boolean(TLS_KEY_PATH)) {
  throw new Error("Set both TLS_CERT_PATH and TLS_KEY_PATH to enable HTTPS.");
}
if (!TLS_ENABLED && !LOOPBACK_HOSTS.has(HOST)) {
  throw new Error("Refusing to serve plain HTTP beyond loopback. Configure HTTPS certificates for network access.");
}
if (TLS_ENABLED && TLS_CERT_PATH && TLS_KEY_PATH) {
  try {
    tlsCredentials = { cert: readFileSync(TLS_CERT_PATH), key: readFileSync(TLS_KEY_PATH) };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Could not read the configured HTTPS certificate or key:", message);
    process.exit(1);
  }
}

// ---------- Middleware ----------
// Lets Express read JSON data sent from the browser (req.body)
app.use(express.json());
app.use((_req, res, next) => {
  if (TLS_ENABLED) res.setHeader("Strict-Transport-Security", "max-age=31536000");
  next();
});

// Serves index.html, dashboard.html, style.css from the "public" folder
app.use(express.static(path.join(import.meta.dir, "public")));

// ---------- Browser code ----------
// Browsers can only run JavaScript, not TypeScript.
// When a page asks for /js/login.js, Bun.build converts client/login.ts
// into JavaScript on the spot and we send that back.
const clientFiles = ["login", "dashboard", "edit-account"]; // only these files can be requested

app.get("/js/:file.js", async (req, res) => {
  const file = req.params.file;
  if (!clientFiles.includes(file)) {
    res.sendStatus(404);
    return;
  }

  const result = await Bun.build({
    entrypoints: [path.join(import.meta.dir, "client", `${file}.ts`)],
  });
  const output = result.outputs[0];
  if (!result.success || !output) {
    console.error(result.logs);
    res.status(500).send("// Build failed - check the server terminal");
    return;
  }

  res.type("application/javascript").send(await output.text());
});

// ---------- API routes ----------
// Every route inside routes/auth.ts will start with /api
// e.g. POST /api/signup and POST /api/login
app.use("/api", authRoutes);

// ---------- Connect to MongoDB, then start the server ----------
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error("❌ MONGODB_URI is missing. Did you create the .env file? (see README Step 5)");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
  console.log("✅ Connected to MongoDB Atlas");
  const protocol = TLS_ENABLED ? "https" : "http";
  const onListen = () => console.log(`🚀 VV Login is running at ${protocol}://${HOST}:${PORT}`);
  if (tlsCredentials) {
    createServer(tlsCredentials, app).listen(PORT, HOST, onListen);
  } else {
    app.listen(PORT, HOST, onListen);
  }
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error("❌ Could not connect to MongoDB:", message);
  process.exit(1);
}
