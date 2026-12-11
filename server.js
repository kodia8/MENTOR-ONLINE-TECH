require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "MENTOR ONLINE TECH" });
});

app.get("/api/platform", (_req, res) => {
  res.json({
    name: "MENTOR ONLINE TECH",
    currency: "KES",
    supportWhatsApp: process.env.SUPPORT_WHATSAPP || "254717219226",
    plans: [
      { id: "free", name: "Free", annualPrice: 0, storageGb: 1 },
      { id: "starter", name: "Starter", annualPrice: 2500 },
      { id: "business", name: "Business", annualPrice: 4500 },
      { id: "pro", name: "Pro", annualPrice: 7500 }
    ],
    readiness: {
      mpesa: "not_configured",
      domainRegistration: "manual_admin_workflow_not_configured",
      customerHosting: "not_configured"
    }
  });
});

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

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MENTOR ONLINE TECH listening on port ${PORT}`);
});
