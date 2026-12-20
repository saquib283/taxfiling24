export const dynamic = "force-dynamic";

import GSTCalculator from "@/components/sections/GSTCalculator";
import Link from "next/link";
import type { Metadata } from "next";
import JsonLd, {
  breadcrumbSchema,
  webPageSchema,
} from "@/components/seo/JsonLd";
import { findManagedSection, getManagedPageSections } from "@/lib/managed-pages";
import { getSettings } from "@/lib/settings";
import { absoluteUrl, buildPageMetadataFromSettings } from "@/lib/seo";

type ManagedPresetItem = {
  hsn?: string;
  desc?: string;
  rate?: string;
  category?: string;
  isVisible?: boolean;
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return buildPageMetadataFromSettings(settings, "gst_calculator", {
    description:
      "Free GST 2.0 Calculator for India (56th GST Council slabs: 0%, 3%, 5%, 18%, 40%). Compute exclusive/inclusive GST, HSN/SAC invoices, Rule 88A ITC offset, RCM, and Composition Bills of Supply.",
    keywords: [
      "GST 2.0 calculator India",
      "56th GST Council slabs calculator",
      "HSN SAC GST invoice calculator",
      "Rule 88A ITC utilization calculator",
      "GST composition bill of supply",
    ],
    path: "/tools/gst-calculator",
    title: "GST 2.0 Calculator & Invoice Builder",
  });
}

export default async function GSTCalculatorPage() {
  const settings = await getSettings();
  const sections = getManagedPageSections("gstCalculator", settings);

  return (
    <div className="bg-[var(--bg)] min-h-screen pb-16 lg:pb-24 pt-0">
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", url: absoluteUrl("/") },
            { name: "Tools", url: absoluteUrl("/tools") },
            { name: "GST Calculator", url: absoluteUrl("/tools/gst-calculator") },
          ]),
          webPageSchema({
            name: "GST 2.0 Calculator & Invoice Builder",
            description:
              "Free GST 2.0 online calculator with HSN/SAC lookup, Rule 88A ITC offset, Reverse Charge, and Section 10 Composition Bill of Supply.",
            url: absoluteUrl("/tools/gst-calculator"),
          }),
        ]}
      />
      <GSTCalculator
        content={{
          hero: findManagedSection<Record<string, unknown>>(sections, "gst.hero")?.data as Record<string, string> | undefined,
          controls: findManagedSection<Record<string, unknown>>(sections, "gst.controls")?.data as Record<string, string> | undefined,
          entry: findManagedSection<Record<string, unknown>>(sections, "gst.entry")?.data as Record<string, string> | undefined,
          compliance: findManagedSection<Record<string, unknown>>(sections, "gst.compliance")?.data as Record<string, string> | undefined,
          entries: findManagedSection<Record<string, unknown>>(sections, "gst.entries")?.data as Record<string, string> | undefined,
          summary: findManagedSection<Record<string, unknown>>(sections, "gst.summary")?.data as Record<string, string> | undefined,
          goodsPresets: (findManagedSection<Record<string, unknown>>(sections, "gst.goods-presets")?.data
            ?.items as ManagedPresetItem[]) || undefined,
          servicePresets: (findManagedSection<Record<string, unknown>>(sections, "gst.service-presets")?.data
            ?.items as ManagedPresetItem[]) || undefined,
        }}
      />

      <section className="container mx-auto mt-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-[var(--shadow-sm)] space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--fg)]">
              GST 2.0 Calculation Guide &amp; Quick Reference
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              Use this calculator to prepare GST-inclusive or GST-exclusive estimates under India&apos;s updated 56th GST Council rate slabs (0%, 3%, 5%, 18%, and 40%), split intra-state supplies into CGST + SGST or inter-state supplies into IGST, and export itemized PDF or Excel drafts before filing GSTR-1 and GSTR-3B.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg-muted)] p-5 space-y-2">
              <h3 className="text-sm font-bold text-[var(--fg)]">Exclusive vs. Inclusive GST Formulas</h3>
              <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                For <strong>GST-exclusive</strong> pricing, add tax on top: GST = Base Price × Rate / 100, and Total = Base Price + GST. For <strong>GST-inclusive</strong> pricing, back out tax from the MRP: Base Price = Total × 100 / (100 + Rate), and GST = Total − Base Price.
              </p>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg-muted)] p-5 space-y-2">
              <h3 className="text-sm font-bold text-[var(--fg)]">Rule 88A ITC Set-Off &amp; Special Modes</h3>
              <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                Under Rule 88A of the CGST Rules, IGST credit must be exhausted against IGST first, then CGST/SGST in any order before using CGST or SGST credits. Switch modes for Reverse Charge Mechanism (RCM) liabilities or Section 10 Composition Bills of Supply (no tax charged on invoice).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border)] text-xs font-semibold">
            <Link href="/services/taxation-gst-compliance-management" className="text-[var(--primary)] hover:underline">
              GST Filing &amp; Compliance Services →
            </Link>
            <Link href="/tools/tax-calculator" className="text-[var(--primary)] hover:underline">
              Income Tax Calculator (TY 2026-27) →
            </Link>
            <Link href="/book" className="text-[var(--primary)] hover:underline">
              Book a CA Review →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
