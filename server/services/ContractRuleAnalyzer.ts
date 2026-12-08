/**
 * Deterministic Contract & Clause Rule Analyzer
 *
 * Provides zero-token statutory compliance, SLA, date extraction, risk scoring,
 * and clause comparison when external LLM APIs are rate-limited or offline.
 */

export interface ContractRuleAnalysisResult {
  vendorName: string;
  productService: string;
  category: string;
  annualCost: number;
  riskScore: number;
  complianceGrade: "A" | "B" | "C" | "D";
  extractedDates: Record<string, string>;
  slaMetrics: Record<string, string>;
  dataPrivacy: Record<string, string>;
  kdpaFindings: Array<{
    section: string;
    issue: string;
    severity: "critical" | "high" | "medium" | "low";
    recommendation: string;
  }>;
  cbkFindings: Array<{
    section: string;
    issue: string;
    severity: "critical" | "high" | "medium" | "low";
    recommendation: string;
  }>;
  riskFlags: string[];
  keyRisks: Array<{
    title: string;
    category: "Compliance" | "Financial" | "Operational" | "Security" | "Strategic";
    description: string;
    severity: "critical" | "high" | "medium" | "low";
    financialExposure: number;
  }>;
  savingsOpportunities: string[];
  summary: string;
  analysisSource: "deterministic_rules";
}

