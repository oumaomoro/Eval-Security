import fs from "fs";
import path from "path";

/**
 * Autonomous Grounded Blog & Social Marketing Publisher for Costloci
 *
 * Rules against hallucinations:
 * - Every external citation URL must belong to VERIFIED_SOURCES_ALLOWLIST.
 * - Statutory numbers/sections are strictly drawn from published regulations (KDPA 2019, CBK Guidelines, GDPR, ISO 27001, NIST CSF).
 * - Automatically updates client/src/data/blog-content.ts, client/public/sitemap.xml,
 *   and marketing/social-posts/<slug>.md.
 *
 * Usage:
 *   npx tsx scripts/auto_publish_blog.ts              # publishes next unpublished grounded topic
 *   npx tsx scripts/auto_publish_blog.ts --sync-all   # publishes all queued grounded topics + syncs sitemap + social posts
 */

interface BlogSource {
  title: string;
  url: string;
  publisher: string;
  description?: string;
}

interface NewPostInput {
  slug: string;
  title: string;
  excerpt: string;
  category: "KDPA Compliance" | "Cyber Insurance" | "Cost Optimization" | "FinTech Governance";
  readTime: string;
  authorName: string;
  authorRole: string;
  tags: string[];
  keyTakeaways: string[];
  sections: Array<{
    heading: string;
    paragraphs: string[];
    callout?: string;
    bulletPoints?: string[];
    clauseExample?: {
      badClause: string;
      goodClause: string;
      explanation: string;
    };
  }>;
  externalSources: BlogSource[];
  leadMagnet: {
    title: string;
    description: string;
    ctaText: string;
    ctaLink: string;
  };
}

export const VERIFIED_SOURCES: Record<string, BlogSource> = {
  odpc: {
    title: "Office of the Data Protection Commissioner (Kenya) — Guidance & Compliance",
    url: "https://www.odpc.go.ke/",
    publisher: "ODPC Kenya",
    description: "Official portal for Kenya Data Protection Act (2019) registration, breach reporting, and processor guidance."
  },
  kenyaLawKdpa: {
    title: "Data Protection Act, No. 24 of 2019 (Laws of Kenya)",
    url: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/2019/TheDataProtectionAct__No24of2019.pdf",
    publisher: "Kenya Law (National Council for Law Reporting)",
    description: "Full statutory text covering Section 25 (principles), Section 42 (processors), Section 43 (breach notification), and Section 48 (cross-border transfers)."
  },
  cbkGuidance: {
    title: "Central Bank of Kenya — Guidance Note on Cybersecurity",
    url: "https://www.centralbank.go.ke/",
    publisher: "Central Bank of Kenya",
    description: "Official regulatory directives for regulated banking and payment service providers on third-party risk and resilience."
  },
  gdprArt28: {
    title: "Regulation (EU) 2016/679 (GDPR) — Article 28: Processor",
    url: "https://gdpr-info.eu/art-28-gdpr/",
    publisher: "GDPR-Info.eu",
    description: "Statutory standard governing controller-processor contracts, written instructions, and sub-processor approvals."
  },
  iso27001: {
    title: "ISO/IEC 27001:2022 Information Security Management Systems",
    url: "https://www.iso.org/standard/27001",
    publisher: "International Organization for Standardization (ISO)",
    description: "Global standard detailing Annex A.5.19–A.5.23 supplier relationship security controls."
  },
  nistCsf: {
    title: "NIST Cybersecurity Framework (CSF) 2.0",
    url: "https://csrc.nist.gov/pubs/cswp/29/the-nist-cybersecurity-framework-csf-20/final",
    publisher: "National Institute of Standards and Technology (NIST)",
    description: "Framework covering Governance (GV) and Cybersecurity Supply Chain Risk Management (GV.SC)."
  },
  enisaSupplyChain: {
    title: "ENISA Supply Chain Cybersecurity Guidance",
    url: "https://www.enisa.europa.eu/publications/threat-landscape-for-supply-chain-attacks",
    publisher: "European Union Agency for Cybersecurity (ENISA)",
    description: "Practical controls for evaluating third-party software and managed security providers."
  }
};

