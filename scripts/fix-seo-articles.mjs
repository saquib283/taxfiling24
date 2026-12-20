/**
 * Safe one-time SEO cleanup script for live DB articles & footer setting.
 *
 * Usage (on VPS inside /var/www/taxfiling24):
 *   node scripts/fix-seo-articles.mjs            # dry-run preview (default, makes NO writes)
 *   node scripts/fix-seo-articles.mjs --apply    # apply changes to MySQL
 */
import { PrismaClient } from "@prisma/client";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

const ARTICLE_METADATA_OVERRIDES = {
  "complete-guide-itr-filing-2025-26": {
    metaTitle: "ITR Filing Guide FY 2025-26 | TaxFiling24",
    metaDescription:
      "File your FY 2025-26 Income Tax Return accurately. Review Form 16, 26AS, AIS/TIS checklists, regime rules, and key ITR filing deadlines in India.",
  },
  "gst-compliance-checklist-small-business": {
    metaTitle: "GST Compliance Checklist for SMEs | TaxFiling24",
    metaDescription:
      "Monthly GST compliance checklist for Indian startups and SMEs covering GSTR-1, GSTR-3B, GSTR-2B reconciliation, and ITC checks to avoid late fees.",
  },
  "pvt-ltd-vs-llp-india-comparison": {
    metaTitle: "Pvt Ltd vs LLP in India | TaxFiling24",
    metaDescription:
      "Compare Private Limited Company vs LLP in India on funding eligibility, compliance burden, taxation, and liability before registering your entity.",
  },
  "private-limited-company-incorporation-in-india": {
    metaTitle: "Private Limited Company Incorporation India",
    metaDescription:
      "Step-by-step guide to registering a Private Limited Company in India via SPICe+, including DSC, DIN, MOA/AOA, PAN/TAN, and post-incorporation steps.",
  },
  "taxfiling24-daily-tax-regulatory-briefing-26-november-2026": {
    metaTitle: "Daily Tax & Regulatory Briefing - 26 Nov 2026",
    metaDescription:
      "CA Desk priorities for 26 Nov 2026: GST cancellation SOPs, TP/3CEB ALP tolerance updates, SEBI KRA changes, RBI liquidity, and key court orders.",
  },
  "today-s-key-due-date-30-november": {
    metaTitle: "Key Tax & Regulatory Due Dates - 30 Nov 2026",
    metaDescription:
      "Track the 30 November 2026 statutory filing deadlines, RBI and Supreme Court updates, and compliance action items for Indian taxpayers and CAs.",
  },
};

const BARE_URL_LABELS = {
  "https://www.rbi.org.in/": "Reserve Bank of India (RBI)",
  "https://www.rbi.org.in": "Reserve Bank of India (RBI)",
  "https://www.sci.gov.in/": "Supreme Court of India",
  "https://www.sci.gov.in": "Supreme Court of India",
  "https://www.sebi.gov.in/": "SEBI Official Portal",
  "https://www.sebi.gov.in": "SEBI Official Portal",
};

function cleanArticleContent(html) {
  let updated = html;

  // Strip ?utm_source=chatgpt.com and &utm_source=chatgpt.com tracking parameters
  updated = updated
    .replace(/([?&])utm_source=chatgpt\.com&/gi, "$1")
    .replace(/[?&]utm_source=chatgpt\.com(?=["'#\s]|$)/gi, "");

  // Replace bare-URL anchor text with descriptive labels
  updated = updated.replace(
    /<a(\s+[^>]*href="([^"]+)"[^>]*)>([^<]+)<\/a>/gi,
    (full, attrs, href, text) => {
      const trimmed = text.trim();
      const label = BARE_URL_LABELS[trimmed];
      if (label) {
        return `<a${attrs}>${label}</a>`;
      }
      if (/^https?:\/\//i.test(trimmed) && href.includes("sci.gov.in")) {
        return `<a${attrs}>Supreme Court of India</a>`;
      }
      return full;
    }
  );

  return updated;
}

async function main() {
  console.log(apply ? "APPLY MODE: writing updates to DB" : "DRY-RUN MODE: no changes will be written");

  const articles = await prisma.article.findMany({
    select: { id: true, slug: true, metaTitle: true, metaDescription: true, content: true },
  });

  for (const article of articles) {
    const data = {};
    const override = ARTICLE_METADATA_OVERRIDES[article.slug];

    if (override) {
      if (article.metaTitle !== override.metaTitle) {
        data.metaTitle = override.metaTitle;
      }
      if (article.metaDescription !== override.metaDescription) {
        data.metaDescription = override.metaDescription;
      }
    }

    const cleanedContent = cleanArticleContent(article.content || "");
    if (cleanedContent !== article.content) {
      data.content = cleanedContent;
    }

    if (Object.keys(data).length > 0) {
      console.log(`Article [${article.slug}]: updating ${Object.keys(data).join(", ")}`);
      if (apply) {
        await prisma.article.update({ where: { id: article.id }, data });
      }
    }
  }

  // Clean dead developerUrl and ensure /refund is in managed global.footer if saved in DB
  const contentKeys = await prisma.setting.findMany({
    where: { key: { in: ["PAGE_CONTENT_GLOBAL", "page_content_global"] } },
  });

  for (const row of contentKeys) {
    try {
      const parsed = JSON.parse(row.value);
      let changed = false;
      const sections = Array.isArray(parsed) ? parsed : parsed?.sections;
      if (Array.isArray(sections)) {
        for (const section of sections) {
          if (section?.type === "global.footer" && section?.data) {
            if (typeof section.data.developerUrl === "string" && section.data.developerUrl.includes("mdrehansaquib.in")) {
              section.data.developerUrl = "";
              changed = true;
            }
            if (Array.isArray(section.data.legalLinks)) {
              const hasRefund = section.data.legalLinks.some(
                (l) => (l?.href || "").replace(/\/+$/, "") === "/refund"
              );
              if (!hasRefund) {
                section.data.legalLinks.push({
                  id: "legal-link-refund",
                  label: "Refund Policy",
                  href: "/refund",
                  isVisible: true,
                });
                changed = true;
              }
            }
          }
        }
      }
      if (changed) {
        console.log(`Setting [${row.key}]: cleaned developerUrl and/or added /refund link`);
        if (apply) {
          await prisma.setting.update({
            where: { key: row.key },
            data: { value: JSON.stringify(parsed) },
          });
        }
      }
    } catch {
      console.warn(`Skipping non-JSON setting [${row.key}]`);
    }
  }

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
