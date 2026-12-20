import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, Landmark, ReceiptText } from "lucide-react";
import PageHero from "@/components/layout/PageHero";
import JsonLd, {
  breadcrumbSchema,
  collectionPageSchema,
  itemListSchema,
} from "@/components/seo/JsonLd";
import { getSettings } from "@/lib/settings";
import { absoluteUrl, buildPageMetadataFromSettings } from "@/lib/seo";

const TOOL_ITEMS = [
  {
    badge: "TY 2026-27 · Income-tax Act, 2025",
    description:
      "Compare Old vs. New Tax Regime across Tax Year 2026-27, FY 2025-26, and FY 2024-25 with Sec 87A/156 rebate, marginal relief, surcharge caps, HRA, capital gains, and CA-ready PDF/Excel reports.",
    href: "/tools/tax-calculator",
    icon: Landmark,
    title: "Income Tax Calculator",
  },
  {
    badge: "GST 2.0 · 56th Council & Rule 88A",
    description:
      "Calculate inclusive or exclusive GST across 0%, 3%, 5%, 18%, and 40% slabs, build multi-item Tax Invoices or Composition Bills of Supply, and compute Rule 88A ITC offset & Cess.",
    href: "/tools/gst-calculator",
    icon: ReceiptText,
    title: "GST & Invoice Calculator",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return buildPageMetadataFromSettings(settings, "tools", {
    description:
      "Free Indian Income Tax Calculator (Tax Year 2026-27 & FY 2025-26) and GST 2.0 Calculator with Rule 88A ITC, Composition Bill of Supply, and printable PDF/Excel statements.",
    keywords: [
      "income tax calculator 2026-27",
      "Income-tax Act 2025 calculator",
      "GST 2.0 calculator India",
      "Rule 88A ITC calculator",
      "tax tools India",
    ],
    path: "/tools",
    title: "Tax & Compliance Calculators",
  });
}

export default function ToolsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] pb-20">
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", url: absoluteUrl("/") },
            { name: "Tools", url: absoluteUrl("/tools") },
          ]),
          collectionPageSchema({
            description:
              "Free tax and GST calculators from TaxFiling24 for faster financial planning and compliance checks.",
            name: "Tax & Compliance Tools",
            url: absoluteUrl("/tools"),
          }),
          itemListSchema(
            TOOL_ITEMS.map((tool) => ({
              name: tool.title,
              url: absoluteUrl(tool.href),
            }))
          ),
        ]}
      />

      <PageHero
        title={
          <>
            Tax &amp; Compliance <span className="text-[var(--accent)]">Calculators</span>
          </>
        }
        description="Use our free statutory calculators to estimate income tax liabilities, GST breakdowns, and invoice-level tax impact before you file."
      />

      <section className="container mx-auto px-4 sm:px-6 lg:px-8 pt-12 lg:pt-16">
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
          {TOOL_ITEMS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="group rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-8 shadow-[var(--shadow-sm)] transition-all hover:-translate-y-1 hover:border-[var(--primary-border)] hover:shadow-[var(--shadow-md)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-[var(--radius)] bg-[var(--primary-soft)] text-[var(--primary)] transition-colors group-hover:bg-[var(--primary)] group-hover:text-white">
                    <Icon className="h-7 w-7" />
                  </div>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--bg-muted)] px-3 py-1 text-[11px] font-bold tracking-wide text-[var(--primary)]">
                    {tool.badge}
                  </span>
                </div>
                <h2 className="mt-6 text-2xl font-bold tracking-tight text-[var(--fg)] transition-colors group-hover:text-[var(--primary)]">
                  {tool.title}
                </h2>
                <p className="mt-3 text-sm leading-6 text-[var(--fg-muted)]">{tool.description}</p>
                <div className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
                  Open tool
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
        <div className="mx-auto mt-10 max-w-5xl rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-[var(--shadow-sm)] space-y-5">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--fg)]">
              Which Calculator Should You Use?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              Both utilities are built for Indian statutory rates and run directly in your browser with downloadable PDF and Excel working papers. Use the table below to pick the right tool before filing returns or issuing client invoices.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wider text-[var(--fg-muted)]">
                  <th className="py-3 pr-4 font-bold">Tool</th>
                  <th className="py-3 pr-4 font-bold">Best For</th>
                  <th className="py-3 font-bold">Statutory Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-[var(--fg-muted)]">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-[var(--fg)]">Income Tax Calculator</td>
                  <td className="py-3 pr-4">Salaried individuals, freelancers, and business owners comparing Old vs. New regime tax, HRA, capital gains, and advance tax.</td>
                  <td className="py-3">Tax Year 2026-27 (Income-tax Act, 2025), FY 2025-26 &amp; FY 2024-25</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-[var(--fg)]">GST &amp; Invoice Calculator</td>
                  <td className="py-3 pr-4">Businesses estimating GST-inclusive/exclusive prices, HSN/SAC tax invoices, Rule 88A ITC set-off, RCM, and Composition Bills of Supply.</td>
                  <td className="py-3">GST 2.0 (56th GST Council slabs: 0%, 3%, 5%, 18%, 40%)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-[var(--fg-muted)] pt-2 border-t border-[var(--border)]">
            Note: Calculator outputs are planning estimates, not formal tax advice. For audit applicability, notice replies, or complex capital gains,{" "}
            <Link href="/book" className="font-semibold text-[var(--primary)] hover:underline">
              book a 1-on-1 CA consultation
            </Link>{" "}
            or explore our{" "}
            <Link href="/services/taxation-gst-compliance-management" className="font-semibold text-[var(--primary)] hover:underline">
              Taxation &amp; GST Compliance services
            </Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