const ALLOWED_SOURCE_URLS = new Set(Object.values(VERIFIED_SOURCES).map((s) => s.url));

const TOPIC_QUEUE: NewPostInput[] = [
  {
    slug: "vendor-security-contract-audit-checklist-cfo-ciso",
    title: "The 12-Point Cybersecurity Vendor Contract Audit Checklist for CFOs & CISOs",
    excerpt: "A practical pre-renewal contract audit framework to stop silent auto-renewal price hikes, close liability gaps, and satisfy KDPA and ISO 27001 controls before signing.",
    category: "Cost Optimization",
    readTime: "8 min read",
    authorName: "Adv. Brian Omwamba",
    authorRole: "Regulatory & Procurement Counsel, Costloci",
    tags: ["Vendor Risk", "SaaS Procurement", "Contract Audit", "Auto-Renewal", "CISO Checklist"],
    keyTakeaways: [
      "Audit renewal notice windows (typically 30–90 days prior to expiry) to prevent unwanted automatic annual lock-ins.",
      "Cap annual renewal price uplifts explicitly in writing or tie adjustments to a published index.",
      "Verify that breach reporting timelines align with statutory 72-hour notification rules (KDPA §43 & GDPR Art. 33).",
      "Eliminate overlapping endpoint, firewall, or cloud monitoring tools discovered across departments."
    ],
    sections: [
      {
        heading: "1. Commercial & Auto-Renewal Traps CFOs Miss",
        paragraphs: [
          "Security and SaaS renewals routinely roll over for another 12 to 36 months when procurement teams miss short notice windows buried in master service agreements. Once locked in, finance loses leverage to right-size unused licenses or benchmark rates.",
          "Before any contract reaches its renewal deadline, extract exact start dates, termination notice days, seat minimums, and price-uplift clauses into a centralized ledger."
        ],
        callout: "Always calendar termination opt-out dates at least 90 days prior to contract expiration so your procurement team has time to run competitive quotes.",
        bulletPoints: [
          "License shelfware: audit active seats vs. contracted seat minimums prior to true-up.",
          "Uplift ceilings: disallow uncapped annual fee increases on multi-year subscriptions.",
          "Co-terming: align regional subsidiary contracts to consolidate volume tiers."
        ]
      },
      {
        heading: "2. Security & Statutory Clauses CISOs Must Enforce",
        paragraphs: [
          "Under ISO/IEC 27001:2022 Annex A.5.20 and the Kenya Data Protection Act 2019, vendor agreements must translate technical assurances into enforceable obligations rather than vague marketing promises.",
          "Check every agreement for breach notification deadlines, encryption/MFA baselines, sub-processor flow-down approval, and termination data-deletion certification."
        ],
        clauseExample: {
          badClause: "This Agreement shall automatically renew for successive one-year terms at Vendor's then-current list price unless cancelled 90 days prior, and Vendor liability is capped at fees paid in the preceding 3 months.",
          goodClause: "Renewal pricing shall not exceed prior-term fees by more than 3% per annum. Vendor shall notify Customer in writing within 24 hours (and no later than 72 hours) of any Personal Data Breach per KDPA 2019 §43, and data breach indemnification shall carry an enhanced super-cap.",
          explanation: "Replaces uncapped renewal inflation with predictable budgeting and aligns incident response duties with statutory notification windows."
        }
      }
    ],
    externalSources: [
      VERIFIED_SOURCES.iso27001,
      VERIFIED_SOURCES.nistCsf,
      VERIFIED_SOURCES.kenyaLawKdpa
    ],
    leadMagnet: {
      title: "Run Your 12-Point Contract Audit in Minutes",
      description: "Upload single or bulk vendor PDFs to Costloci to extract renewal dates, statutory compliance gaps, and licensing savings automatically.",
      ctaText: "Start Free Contract Audit",
      ctaLink: "/contracts"
    }
  },
  {
    slug: "endpoint-security-tco-compliance-guide-kenya",
    title: "Endpoint Protection & Ransomware Readiness: Evaluating Vendor Contracts Under KDPA §25 and CBK Guidelines",
    excerpt: "How security leaders can align EDR/antivirus procurement with Kenya KDPA §25 technical safeguards, CBK outsourcing directives, and total cost of ownership targets.",
    category: "KDPA Compliance",
    readTime: "7 min read",
    authorName: "Costloci Compliance Team",
    authorRole: "Cyber Governance & Procurement Research",
    tags: ["Endpoint Security", "KDPA 2019", "CBK Guidelines", "Ransomware Readiness", "TCO Optimization"],
    keyTakeaways: [
      "Section 25 of KDPA 2019 obligates data controllers and processors to implement appropriate technical measures against unauthorized processing or accidental loss.",
      "Procurement teams often overpay for bundled enterprise suites whose advanced modules sit unconfigured.",
      "Vendor agreements for EDR and endpoint tools must mandate telemetry retention, timely signature updates, and clear incident escalation SLAs."
    ],
    sections: [
      {
        heading: "1. Connecting Endpoint Controls to Statutory Compliance",
        paragraphs: [
          "Regulators evaluate whether reasonable technical safeguards were active before an incident occurs. In practice, that requires verifiable endpoint detection, disk encryption, multi-factor authentication enforcement, and documented patch SLAs.",
          "When reviewing an endpoint security vendor contract, confirm that console logs, threat telemetry retention periods, and sub-processor locations are stated explicitly."
        ],
        callout: "Under KDPA Section 25, technical safeguards must match the sensitivity and volume of personal data processed across employee endpoints and servers."
      },
      {
        heading: "2. Optimizing Endpoint Licensing Without Sacrificing Protection",
        paragraphs: [
          "Many mid-market companies accumulate multiple overlapping endpoint agents after M&A or department-level purchases. Auditing license counts alongside security coverage frequently reveals immediate consolidation opportunities.",
          "Compare total multi-year seat pricing, management console overhead, and regulatory reporting support before locking into a single vendor."
        ],
        clauseExample: {
          badClause: "Vendor provides endpoint software 'as is' without uptime or telemetry retention commitments.",
          goodClause: "Vendor shall maintain 99.9% cloud management console availability, retain security event telemetry for no less than 180 days for regulatory audit inspection, and deliver critical vulnerability patches within 24 hours of release.",
          explanation: "Ensures operational auditability and forensic readiness required by CBK and ISO 27001 incident investigations."
        }
      }
    ],
    externalSources: [
      VERIFIED_SOURCES.odpc,
      VERIFIED_SOURCES.cbkGuidance,
      VERIFIED_SOURCES.enisaSupplyChain
    ],
    leadMagnet: {
      title: "Benchmark Your Endpoint Security Contracts",
      description: "Compare your current antivirus/EDR agreements against regional pricing benchmarks and statutory KDPA requirements.",
      ctaText: "Benchmark Vendor Spend",
      ctaLink: "/benchmarking"
    }
  },
  {
    slug: "cloud-hosting-contract-lock-in-cost-optimization",
    title: "Eliminating Cloud Hosting Lock-In, Surprise Egress Fees, and Cross-Border Compliance Traps",
    excerpt: "A technical and legal guide for CTOs and DPOs reviewing cloud infrastructure contracts under KDPA §48 cross-border rules and GDPR Article 28.",
    category: "FinTech Governance",
    readTime: "8 min read",
    authorName: "Adv. Brian Omwamba",
    authorRole: "Regulatory & Procurement Counsel, Costloci",
    tags: ["Cloud Security", "KDPA Section 48", "Cross-Border Transfers", "Cloud Cost Optimization", "GDPR"],
    keyTakeaways: [
      "Cross-border personal data transfers under KDPA §48 require documented adequacy safeguards or explicit data subject consent.",
      "Unmonitored egress charges, idle compute reservations, and strict 3-year lock-ins erode engineering margins.",
      "Always pair cloud infrastructure SLAs with clear exit assistance and portable data export commitments."
    ],
    sections: [
      {
        heading: "1. Data Residency & Cross-Border Clauses (KDPA §48)",
        paragraphs: [
          "Hosting customer records across international cloud regions triggers cross-border transfer compliance obligations. Under KDPA 2019 Section 48, organizations must demonstrate appropriate data protection safeguards before transferring personal data outside Kenya.",
          "Your cloud hosting contract and Data Processing Addendum should specify exact primary and backup region locations so compliance teams never discover unexpected replication regions during an audit."
        ],
        callout: "Require prior written notice before a cloud provider migrates workloads or sub-processors into new geographic jurisdictions."
      },
      {
        heading: "2. Controlling Cloud Overages and Vendor Exit Costs",
        paragraphs: [
          "Cloud overruns commonly stem from long-term minimum spend commitments paired with hidden data egress and managed support surcharges. Structuring transparent tier pricing and flexible managed cloud hosting options prevents budget shock.",
          "Include an explicit exit-transition clause guaranteeing 60 to 90 days of full data export access in open formats at no punitive surcharge."
        ],
        clauseExample: {
          badClause: "Provider reserves the right to relocate Customer instances across global availability zones at its discretion.",
          goodClause: "Customer Personal Data shall reside exclusively within approved jurisdictions specified in Schedule B. Upon termination, Provider shall grant 60 days of read/export access at standard rates and certify permanent cryptographic deletion upon completion.",
          explanation: "Prevents unauthorized cross-border data drift and protects business continuity during vendor transitions."
        }
      }
    ],
    externalSources: [
      VERIFIED_SOURCES.kenyaLawKdpa,
      VERIFIED_SOURCES.gdprArt28,
      VERIFIED_SOURCES.iso27001
    ],
    leadMagnet: {
      title: "Audit Your Cloud Infrastructure Agreements",
      description: "Detect cross-border data residency gaps, exit lock-in terms, and over-provisioned cloud spend inside Costloci.",
      ctaText: "Analyze Cloud Contracts",
      ctaLink: "/contracts"
    }
  }
];