export class ContractRuleAnalyzer {
  static analyzeContractText(
    text: string,
    hints?: {
      vendorName?: string;
      productService?: string;
      category?: string;
      annualCost?: number;
    }
  ): ContractRuleAnalysisResult {
    const cleanText = (text || "").trim();
    const vendorName = hints?.vendorName || "Enterprise Vendor";
    const productService = hints?.productService || "Software & Security Services";
    const category = hints?.category || "Cloud Infrastructure";

    // Extract annual cost from text if not explicitly provided or 0
    let annualCost = Number(hints?.annualCost || 0);
    if (!annualCost && cleanText) {
      const feeMatch = cleanText.match(/(?:USD|\$|KES|EUR)\s?([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,7})(?:\.\d{2})?/i);
      if (feeMatch) {
        const parsed = Number(feeMatch[1].replace(/,/g, ""));
        if (parsed > 100 && parsed < 50_000_000) annualCost = parsed;
      }
    }
    if (!annualCost) annualCost = 24000;

    // Extract dates / term / notice period
    const dateMatches = cleanText.match(/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})\b/gi) || [];
    const termMatch = cleanText.match(/(\d{1,2})\s*(?:months?|mos\.?|years?)/i);
    const noticeMatch = cleanText.match(/(\d{1,3})\s*(?:days?|calendar days?)\s*(?:prior\s+)?(?:written\s+)?notice/i);
    const hasAutoRenewal = /auto-?renew|automatically\s+renew/i.test(cleanText);

    const extractedDates: Record<string, string> = {
      effectiveDate: dateMatches[0] || "Not explicitly stated in text",
      renewalOrEndDate: dateMatches[1] || "Review schedule section",
      contractTerm: termMatch ? termMatch[0] : "12 Months (Assumed)",
      noticePeriod: noticeMatch ? `${noticeMatch[1]} days` : "Unverified",
      autoRenewal: hasAutoRenewal ? "Detected (Requires 30-90 day opt-out)" : "Not detected",
    };

    // Extract SLA
    const uptimeMatch = cleanText.match(/(99\.\d{1,2}%|99%)/);
    const hasServiceCredits = /service\s+credit|sla\s+credit|rebate/i.test(cleanText);
    const slaMetrics: Record<string, string> = {
      uptimeGuarantee: uptimeMatch ? uptimeMatch[1] : "Not specified in uploaded excerpt",
      serviceCredits: hasServiceCredits ? "Defined in agreement" : "Missing financial SLA remedy",
      incidentSupport: /24\/7|24x7|priority\s*1|p1/i.test(cleanText) ? "24/7 / Priority escalation cited" : "Standard business hours assumed",
    };

    // Statutory & security signal checks
    const hasKdpa = /kenya\s+data\s+protection|kdpa|odpc|data\s+protection\s+act\s*,?\s*2019/i.test(cleanText);
    const hasGdpr = /gdpr|2016\/679|standard\s+contractual\s+clauses|article\s+28/i.test(cleanText);
    const hasBreach72 = /(?:24|48|72)\s*hours?.*?(?:breach|incident|notification)|without\s+undue\s+delay/i.test(cleanText);
    const hasCrossBorder = /cross-?border|transfer\s+outside|adequacy|data\s+locali[sz]ation|s\.?\s*48|section\s+48/i.test(cleanText);
    const hasEncryptionMfa = /encrypt|aes-?256|tls|mfa|multi-?factor|iso\s*27001|soc\s*2/i.test(cleanText);
    const hasCbkAudit = /central\s+bank\s+of\s+kenya|cbk|right\s+to\s+audit|regulatory\s+inspection/i.test(cleanText);
    const hasLiabilityCarveOut = /unlimited\s+liability|super-?cap|carve-?out|indemnif.*data\s+breach/i.test(cleanText);
    const hasPriceCap = /price\s+increase|cpi|cap\s+of\s+\d+%|renewal\s+uplift/i.test(cleanText);

    const dataPrivacy: Record<string, string> = {
      kdpaReference: hasKdpa ? "Referenced" : "Missing explicit KDPA 2019 citation",
      gdprAlignment: hasGdpr ? "Referenced" : "No GDPR Art. 28 reference detected",
      breachWindow: hasBreach72 ? "72h or stricter window detected" : "No strict 24-72h breach SLA found",
      securityControls: hasEncryptionMfa ? "Encryption / ISO / SOC 2 referenced" : "Technical controls unspecified",
      crossBorderSafeguards: hasCrossBorder ? "Transfer clauses present" : "Missing KDPA §48 transfer safeguards",
    };

    const kdpaFindings: ContractRuleAnalysisResult["kdpaFindings"] = [];
    const cbkFindings: ContractRuleAnalysisResult["cbkFindings"] = [];
    const riskFlags: string[] = [];
    const keyRisks: ContractRuleAnalysisResult["keyRisks"] = [];

    if (!hasKdpa) {
      kdpaFindings.push({
        section: "KDPA 2019 §25 & §42",
        issue: "Agreement does not explicitly reference the Kenya Data Protection Act (2019) or statutory Data Processor obligations.",
        severity: "high",
        recommendation: "Add a Data Processing Addendum binding the vendor to KDPA 2019 §25 technical safeguards and §42 processor duties.",
      });
      riskFlags.push("Missing explicit KDPA 2019 statutory governance clause (§25/§42).");
      keyRisks.push({
        title: "Missing KDPA 2019 Processor Addendum",
        category: "Compliance",
        description: "Contract lacks binding reference to the Kenya Data Protection Act 2019, creating ODPC enforcement exposure.",
        severity: "high",
        financialExposure: Math.max(25000, Math.round(annualCost * 0.8)),
      });
    }

    if (!hasBreach72) {
      kdpaFindings.push({
        section: "KDPA 2019 §43",
        issue: "No binding 24–72 hour security incident notification commitment detected for ODPC statutory reporting.",
        severity: "critical",
        recommendation: "Require written vendor notification within 24 hours (and max 72 hours) of any confirmed or suspected personal data breach.",
      });
      riskFlags.push("Breach notification timeline does not guarantee KDPA §43 72-hour ODPC reporting.");
      keyRisks.push({
        title: "Delayed Breach Notification Exposure (KDPA §43)",
        category: "Security",
        description: "Absence of a 24–72 hour incident escalation SLA prevents timely statutory reporting to the ODPC.",
        severity: "critical",
        financialExposure: Math.max(40000, Math.round(annualCost * 1.25)),
      });
    }

    if (!hasCrossBorder) {
      kdpaFindings.push({
        section: "KDPA 2019 §48",
        issue: "Cross-border data transfer safeguards and data residency boundaries are not explicitly restricted.",
        severity: "high",
        recommendation: "Mandate Kenya/approved-adequacy hosting and require prior written approval before any cross-border sub-processor transfer.",
      });
      riskFlags.push("Unrestricted cross-border data transfer provisions (KDPA §48).");
    }

    if (!hasCbkAudit) {
      cbkFindings.push({
        section: "CBK Cybersecurity Guidelines §4.3",
        issue: "Unrestricted right-to-audit for Customer and Central Bank of Kenya examiners is missing or limited.",
        severity: "high",
        recommendation: "Insert an explicit Right to Audit clause covering Vendor security architecture, SOC 2 Type II reports, and regulatory inspection.",
      });
      riskFlags.push("Missing CBK regulatory inspection & third-party audit right.");
      keyRisks.push({
        title: "No Regulatory Audit & Inspection Right (CBK §4.3)",
        category: "Compliance",
        description: "Vendor contract does not grant Customer or statutory regulators (CBK/ODPC) inspection rights over outsourced infrastructure.",
        severity: "high",
        financialExposure: Math.max(20000, Math.round(annualCost * 0.6)),
      });
    }

    if (!hasEncryptionMfa) {
      cbkFindings.push({
        section: "CBK Operational Resilience / ISO 27001 A.8",
        issue: "Technical security baseline (AES-256 encryption, MFA, ISO 27001/SOC 2 maintenance) is not contractually warranted.",
        severity: "medium",
        recommendation: "Mandate AES-256 encryption at rest/TLS 1.3 in transit, enforced MFA, and annual ISO 27001 or SOC 2 Type II attestation.",
      });
      riskFlags.push("Minimum technical safeguards (encryption/MFA/ISO 27001) are not contractually warranted.");
    }

    if (!hasLiabilityCarveOut) {
      riskFlags.push("Limitation of liability lacks explicit carve-out for data breaches and regulatory fines.");
      keyRisks.push({
        title: "Uncapped Data Breach Indemnity Gap",
        category: "Financial",
        description: "Standard vendor liability caps can leave your organization absorbing ODPC penalties or breach response costs above contract value.",
        severity: "high",
        financialExposure: Math.max(35000, Math.round(annualCost * 1.5)),
      });
    }

    if (hasAutoRenewal && !hasPriceCap) {
      riskFlags.push("Auto-renewal clause detected without an explicit renewal price uplift cap.");
      keyRisks.push({
        title: "Unbounded Auto-Renewal Uplift Risk",
        category: "Financial",
        description: "Automatic renewal without a CPI or 3–5% uplift ceiling allows unchecked annual vendor fee increases.",
        severity: "medium",
        financialExposure: Math.round(annualCost * 0.18),
      });
    }

    if (riskFlags.length === 0) {
      riskFlags.push("Core privacy, breach reporting, and audit rights detected; verify renewal notice window before signature.");
      keyRisks.push({
        title: "Periodic Renewal & SLA Verification",
        category: "Operational",
        description: "Core statutory clauses detected; schedule annual SOC 2 review and pre-renewal price benchmarking.",
        severity: "low",
        financialExposure: Math.round(annualCost * 0.1),
      });
    }

    // Compute calibrated riskScore (0-100)
    const rawScore =
      (hasKdpa ? 0 : 18) +
      (hasBreach72 ? 0 : 22) +
      (hasCrossBorder ? 0 : 12) +
      (hasCbkAudit ? 0 : 16) +
      (hasEncryptionMfa ? 0 : 10) +
      (hasLiabilityCarveOut ? 0 : 12) +
      (hasAutoRenewal && !hasPriceCap ? 8 : 0);

    const riskScore = Math.max(12, Math.min(92, rawScore || 18));
    const complianceGrade: "A" | "B" | "C" | "D" =
      riskScore <= 25 ? "A" : riskScore <= 48 ? "B" : riskScore <= 70 ? "C" : "D";

    const savingsOpportunities: string[] = [
      `Benchmark ${category} pricing (${annualCost.toLocaleString()} USD/yr) against peer East African renewals to target 12–20% term discount.`,
      hasAutoRenewal
        ? "Calendar a 90-day pre-renewal opt-out reminder and negotiate a 3% annual price-increase cap."
        : "Negotiate multi-year rate lock or unused-seat true-down clause before next billing cycle.",
    ];
    if (!hasServiceCredits) {
      savingsOpportunities.push("Add tiered SLA service credits (10–25% monthly fee rebate) for uptime below 99.9%.");
    }

    const summary =
      `Deterministic compliance inspection for ${vendorName} (${category}, $${annualCost.toLocaleString()}/yr) produced Grade ${complianceGrade} (Risk Score ${riskScore}/100). ` +
      `${kdpaFindings.length} KDPA gap(s) and ${cbkFindings.length} CBK/security finding(s) were identified from the contract text.`;

    return {
      vendorName,
      productService,
      category,
      annualCost,
      riskScore,
      complianceGrade,
      extractedDates,
      slaMetrics,
      dataPrivacy,
      kdpaFindings,
      cbkFindings,
      riskFlags,
      keyRisks,
      savingsOpportunities,
      summary,
      analysisSource: "deterministic_rules",
    };
  }

  static compareClauses(contractText: string, libraryText: string, category: string) {
    const tokenize = (s: string) =>
      new Set(
        s
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length > 3)
      );

    const contractTokens = tokenize(contractText);
    const libraryTokens = tokenize(libraryText);
    let overlap = 0;
    libraryTokens.forEach((t) => {
      if (contractTokens.has(t)) overlap++;
    });

    const similarityScore = libraryTokens.size > 0
      ? Math.min(98, Math.round((overlap / Math.min(libraryTokens.size, 35)) * 100))
      : 0;

    const missingProvisions: string[] = [];
    if (!/72\s*hour|24\s*hour|breach/i.test(contractText)) missingProvisions.push("Explicit 24–72 hour security incident notification deadline");
    if (!/kdpa|data\s+protection\s+act|gdpr|article\s+28/i.test(contractText)) missingProvisions.push("Statutory data protection regulation citation (KDPA/GDPR)");
    if (!/audit|inspect/i.test(contractText)) missingProvisions.push("Customer & regulator right-to-audit provision");
    if (!/encrypt|mfa|safeguard|iso\s*27001/i.test(contractText)) missingProvisions.push("Mandatory encryption, MFA, and security control warranty");

    const deviationSeverity =
      similarityScore >= 75 && missingProvisions.length === 0
        ? "minor"
        : similarityScore >= 50
        ? "moderate"
        : similarityScore >= 25
        ? "major"
        : "critical";

    return {
      isPresent: contractText.trim().length > 20,
      similarityScore,
      deviationSeverity,
      riskImplications:
        missingProvisions.length > 0
          ? `Provided ${category} clause omits ${missingProvisions.length} protective statutory control(s), exposing the controller to regulatory enforcement and uncompensated breach risk.`
          : `Clause aligns closely with baseline ${category} standards; minor wording tightening recommended.`,
      missingProvisions,
      suggestedImprovements: `Align the clause with Costloci Standard Language for ${category}: ${libraryText}`,
      complianceImpact: "Addresses KDPA 2019 (§25, §43, §48), CBK Cybersecurity Guidelines §4.3, and GDPR Art. 28.",
      source: "deterministic_rules",
    };
  }

  static generateClause(params: {
    category: string;
    standards: string[];
    requirements: string;
    risks: string[];
    tone: string;
  }) {
    const standardsStr = params.standards?.length ? params.standards.join(", ") : "KDPA 2019, CBK Guidelines, GDPR";
    const toneNote =
      params.tone === "client-favorable"
        ? "strict liability carve-outs and 24-hour notification SLAs favoring the Customer"
        : params.tone === "vendor-favorable"
        ? "commercially reasonable operational thresholds"
        : "balanced mutual protections";

    const clauseText =
      `${params.category.toUpperCase()} CLAUSE (${standardsStr})\n\n` +
      `1. Compliance & Safeguards: The Service Provider shall maintain administrative, technical, and physical safeguards aligned with ${standardsStr}, including AES-256 encryption at rest, TLS 1.3 in transit, and enforced multi-factor authentication.\n` +
      `2. Incident Notification: Vendor shall notify Customer in writing within twenty-four (24) hours (and no later than 72 hours) upon confirming or reasonably suspecting any Personal Data Breach.\n` +
      `3. Specific Operational Requirements: ${params.requirements || "Sub-processors require prior written consent and identical flow-down data protection obligations."}\n` +
      `4. Audit & Verification: Customer and applicable statutory authorities retain the right to audit compliance annually upon reasonable written notice.`;

    return {
      clauseText,
      keyProvisions: [
        `Full compliance binding under ${standardsStr}`,
        "Mandatory 24–72 hour security incident notification",
        "Encryption, MFA, and sub-processor flow-down obligations",
        "Customer and regulatory inspection rights",
      ],
      risksMitigated: params.risks?.length ? params.risks : ["Regulatory non-compliance", "Delayed breach reporting", "Data residency drift"],
      implementationNotes: `Drafted in ${params.tone || "balanced"} posture (${toneNote}). Review notice period and liability cap cross-references in the Master Services Agreement before execution.`,
      optionalVariations: [
        {
          tone: "Client-Strict (Financial/Regulated)",
          text: "Vendor shall indemnify Customer for 100% of statutory fines and forensic response costs resulting from Vendor's breach of this Clause, without application of the general liability cap.",
        },
        {
          tone: "Balanced Commercial",
          text: "Data protection indemnification shall be subject to an enhanced super-cap equal to 2x annual fees paid under this Agreement.",
        },
      ],
      source: "deterministic_rules",
    };
  }
}
