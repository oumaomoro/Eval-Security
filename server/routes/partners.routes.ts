import { Router } from "express";
import { storage } from "../storage.js";

const partnersRouter = Router();

const PARTNER_REGISTRY: Record<string, {
  id: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  benefits: string[];
  targetUrl: string;
  active: boolean;
}> = {
  cloudways: {
    id: "cloudways",
    name: "Cloudways Managed Cloud Hosting",
    category: "Cloud Infrastructure",
    tagline: "Managed cloud servers without multi-year lock-in or surprise enterprise markups",
    description: "Deploy managed workloads across AWS, Google Cloud, or DigitalOcean with predictable pay-as-you-go pricing, automated backups, and firewall hardening.",
    benefits: [
      "Transparent monthly billing with no multi-year lock-in",
      "Built-in dedicated firewalls, automated backups & patching",
      "Choice of regional data centers for compliance alignment"
    ],
    targetUrl: process.env.CLOUDWAYS_AFFILIATE_URL || "https://www.cloudways.com/en/?id=683314",
    active: true,
  },
  eset: {
    id: "eset",
    name: "ESET Endpoint Security & PROTECT",
    category: "Endpoint Protection",
    tagline: "Lightweight EDR & multi-layered ransomware defense",
    description: "Enterprise endpoint detection, disk encryption, and centralized compliance console tailored for lean IT and security teams.",
    benefits: [
      "Supports KDPA §25 technical safeguards & ransomware prevention",
      "Low endpoint resource overhead across Windows, macOS & Linux",
      "Centralized audit telemetry and patch compliance tracking"
    ],
    targetUrl: process.env.ESET_AFFILIATE_URL || "",
    active: Boolean(process.env.ESET_AFFILIATE_URL),
  }
};

/**
 * GET /api/partners
 * Public partner directory for Marketplace, Savings & Blog recommendations.
 */
partnersRouter.get("/api/partners", (_req, res) => {
  const list = Object.values(PARTNER_REGISTRY).map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    tagline: p.tagline,
    description: p.description,
    benefits: p.benefits,
    active: p.active,
    redirectPath: `/go/${p.id}`,
  }));
  res.json(list);
});

/**
 * GET /go/:partnerId
 * Affiliate redirect & attribution tracker
 */
partnersRouter.get("/go/:partnerId", async (req: any, res) => {
  const partnerId = String(req.params.partnerId || "").toLowerCase();
  const src = String(req.query.src || "direct");
  const partner = PARTNER_REGISTRY[partnerId];

  if (!partner || !partner.targetUrl) {
    return res.redirect("/marketplace");
  }

  // Non-blocking audit telemetry
  storage.createInfrastructureLog({
    component: "PartnerAttribution",
    event: "AFFILIATE_CLICK",
    status: "resolved",
    actionTaken: `Partner=${partnerId} source=${src}`
  }).catch(() => {});

  return res.redirect(302, partner.targetUrl);
});

export default partnersRouter;
