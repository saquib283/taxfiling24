import { formatTimeLabel, getMeetingTypeLabel, isSafeHttpUrl } from "@/lib/booking";

export interface AppointmentEmailContext {
  bookingReference?: string | null;
  clientName: string;
  dateLabel: string;
  durationMinutes?: number | null;
  locationLabel?: string | null;
  locationType?: string | null;
  meetingLink?: string | null;
  message?: string | null;
  reminderOffsetMinutes?: number | null;
  serviceName: string;
  siteUrl?: string | null;
  statusLabel?: string;
  supportEmail?: string;
  supportPhone?: string;
  timeLabel: string;
  timezoneLabel?: string;
}

export interface RenderedAppointmentEmail {
  html: string;
  subject: string;
  text: string;
}

interface DetailRow {
  label: string;
  muted?: boolean;
  mono?: boolean;
  toneColor?: string;
  value: string;
  preserveBreaks?: boolean;
}

const DEFAULT_SITE_URL = "https://taxfiling24.com";
const PUBLIC_BRAND_LOGO_URL = "https://taxfiling24.com/brand-logo.png";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSafeLink(link?: string | null): string | null {
  if (!link || !link.trim()) return null;
  const trimmed = link.trim();
  return isSafeHttpUrl(trimmed) ? trimmed : null;
}

function getSafeSiteUrl(url?: string | null): string {
  const cleaned = getSafeLink(url);
  return (cleaned || DEFAULT_SITE_URL).replace(/\/+$/, "");
}

function getBrandLogoUrl(siteUrl: string): string {
  if (/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/i.test(siteUrl)) {
    return PUBLIC_BRAND_LOGO_URL;
  }
  return `${siteUrl}/brand-logo.png`;
}

function formatTimezoneShort(tz?: string): string {
  if (!tz) return "IST";
  const trimmed = tz.trim();
  if (trimmed === "Asia/Kolkata" || trimmed === "Asia/Calcutta") return "IST";
  return trimmed;
}

function formatTimeWithMeta(context: AppointmentEmailContext): string {
  const tzShort = formatTimezoneShort(context.timezoneLabel);
  const duration =
    context.durationMinutes && context.durationMinutes > 0
      ? ` · ${context.durationMinutes} min`
      : "";
  return `${context.timeLabel} ${tzShort}${duration}`;
}

function renderActionButton(href: string, label: string, showDirectLink = true): string {
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 ${showDirectLink ? "10px" : "24px"};">
      <tr>
        <td align="center" bgcolor="#0A2540" style="background-color:#0A2540;border-radius:6px;">
          <a href="${safeHref}" target="_blank" style="display:inline-block;padding:11px 22px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;line-height:1.25;color:#FFFFFF;text-decoration:none;border-radius:6px;">
            ${safeLabel}
          </a>
        </td>
      </tr>
    </table>
    ${
      showDirectLink
        ? `<p style="margin:0 0 24px;font-size:12px;line-height:1.5;color:#6B7280;word-break:break-all;">Or copy this link: <a href="${safeHref}" target="_blank" style="color:#374151;text-decoration:underline;">${safeHref}</a></p>`
        : ""
    }
  `;
}

function renderLedger(rows: DetailRow[]): string {
  const rowsHtml = rows
    .map((row, idx) => {
      const valueText = row.preserveBreaks
        ? escapeHtml(row.value).replace(/\n/g, "<br />")
        : escapeHtml(row.value);
      const color = row.toneColor || (row.muted ? "#6B7280" : "#111827");
      const weight = row.toneColor ? "600" : row.muted ? "400" : "500";
      const decoration = row.muted ? "text-decoration:line-through;" : "";
      const fontFamily = row.mono
        ? "font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:13px;"
        : "font-size:14px;";
      const borderTop = idx > 0 ? "border-top:1px solid #F3F4F6;" : "";

      return `
        <tr>
          <td width="132" style="width:132px;padding:11px 16px 11px 0;font-size:13px;font-weight:400;line-height:1.5;color:#6B7280;vertical-align:top;${borderTop}">
            ${escapeHtml(row.label)}
          </td>
          <td style="padding:11px 0;${fontFamily}font-weight:${weight};line-height:1.5;color:${color};vertical-align:top;font-variant-numeric:tabular-nums;${decoration}${borderTop}">
            ${valueText}
          </td>
        </tr>
      `;
    })
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;border-top:1px solid #E5E7EB;border-bottom:1px solid #E5E7EB;border-collapse:collapse;">
      ${rowsHtml}
    </table>
  `;
}