function validatePostGrounding(post: NewPostInput) {
  for (const src of post.externalSources) {
    if (!ALLOWED_SOURCE_URLS.has(src.url)) {
      throw new Error(`Rejected unverified source URL (anti-hallucination guard): ${src.url}`);
    }
  }
}

export function generateSocialPackForPost(post: NewPostInput): string {
  const articleUrl = `https://costloci.com/blog/${post.slug}`;
  const tagsLine = post.tags.slice(0, 4).map((t) => `#${t.replace(/[^a-zA-Z0-9]/g, "")}`).join(" ");

  return `# Social Media Marketing Pack — ${post.title}

## 1. LinkedIn Post (B2B Leads — CISO / DPO / CFO)
${post.excerpt}

Here are ${post.keyTakeaways.length} actionable takeaways we break down in our latest guide:
${post.keyTakeaways.map((k) => `✅ ${k}`).join("\n")}

👉 Read the full checklist & enforceable clause templates: ${articleUrl}
🚀 Audit your first vendor contract free at https://costloci.com/auth

${tagsLine} #Cybersecurity #ContractManagement #CostOptimization

---

## 2. X (Twitter) Thread
**Tweet 1/4:**
Most teams discover auto-renewal traps and compliance gaps ONLY after a breach or surprise renewal invoice.
Here is what to check before your next vendor contract renews 🧵👇
${articleUrl}

**Tweet 2/4:**
1️⃣ ${post.keyTakeaways[0]}

**Tweet 3/4:**
2️⃣ ${post.keyTakeaways[1] || post.keyTakeaways[0]}
3️⃣ ${post.keyTakeaways[2] || ""}

**Tweet 4/4:**
Stop reviewing 40-page vendor DPAs manually.
Upload single or bulk contracts to Costloci for instant KDPA, CBK, GDPR & cost optimization checks:
👉 https://costloci.com/auth

---

## 3. WhatsApp / Executive Group Share
🔐 *New Costloci Governance Brief:* *${post.title}*
${post.excerpt}
Read full guide + free clause templates: ${articleUrl}
`;
}

