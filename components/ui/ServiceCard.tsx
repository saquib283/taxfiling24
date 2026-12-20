"use client";

import { motion } from "framer-motion";
import { ArrowRight, LucideIcon, MessageCircle } from "lucide-react";
import Link from "next/link";

interface ServiceCardProps {
  title: string;
  href: string;
  icon: LucideIcon;
  ctaLabel?: string;
  whatsappUrl?: string;
}

export default function ServiceCard({
  title,
  href,
  icon: Icon,
  ctaLabel = "Explore Service",
  whatsappUrl,
}: ServiceCardProps) {
  const contactHref = whatsappUrl
    ? `${whatsappUrl}?text=${encodeURIComponent(`Hi, I'm interested in: ${title}`)}`
    : undefined;

  return (
    <motion.div
      className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-card)] transition-all duration-300 hover:border-[var(--primary-border)] hover:shadow-[var(--shadow-md)]"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
    >
      {/* Top accent bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-[var(--primary)] transition-transform duration-500 group-hover:scale-x-100" />

      <div className="flex flex-col flex-1 p-7 sm:p-8">
        <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-muted)] text-[var(--primary)] transition-all duration-300 group-hover:bg-[var(--primary)] group-hover:text-white group-hover:border-[var(--primary)]">
          <Icon className="h-5 w-5" strokeWidth={2} />
        </div>

        <h3 className="mb-auto text-[1.05rem] font-semibold leading-snug tracking-tight text-[var(--fg)] group-hover:text-[var(--primary)] transition-colors duration-300">
          {title}
        </h3>

        <div className="mt-6 flex items-center justify-between gap-4 pt-5 border-t border-[var(--border)]">
          <Link
            href={href}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--fg)] group-hover:text-[var(--primary)] transition-colors"
          >
            {ctaLabel}
          </Link>

          <div className="flex items-center gap-2">
            {contactHref ? (
              <a
                href={contactHref}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#25D366]/8 text-[#25D366] transition-all hover:bg-[#25D366] hover:text-white"
                title="WhatsApp"
                aria-label={`Chat on WhatsApp about ${title}`}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
            <Link
              href={href}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--fg-muted)] transition-all duration-300 group-hover:bg-[var(--primary)] group-hover:text-white"
              aria-label={`View ${title}`}
            >
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