function renderStationery(params: {
  actionHtml?: string;
  closingNote?: string;
  context: AppointmentEmailContext;
  heading: string;
  leadHtml: string;
  preheader: string;
  rows: DetailRow[];
}): string {
  const { actionHtml = "", closingNote, context, heading, leadHtml, preheader, rows } = params;
  const siteUrl = getSafeSiteUrl(context.siteUrl);
  const logoUrl = getBrandLogoUrl(siteUrl);

  const contactBits: string[] = [];
  if (context.supportPhone) {
    const cleanPhone = context.supportPhone.replace(/[^\d+]/g, "");
    contactBits.push(
      `<a href="tel:${escapeHtml(cleanPhone)}" style="color:#111827;text-decoration:none;font-weight:500;">${escapeHtml(context.supportPhone)}</a>`
    );
  }
  if (context.supportEmail) {
    const safeEmail = escapeHtml(context.supportEmail);
    contactBits.push(
      `<a href="mailto:${safeEmail}" style="color:#111827;text-decoration:none;font-weight:500;">${safeEmail}</a>`
    );
  }

  const helpLine =
    contactBits.length > 0
      ? `Questions or schedule changes? Reply directly to this email or reach us at ${contactBits.join(" · ")}.`
      : `Questions or schedule changes? Simply reply to this email and our team will assist you.`;

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(heading)}</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #FFFFFF; }
    @media only screen and (max-width: 600px) {
      .tf-wrap { padding: 20px 16px 32px !important; }
      .tf-ref { display: block !important; text-align: left !important; padding-top: 8px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;color:#111827;">
  <!-- Hidden Inbox Preheader -->
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#FFFFFF;opacity:0;">
    ${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="background-color:#FFFFFF;">
    <tr>
      <td align="center" class="tf-wrap" style="padding:32px 24px 48px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;border-collapse:collapse;">

          <!-- Quiet Firm Letterhead -->
          <tr>
            <td style="padding:0 0 20px;border-bottom:1px solid #E5E7EB;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <a href="${escapeHtml(siteUrl)}" target="_blank" style="text-decoration:none;color:#0A2540;font-size:18px;font-weight:700;letter-spacing:-0.02em;">
                      <img src="${escapeHtml(logoUrl)}" alt="TaxFiling24" height="30" style="display:block;height:30px;width:auto;max-width:170px;border:0;font-size:18px;font-weight:700;color:#0A2540;" />
                    </a>
                  </td>
                  ${
                    context.bookingReference
                      ? `
                  <td align="right" class="tf-ref" style="vertical-align:middle;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;color:#6B7280;letter-spacing:0.01em;">
                    ${escapeHtml(context.bookingReference)}
                  </td>`
                      : ""
                  }
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Correspondence Body -->
          <tr>
            <td style="padding:28px 0 0;">
              <h1 style="margin:0 0 18px;font-size:22px;font-weight:700;line-height:1.3;letter-spacing:-0.02em;color:#0A2540;">
                ${escapeHtml(heading)}
              </h1>

              ${leadHtml}

              ${actionHtml}

              ${renderLedger(rows)}

              ${
                closingNote
                  ? `<p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#4B5563;">${closingNote}</p>`
                  : ""
              }

              <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#374151;">
                ${helpLine}
              </p>

              <p style="margin:0;font-size:14px;line-height:1.65;color:#111827;">
                Warm regards,<br />
                <span style="font-weight:600;color:#0A2540;">TaxFiling24 Advisory Team</span>
              </p>
            </td>
          </tr>

          <!-- Minimal Colophon -->
          <tr>
            <td style="padding:28px 0 0;">
              <div style="border-top:1px solid #E5E7EB;padding-top:16px;font-size:12px;line-height:1.6;color:#6B7280;">
                TaxFiling24 Advisory Services &middot; E-244/G, Shaheen Bagh, Okhla, New Delhi 110025<br />
                <a href="${escapeHtml(siteUrl)}" target="_blank" style="color:#6B7280;text-decoration:none;">taxfiling24.com</a>
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

function buildStandardRows(
  context: AppointmentEmailContext,
  options?: {
    dateLabelKey?: string;
    extraRows?: DetailRow[];
    isCancelled?: boolean;
    statusRow?: { label: string; toneColor: string };
    timeLabelKey?: string;
  }
): DetailRow[] {
  const rows: DetailRow[] = [];

  if (options?.statusRow) {
    rows.push({
      label: "Status",
      toneColor: options.statusRow.toneColor,
      value: options.statusRow.label,
    });
  }

  rows.push(
    {
      label: options?.dateLabelKey || "Date",
      muted: options?.isCancelled,
      value: context.dateLabel,
    },
    {
      label: options?.timeLabelKey || "Time",
      muted: options?.isCancelled,
      value: formatTimeWithMeta(context),
    },
    {
      label: "Service",
      value: context.serviceName,
    },
    {
      label: "Format",
      value: getMeetingTypeLabel(context.locationType || "VIDEO"),
    }
  );

  if (context.locationLabel && !options?.isCancelled) {
    rows.push({
      label: "Location",
      value: context.locationLabel,
    });
  }

  if (options?.extraRows) {
    rows.push(...options.extraRows);
  }

  if (context.bookingReference) {
    rows.push({
      label: "Reference",
      mono: true,
      value: context.bookingReference,
    });
  }

  return rows;
}

function buildPlainTextFooter(context: AppointmentEmailContext): string {
  const formatLabel = getMeetingTypeLabel(context.locationType || "VIDEO");
  const lines = [
    `Date: ${context.dateLabel}`,
    `Time: ${formatTimeWithMeta(context)}`,
    `Service: ${context.serviceName}`,
    `Format: ${formatLabel}`,
  ];
  if (context.locationLabel) {
    lines.push(`Location: ${context.locationLabel}`);
  }
  if (context.bookingReference) {
    lines.push(`Reference: ${context.bookingReference}`);
  }
  lines.push("");
  const support = [context.supportPhone, context.supportEmail].filter(Boolean).join(" | ");
  lines.push("Warm regards,");
  lines.push("TaxFiling24 Advisory Team");
  if (support) {
    lines.push(support);
  }
  return lines.join("\n");
}

export function buildBookingReceivedEmail(
  context: AppointmentEmailContext
): RenderedAppointmentEmail {
  const safeName = escapeHtml(context.clientName);
  const safeService = escapeHtml(context.serviceName);
  const tzShort = formatTimezoneShort(context.timezoneLabel);

  const extraRows: DetailRow[] = [];
  if (context.message?.trim()) {
    extraRows.push({
      label: "Your note",
      preserveBreaks: true,
      value: context.message.trim(),
    });
  }

  return {
    html: renderStationery({
      context,
      heading: "Consultation request received",
      leadHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#111827;">Hi ${safeName},</p>
        <p style="margin:0;font-size:15px;line-height:1.65;color:#374151;">
          We&rsquo;ve received your consultation request for <strong style="font-weight:600;color:#111827;">${safeService}</strong> and are confirming advisor availability. You&rsquo;ll receive a confirmation email with joining details once your slot is locked in.
        </p>
      `,
      preheader: `Request received for ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      rows: buildStandardRows(context, {
        extraRows,
        statusRow: { label: "Pending confirmation", toneColor: "#B45309" },
      }),
    }),
    subject: `Booking Request Received: ${context.serviceName}${context.bookingReference ? ` (${context.bookingReference})` : ""}`,
    text: [
      `Hi ${context.clientName},`,
      "",
      `We've received your consultation request for ${context.serviceName} and are confirming advisor availability. You'll receive a confirmation email with joining details once your slot is locked in.`,
      context.message?.trim() ? `\nYour note:\n${context.message.trim()}` : null,
      "",
      buildPlainTextFooter(context),
    ]
      .filter((line): line is string => line !== null)
      .join("\n"),
  };
}

export function buildAppointmentConfirmationEmail(
  context: AppointmentEmailContext
): RenderedAppointmentEmail {
  const safeName = escapeHtml(context.clientName);
  const safeService = escapeHtml(context.serviceName);
  const safeDate = escapeHtml(context.dateLabel);
  const safeTime = escapeHtml(context.timeLabel);
  const safeLink = getSafeLink(context.meetingLink);
  const tzShort = formatTimezoneShort(context.timezoneLabel);

  return {
    html: renderStationery({
      actionHtml: safeLink ? renderActionButton(safeLink, "Join meeting") : "",
      closingNote:
        "Please keep any relevant PAN, GSTIN, notices, or prior filings ready so our advisor can make the most of your session.",
      context,
      heading: "Your consultation is confirmed",
      leadHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#111827;">Hi ${safeName},</p>
        <p style="margin:0;font-size:15px;line-height:1.65;color:#374151;">
          Your <strong style="font-weight:600;color:#111827;">${safeService}</strong> consultation is confirmed for ${safeDate} at ${safeTime} ${escapeHtml(tzShort)}.
        </p>
      `,
      preheader: `Confirmed: ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      rows: buildStandardRows(context, {
        statusRow: { label: "Confirmed", toneColor: "#047857" },
      }),
    }),
    subject: `Appointment Confirmed: ${context.serviceName} on ${context.dateLabel}`,
    text: [
      `Hi ${context.clientName},`,
      "",
      `Your ${context.serviceName} consultation is confirmed for ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      safeLink ? `\nJoin meeting: ${safeLink}` : null,
      "\nPlease keep any relevant PAN, GSTIN, notices, or prior filings ready for the session.",
      "",
      buildPlainTextFooter(context),
    ]
      .filter((line): line is string => line !== null)
      .join("\n"),
  };
}

export function buildAppointmentReminderEmail(
  context: AppointmentEmailContext
): RenderedAppointmentEmail {
  const safeName = escapeHtml(context.clientName);
  const safeService = escapeHtml(context.serviceName);
  const safeLink = getSafeLink(context.meetingLink);
  const tzShort = formatTimezoneShort(context.timezoneLabel);

  const reminderLabel =
    context.reminderOffsetMinutes && context.reminderOffsetMinutes >= 60
      ? `${Math.round(context.reminderOffsetMinutes / 60)} hour${context.reminderOffsetMinutes >= 120 ? "s" : ""}`
      : `${context.reminderOffsetMinutes || 0} minutes`;

  const timingCopy = context.reminderOffsetMinutes
    ? `starts in about <strong style="font-weight:600;color:#111827;">${escapeHtml(reminderLabel)}</strong>.`
    : `is coming up on ${escapeHtml(context.dateLabel)} at ${escapeHtml(context.timeLabel)} ${escapeHtml(tzShort)}.`;

  return {
    html: renderStationery({
      actionHtml: safeLink ? renderActionButton(safeLink, "Join meeting") : "",
      closingNote:
        "Please join 2&ndash;3 minutes early and keep relevant documents or filings handy.",
      context,
      heading: "Upcoming consultation reminder",
      leadHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#111827;">Hi ${safeName},</p>
        <p style="margin:0;font-size:15px;line-height:1.65;color:#374151;">
          A quick reminder that your <strong style="font-weight:600;color:#111827;">${safeService}</strong> consultation ${timingCopy}
        </p>
      `,
      preheader: `Reminder: ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      rows: buildStandardRows(context),
    }),
    subject: `Reminder: ${context.serviceName} at ${context.timeLabel} (${context.dateLabel})`,
    text: [
      `Hi ${context.clientName},`,
      "",
      `A quick reminder that your ${context.serviceName} consultation is scheduled for ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      safeLink ? `\nJoin meeting: ${safeLink}` : null,
      "",
      buildPlainTextFooter(context),
    ]
      .filter((line): line is string => line !== null)
      .join("\n"),
  };
}

export function buildMeetingLinkEmail(
  context: AppointmentEmailContext
): RenderedAppointmentEmail {
  const safeName = escapeHtml(context.clientName);
  const safeService = escapeHtml(context.serviceName);
  const safeLink = getSafeLink(context.meetingLink);
  const tzShort = formatTimezoneShort(context.timezoneLabel);

  return {
    html: renderStationery({
      actionHtml: safeLink ? renderActionButton(safeLink, "Join meeting") : "",
      context,
      heading: "Your meeting link is ready",
      leadHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#111827;">Hi ${safeName},</p>
        <p style="margin:0;font-size:15px;line-height:1.65;color:#374151;">
          ${
            safeLink
              ? `Use the link below to join your <strong style="font-weight:600;color:#111827;">${safeService}</strong> consultation at ${escapeHtml(context.timeLabel)} ${escapeHtml(tzShort)} on ${escapeHtml(context.dateLabel)}.`
              : `Your advisor will share the live meeting link shortly before your <strong style="font-weight:600;color:#111827;">${safeService}</strong> consultation begins.`
          }
        </p>
      `,
      preheader: `Meeting link for ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      rows: buildStandardRows(context),
    }),
    subject: `Meeting Link: ${context.serviceName} (${context.timeLabel}, ${context.dateLabel})`,
    text: [
      `Hi ${context.clientName},`,
      "",
      `Your meeting link for ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}:`,
      safeLink || "Our advisor will share the link right before your scheduled slot.",
      "",
      buildPlainTextFooter(context),
    ].join("\n"),
  };
}

export function buildAppointmentRescheduledEmail(
  context: AppointmentEmailContext
): RenderedAppointmentEmail {
  const safeName = escapeHtml(context.clientName);
  const safeService = escapeHtml(context.serviceName);
  const safeLink = getSafeLink(context.meetingLink);
  const tzShort = formatTimezoneShort(context.timezoneLabel);

  return {
    html: renderStationery({
      actionHtml: safeLink ? renderActionButton(safeLink, "Join meeting") : "",
      context,
      heading: "Your consultation has been rescheduled",
      leadHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#111827;">Hi ${safeName},</p>
        <p style="margin:0;font-size:15px;line-height:1.65;color:#374151;">
          Your <strong style="font-weight:600;color:#111827;">${safeService}</strong> consultation has been moved to ${escapeHtml(context.dateLabel)} at ${escapeHtml(context.timeLabel)} ${escapeHtml(tzShort)}. Please update your calendar with the new time below.
        </p>
      `,
      preheader: `Rescheduled: ${context.serviceName} is now on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      rows: buildStandardRows(context, {
        dateLabelKey: "New date",
        statusRow: { label: "Rescheduled", toneColor: "#0A2540" },
        timeLabelKey: "New time",
      }),
    }),
    subject: `Appointment Rescheduled: ${context.serviceName} on ${context.dateLabel}`,
    text: [
      `Hi ${context.clientName},`,
      "",
      `Your ${context.serviceName} consultation has been rescheduled to ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      safeLink ? `\nJoin meeting: ${safeLink}` : null,
      "",
      buildPlainTextFooter(context),
    ]
      .filter((line): line is string => line !== null)
      .join("\n"),
  };
}

export function buildAppointmentCancelledEmail(
  context: AppointmentEmailContext & { reason?: string | null }
): RenderedAppointmentEmail {
  const safeName = escapeHtml(context.clientName);
  const safeService = escapeHtml(context.serviceName);
  const bookUrl = `${getSafeSiteUrl(context.siteUrl)}/book`;

  const extraRows: DetailRow[] = [];
  if (context.reason?.trim()) {
    extraRows.push({
      label: "Reason",
      preserveBreaks: true,
      value: context.reason.trim(),
    });
  }

  return {
    html: renderStationery({
      actionHtml: renderActionButton(bookUrl, "Book a new consultation", false),
      context,
      heading: "Your consultation has been cancelled",
      leadHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#111827;">Hi ${safeName},</p>
        <p style="margin:0;font-size:15px;line-height:1.65;color:#374151;">
          Your <strong style="font-weight:600;color:#111827;">${safeService}</strong> consultation previously scheduled for ${escapeHtml(context.dateLabel)} at ${escapeHtml(context.timeLabel)} has been cancelled. Whenever you&rsquo;re ready, you can book another slot below.
        </p>
      `,
      preheader: `Cancelled: ${context.serviceName} (${context.dateLabel} at ${context.timeLabel}). Rebook anytime at taxfiling24.com/book.`,
      rows: buildStandardRows(context, {
        dateLabelKey: "Previous date",
        extraRows,
        isCancelled: true,
        statusRow: { label: "Cancelled", toneColor: "#B91C1C" },
        timeLabelKey: "Previous time",
      }),
    }),
    subject: `Appointment Cancelled: ${context.serviceName}${context.bookingReference ? ` (${context.bookingReference})` : ""}`,
    text: [
      `Hi ${context.clientName},`,
      "",
      `Your ${context.serviceName} consultation previously scheduled for ${context.dateLabel} at ${context.timeLabel} has been cancelled.`,
      context.reason?.trim() ? `\nReason: ${context.reason.trim()}` : null,
      `\nBook a new consultation anytime: ${bookUrl}`,
      "",
      buildPlainTextFooter(context),
    ]
      .filter((line): line is string => line !== null)
      .join("\n"),
  };
}

export function buildAppointmentEmailContext(input: {
  bookingReference?: string | null;
  clientName: string;
  date: Date | string;
  durationMinutes?: number | null;
  locationLabel?: string | null;
  locationType?: string | null;
  meetingLink?: string | null;
  message?: string | null;
  reminderOffsetMinutes?: number | null;
  serviceName: string;
  siteUrl?: string | null;
  supportEmail?: string;
  supportPhone?: string;
  time: string;
  timezoneLabel?: string;
}): AppointmentEmailContext {
  const date = new Date(input.date);
  let dateLabel = String(input.date);
  if (!Number.isNaN(date.getTime())) {
    try {
      dateLabel = date.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      dateLabel = date.toLocaleDateString();
    }
  }

  return {
    bookingReference: input.bookingReference,
    clientName: input.clientName,
    dateLabel,
    durationMinutes: input.durationMinutes,
    locationLabel: input.locationLabel,
    locationType: input.locationType,
    meetingLink: getSafeLink(input.meetingLink),
    message: input.message,
    reminderOffsetMinutes: input.reminderOffsetMinutes,
    serviceName: input.serviceName,
    siteUrl: input.siteUrl,
    supportEmail: input.supportEmail,
    supportPhone: input.supportPhone,
    timeLabel: input.time.includes(":") ? formatTimeLabel(input.time) : input.time,
    timezoneLabel: input.timezoneLabel || "IST",
  };
}
