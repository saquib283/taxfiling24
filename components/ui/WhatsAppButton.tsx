"use client";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";

export default function WhatsAppButton({
  message,
  className = "",
  whatsappUrl,
  label = "Chat with CA on WhatsApp",
}: {
  message?: string;
  className?: string;
  whatsappUrl: string;
  label?: string;
}) {
  const href = message ? `${whatsappUrl}?text=${encodeURIComponent(message)}` : whatsappUrl;

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-3 font-medium text-white shadow-md hover:bg-[#20bd5a] transition-all ${className}`}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {label}
    </motion.a>
  );
}
