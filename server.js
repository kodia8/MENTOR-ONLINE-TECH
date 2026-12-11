require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://esm.sh", "https://cdnjs.cloudflare.com", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https:", "wss:"],
      frameSrc: ["'self'", "blob:"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "MENTOR ONLINE TECH" });
});

// Only the Supabase project URL and public anon/publishable key are sent to browsers.
// Never return SUPABASE_SERVICE_ROLE_KEY or a Supabase secret key from this endpoint.
app.get("/api/config", (_req, res) => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(503).json({
      error: "Supabase public configuration is missing. Add SUPABASE_URL and SUPABASE_ANON_KEY in Render."
    });
  }

  res.set("Cache-Control", "no-store");
  return res.json({ supabaseUrl, supabaseAnonKey });
});

app.get("/api/platform", (_req, res) => {
  const supabaseConfigured = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);

  res.json({
    name: "MENTOR ONLINE TECH",
    currency: "KES",
    supportWhatsApp: process.env.SUPPORT_WHATSAPP || "254717219226",
    plans: [
      { id: "free", name: "Free", annualPrice: 0, storageGb: 1 },
      { id: "starter", name: "Starter", annualPrice: 2500, storageGb: 5 },
      { id: "business", name: "Business", annualPrice: 4500, storageGb: 15 },
      { id: "pro", name: "Pro", annualPrice: 7500, storageGb: 30 }
    ],
    readiness: {
      authentication: supabaseConfigured ? "supabase_client_configured" : "not_configured",
      emailSmsTwoStep: supabaseConfigured ? "email_confirmation_available_sms_pending_provider" : "not_configured",
      mpesa: "not_configured",
      domainRegistration: "manual_admin_workflow_not_configured",
      customerHosting: "not_configured"
    }
  });
});

app.get("/terms", (_req, res) => res.sendFile(path.join(__dirname, "public", "terms.html")));
app.get("/privacy", (_req, res) => res.sendFile(path.join(__dirname, "public", "privacy.html")));
app.get("/404", (_req, res) => res.status(404).sendFile(path.join(__dirname, "public", "404.html")));

app.get("/account", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "account.html"));
});

app.get("/dashboard", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

app.get("/mentor-control", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "mentor-admin.html"));
});

// Payments, domains and customer publishing remain deliberately disabled until
// their trusted server-side integrations and verification callbacks are implemented.
app.post("/api/payments/stk-push", (_req, res) => {
  res.status(503).json({ error: "M-Pesa payments are not configured yet. No payment has been taken." });
});

app.post("/api/domains/orders", (_req, res) => {
  res.status(503).json({ error: "Domain ordering is not enabled until availability, payment verification and admin processing are configured." });
});

app.post("/api/projects/publish", (_req, res) => {
  res.status(503).json({ error: "Publishing is not enabled until isolated customer hosting is configured." });
});

app.use(express.static(path.join(__dirname, "public")));

app.get("*", (_req, res) => {
  res.status(404).sendFile(path.join(__dirname, "public", "404.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MENTOR ONLINE TECH listening on port ${PORT}`);
});