function syncSitemapWithRegistry(blogContent: string, sitemapPath: string) {
  const slugs = Array.from(blogContent.matchAll(/slug:\s*"([^"]+)"/g)).map((m) => m[1]);
  const today = new Date().toISOString().split("T")[0];

  const urls = [
    { loc: "https://costloci.com/", changefreq: "daily", priority: "1.0" },
    { loc: "https://costloci.com/auth", changefreq: "monthly", priority: "0.8" },
    { loc: "https://costloci.com/blog", changefreq: "weekly", priority: "0.9" },
    ...slugs.map((s) => ({
      loc: `https://costloci.com/blog/${s}`,
      changefreq: "monthly",
      priority: "0.8"
    }))
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join("\n") +
    `\n</urlset>\n`;

  fs.writeFileSync(sitemapPath, xml, "utf-8");
  console.log(`[BLOG AUTO-PUBLISHER] Synced sitemap.xml (${urls.length} verified URLs).`);
}

export async function publishQueuedPosts(publishAll = false) {
  const blogContentPath = path.resolve(process.cwd(), "client", "src", "data", "blog-content.ts");
  const sitemapPath = path.resolve(process.cwd(), "client", "public", "sitemap.xml");
  const socialDir = path.resolve(process.cwd(), "marketing", "social-posts");
  fs.mkdirSync(socialDir, { recursive: true });

  let content = fs.readFileSync(blogContentPath, "utf-8");
  let publishedCount = 0;

  for (const post of TOPIC_QUEUE) {
    validatePostGrounding(post);

    // Always generate/refresh social pack for marketing
    const socialMd = generateSocialPackForPost(post);
    fs.writeFileSync(path.join(socialDir, `${post.slug}.md`), socialMd, "utf-8");

    if (content.includes(`slug: "${post.slug}"`)) {
      continue;
    }

    const lastIndex = content.lastIndexOf("];");
    if (lastIndex === -1) {
      throw new Error("Could not find end of BLOG_POSTS array in blog-content.ts");
    }

    const beforeEnd = content.slice(0, lastIndex).trimEnd();
    const needsLeadingComma = !beforeEnd.endsWith(",") && !beforeEnd.endsWith("[");
    const prefix = needsLeadingComma ? ",\n" : "\n";
    const dateStr = new Date().toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "numeric" });

    const postSnippet =
      `${prefix}  {\n` +
      `    slug: "${post.slug}",\n` +
      `    title: "${post.title.replace(/"/g, '\\"')}",\n` +
      `    excerpt: "${post.excerpt.replace(/"/g, '\\"')}",\n` +
      `    category: "${post.category}",\n` +
      `    date: "${dateStr}",\n` +
      `    readTime: "${post.readTime}",\n` +
      `    author: {\n` +
      `      name: "${post.authorName}",\n` +
      `      role: "${post.authorRole}"\n` +
      `    },\n` +
      `    featured: false,\n` +
      `    tags: ${JSON.stringify(post.tags)},\n` +
      `    keyTakeaways: ${JSON.stringify(post.keyTakeaways, null, 6).trim()},\n` +
      `    sections: ${JSON.stringify(post.sections, null, 6).trim()},\n` +
      `    externalSources: ${JSON.stringify(post.externalSources, null, 6).trim()},\n` +
      `    leadMagnet: ${JSON.stringify(post.leadMagnet, null, 6).trim()}\n` +
      `  },\n`;

    content = content.slice(0, lastIndex) + postSnippet + content.slice(lastIndex);
    publishedCount++;
    console.log(`[BLOG AUTO-PUBLISHER] Published grounded SEO guide: "${post.title}"`);

    if (!publishAll) break;
  }

  fs.writeFileSync(blogContentPath, content, "utf-8");
  syncSitemapWithRegistry(content, sitemapPath);

  if (publishedCount === 0) {
    console.log("[BLOG AUTO-PUBLISHER] All queued topics already published; sitemap & social packs refreshed.");
  }
}

const syncAllFlag = process.argv.includes("--sync-all");
publishQueuedPosts(syncAllFlag).catch((err) => {
  console.error("[BLOG AUTO-PUBLISHER ERROR]", err);
  process.exit(1);
});
