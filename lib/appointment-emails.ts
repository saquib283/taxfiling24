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

type EmailTone = "navy" | "emerald" | "amber" | "crimson";

interface TonePalette {
  badgeBg: string;
  badgeBorder: string;
  badgeDot: string;
  badgeText: string;
}

const TONE_PALETTES: Record<EmailTone, TonePalette> = {
  emerald: {
    badgeBg: "#ECFDF5",
    badgeBorder: "#A7F3D0",
    badgeDot: "#059669",
    badgeText: "#065F46",
  },
  amber: {
    badgeBg: "#FFFBEB",
    badgeBorder: "#FDE68A",
    badgeDot: "#D97706",
    badgeText: "#92400E",
  },
  navy: {
    badgeBg: "#F1F5F9",
    badgeBorder: "#CBD5E1",
    badgeDot: "#0A2540",
    badgeText: "#0A2540",
  },
  crimson: {
    badgeBg: "#FEF2F2",
    badgeBorder: "#FECACA",
    badgeDot: "#DC2626",
    badgeText: "#991B1B",
  },
};

const DEFAULT_SITE_URL = "https://taxfiling24.com";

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

function formatTimezoneShort(tz?: string): string {
  if (!tz) return "IST";
  const trimmed = tz.trim();
  if (trimmed === "Asia/Kolkata" || trimmed === "Asia/Calcutta") return "IST";
  return trimmed;
}

function renderPrimaryButton(href: string, label: string, bgColor = "#0A2540"): string {
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 8px;">
      <tr>
        <td align="center" bgcolor="${bgColor}" style="background-color:${bgColor};border-radius:8px;">
          <a href="${safeHref}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:8px;letter-spacing:0.01em;">
            ${safeLabel} &rarr;
          </a>
        </td>
      </tr>
    </table>
  `;
}

function renderScheduleCard(
  context: AppointmentEmailContext,
  options?: { isCancelled?: boolean }
): string {
  const isCancelled = Boolean(options?.isCancelled);
  const tzShort = formatTimezoneShort(context.timezoneLabel);
  const formatLabel = getMeetingTypeLabel(context.locationType || "VIDEO");
  const durationLabel =
    context.durationMinutes && context.durationMinutes > 0
      ? `${context.durationMinutes} min`
      : null;

  const borderColor = isCancelled ? "#FECACA" : "#E2E8F0";
  const topBg = isCancelled ? "#FEF2F2" : "#F8FAFC";
  const valueStyle = isCancelled
    ? "color:#64748B;text-decoration:line-through;"
    : "color:#0A2540;";

  const detailRows: Array<{ label: string; valueHtml: string }> = [
    {
      label: "Service",
      valueHtml: `<span style="font-weight:700;color:#0F172A;">${escapeHtml(context.serviceName)}</span>`,
    },
    {
      label: "Session Mode",
      valueHtml: `<span style="font-weight:600;color:#1E293B;">${escapeHtml(formatLabel)}</span>`,
    },
  ];

  if (durationLabel) {
    detailRows.push({
      label: "Duration",
      valueHtml: `<span style="font-weight:600;color:#1E293B;">${escapeHtml(durationLabel)}</span>`,
    });
  }

  if (context.locationLabel) {
    detailRows.push({
      label: "Details",
      valueHtml: `<span style="color:#334155;">${escapeHtml(context.locationLabel)}</span>`,
    });
  }

  if (context.bookingReference) {
    detailRows.push({
      label: "Reference ID",
      valueHtml: `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:13px;font-weight:700;color:#0A2540;letter-spacing:0.03em;">${escapeHtml(context.bookingReference)}</span>`,
    });
  }

  const rowsHtml = detailRows
    .map(
      (row, idx) => `
      <tr>
        <td style="padding:10px 0;width:36%;font-size:13px;font-weight:500;color:#64748B;vertical-align:top;${idx > 0 ? "border-top:1px solid #F1F5F9;" : ""}">
          ${row.label}
        </td>
        <td align="right" style="padding:10px 0;font-size:13px;line-height:1.5;vertical-align:top;${idx > 0 ? "border-top:1px solid #F1F5F9;" : ""}">
          ${row.valueHtml}
        </td>
      </tr>
    `
    )
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;border:1px solid ${borderColor};border-radius:10px;border-collapse:separate;overflow:hidden;background-color:#FFFFFF;">
      <!-- Highlighted Date & Time Strip -->
      <tr>
        <td bgcolor="${topBg}" style="background-color:${topBg};padding:16px 20px;border-bottom:1px solid ${borderColor};">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td width="50%" style="vertical-align:top;padding-right:12px;">
                <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748B;margin-bottom:4px;">
                  ${isCancelled ? "Previous Date" : "Scheduled Date"}
                </div>
                <div style="font-size:15px;font-weight:700;line-height:1.35;${valueStyle}">
                  ${escapeHtml(context.dateLabel)}
                </div>
              </td>
              <td width="50%" style="vertical-align:top;padding-left:12px;border-left:1px solid ${borderColor};">
                <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748B;margin-bottom:4px;">
                  ${isCancelled ? "Previous Time" : "Scheduled Time"}
                </div>
                <div style="font-size:15px;font-weight:700;line-height:1.35;${valueStyle}">
                  ${escapeHtml(context.timeLabel)} <span style="font-size:12px;font-weight:600;color:#64748B;">(${escapeHtml(tzShort)})</span>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <!-- Structured Metadata Rows -->
      <tr>
        <td style="padding:8px 20px 10px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
            ${rowsHtml}
          </table>
        </td>
      </tr>
    </table>
  `;
}

function renderPrepChecklist(): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 0;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;">
      <tr>
        <td style="padding:14px 18px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0A2540;margin-bottom:6px;">
            Preparation Note
          </div>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#475569;">
            To make the most of your consultation, please keep relevant PAN, GSTIN, recent notices, or prior filings handy and join 2&ndash;3 minutes ahead of schedule.
          </p>
        </td>
      </tr>
    </table>
  `;
}

function renderShell(params: {
  badgeLabel: string;
  bodyHtml: string;
  context: AppointmentEmailContext;
  intro: string;
  isCancelled?: boolean;
  preheader: string;
  title: string;
  tone: EmailTone;
}): string {
  const { badgeLabel, bodyHtml, context, intro, isCancelled, preheader, title, tone } = params;
  const palette = TONE_PALETTES[tone];
  const siteUrl = getSafeSiteUrl(context.siteUrl);

  const supportParts: string[] = [];
  if (context.supportEmail) {
    const safeEmail = escapeHtml(context.supportEmail);
    supportParts.push(
      `<a href="mailto:${safeEmail}" style="color:#0A2540;text-decoration:none;font-weight:600;">${safeEmail}</a>`
    );
  }
  if (context.supportPhone) {
    const cleanPhone = context.supportPhone.replace(/[^\d+]/g, "");
    const safePhone = escapeHtml(context.supportPhone);
    supportParts.push(
      `<a href="tel:${escapeHtml(cleanPhone)}" style="color:#0A2540;text-decoration:none;font-weight:600;">${safePhone}</a>`
    );
  }
  const supportHtml =
    supportParts.length > 0
      ? supportParts.join(' &nbsp;&middot;&nbsp; ')
      : `<a href="${escapeHtml(siteUrl)}/contact" style="color:#0A2540;text-decoration:none;font-weight:600;">taxfiling24.com/contact</a>`;

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(title)}</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #F1F5F9; }
    @media only screen and (max-width: 620px) {
      .tf-shell { width: 100% !important; }
      .tf-pad { padding: 24px 20px !important; }
      .tf-head-pad { padding: 20px !important; }
      .tf-foot-pad { padding: 20px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;color:#0F172A;">
  <!-- Hidden Inbox Preheader -->
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F1F5F9;opacity:0;">
    ${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F1F5F9" style="background-color:#F1F5F9;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" class="tf-shell" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;border-collapse:separate;overflow:hidden;">

          <!-- Executive Navy Letterhead + Heritage Gold Accent Rule -->
          <tr>
            <td class="tf-head-pad" bgcolor="#0A2540" style="background-color:#0A2540;padding:24px 32px;border-bottom:3px solid #D4AF37;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <a href="${escapeHtml(siteUrl)}" target="_blank" style="text-decoration:none;">
                      <span style="font-size:21px;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;line-height:1;">TaxFiling<span style="color:#D4AF37;">24</span></span>
                    </a>
                    <div style="margin-top:4px;font-size:11px;font-weight:500;letter-spacing:0.06em;text-transform:uppercase;color:#CBD5E1;">
                      CA, CS &amp; Corporate Advisory Desk
                    </div>
                  </td>
                  ${
                    context.bookingReference
                      ? `
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:5px 10px;background-color:#133457;border:1px solid #234971;border-radius:6px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;font-weight:700;color:#F8FAFC;letter-spacing:0.04em;">
                      ${escapeHtml(context.bookingReference)}
                    </span>
                  </td>`
                      : ""
                  }
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td class="tf-pad" style="padding:32px 32px 28px;background-color:#FFFFFF;">
              <!-- Semantic Status Pill -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;">
                <tr>
                  <td bgcolor="${palette.badgeBg}" style="background-color:${palette.badgeBg};border:1px solid ${palette.badgeBorder};border-radius:999px;padding:4px 12px;">
                    <span style="font-size:10px;line-height:1;color:${palette.badgeDot};vertical-align:middle;margin-right:6px;">&#9679;</span><span style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${palette.badgeText};vertical-align:middle;">${escapeHtml(badgeLabel)}</span>
                  </td>
                </tr>
              </table>

              <!-- Email Title & Subtitle -->
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;line-height:1.28;letter-spacing:-0.02em;color:#0A2540;">
                ${escapeHtml(title)}
              </h1>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">
                ${escapeHtml(intro)}
              </p>

              <!-- Hairline Divider -->
              <div style="height:1px;background-color:#E2E8F0;margin:0 0 24px;font-size:1px;line-height:1px;">&nbsp;</div>

              <!-- Template-Specific Body -->
              ${bodyHtml}

              <!-- Structured Appointment Overview -->
              ${renderScheduleCard(context, { isCancelled })}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="tf-foot-pad" bgcolor="#F8FAFC" style="background-color:#F8FAFC;padding:22px 32px;border-top:1px solid #E2E8F0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                <tr>
                  <td style="padding-bottom:14px;font-size:12px;line-height:1.6;color:#475569;">
                    <div style="font-weight:700;color:#0A2540;margin-bottom:4px;">Need to make changes or have a question?</div>
                    <div>Reply directly to this email or contact our advisory desk: ${supportHtml}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:14px;border-top:1px solid #E2E8F0;font-size:11px;line-height:1.6;color:#94A3B8;">
                    <div>
                      <strong style="color:#64748B;">TaxFiling24 Advisory Services</strong> &middot; E-244/G, Shaheen Bagh, Okhla, New Delhi 110025
                    </div>
                    <div style="margin-top:2px;">
                      This is an automated consultation update regarding your appointment with TaxFiling24.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

function buildPlainTextFooter(context: AppointmentEmailContext): string {
  const tzShort = formatTimezoneShort(context.timezoneLabel);
  const formatLabel = getMeetingTypeLabel(context.locationType || "VIDEO");
  const lines = [
    "--- Appointment Details ---",
    `Service: ${context.serviceName}`,
    `Date: ${context.dateLabel}`,
    `Time: ${context.timeLabel} (${tzShort})`,
    `Mode: ${formatLabel}`,
  ];
  if (context.durationMinutes && context.durationMinutes > 0) {
    lines.push(`Duration: ${context.durationMinutes} min`);
  }
  if (context.locationLabel) {
    lines.push(`Details: ${context.locationLabel}`);
  }
  if (context.bookingReference) {
    lines.push(`Reference ID: ${context.bookingReference}`);
  }
  lines.push("");
  const support = [context.supportEmail, context.supportPhone].filter(Boolean).join(" | ");
  lines.push(support ? `Advisory Desk: ${support}` : "TaxFiling24 Advisory Services");
  return lines.join("\n");
}

export function buildBookingReceivedEmail(
  context: AppointmentEmailContext
): RenderedAppointmentEmail {
  const safeName = escapeHtml(context.clientName);
  const safeMsg = context.message
    ? escapeHtml(context.message).replace(/\n/g, "<br />")
    : "";
  const tzShort = formatTimezoneShort(context.timezoneLabel);

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#0F172A;">
      Dear <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:#334155;">
      Thank you for requesting a consultation with <strong>TaxFiling24</strong>. Our advisory desk has received your preferred slot and is assigning the right specialist for your matter. You will receive a confirmation email along with joining details shortly.
    </p>
    ${
      safeMsg
        ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;background-color:#F8FAFC;border:1px solid #E2E8F0;border-left:3px solid #D4AF37;border-radius:6px;">
        <tr>
          <td style="padding:14px 16px;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0A2540;margin-bottom:4px;">
              Your Requirement Summary
            </div>
            <div style="font-size:13px;line-height:1.6;color:#475569;">${safeMsg}</div>
          </td>
        </tr>
      </table>
    `
        : ""
    }
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 4px;">
      <tr>
        <td style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#64748B;padding-bottom:8px;">
          What Happens Next
        </td>
      </tr>
      <tr>
        <td style="font-size:13px;line-height:1.7;color:#334155;">
          <strong style="color:#0A2540;">1. Slot Verification</strong> &mdash; Our desk reviews advisor availability for your requested slot.<br />
          <strong style="color:#0A2540;">2. Confirmation &amp; Link</strong> &mdash; Once confirmed, you receive your direct joining link and reference.<br />
          <strong style="color:#0A2540;">3. Focused Session</strong> &mdash; Connect directly with a qualified CA, CS, or legal specialist.
        </td>
      </tr>
    </table>
  `;

  return {
    html: renderShell({
      badgeLabel: "Request Received",
      bodyHtml,
      context,
      intro: "We have logged your requested slot and our advisory desk will confirm it shortly.",
      preheader: `Request received for ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      title: "Your Consultation Request Is Received",
      tone: "amber",
    }),
    subject: `Booking Request Received: ${context.serviceName}${context.bookingReference ? ` (${context.bookingReference})` : ""}`,
    text: [
      `Dear ${context.clientName},`,
      "",
      `Thank you for requesting a consultation with TaxFiling24 for ${context.serviceName}. Our advisory desk has received your slot request and will confirm it shortly.`,
      context.message ? `\nYour Requirement:\n${context.message}` : null,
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
  const safeLink = getSafeLink(context.meetingLink);
  const tzShort = formatTimezoneShort(context.timezoneLabel);

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#0F172A;">
      Dear <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#334155;">
      Your consultation for <strong>${safeService}</strong> is officially confirmed with the TaxFiling24 advisory desk. Please retain this email for your schedule and joining details.
    </p>
    ${
      safeLink
        ? `
      ${renderPrimaryButton(safeLink, "Join Consultation Room")}
      <p style="margin:6px 0 4px;font-size:12px;line-height:1.5;color:#64748B;word-break:break-all;">
        Direct link: <a href="${escapeHtml(safeLink)}" target="_blank" style="color:#0A2540;text-decoration:underline;">${escapeHtml(safeLink)}</a>
      </p>
    `
        : ""
    }
    ${renderPrepChecklist()}
  `;

  return {
    html: renderShell({
      badgeLabel: "Confirmed",
      bodyHtml,
      context,
      intro: "Your consultation slot is reserved with our specialist advisory team.",
      preheader: `Confirmed: ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      title: "Your Consultation Is Confirmed",
      tone: "emerald",
    }),
    subject: `Appointment Confirmed: ${context.serviceName} on ${context.dateLabel}`,
    text: [
      `Dear ${context.clientName},`,
      "",
      `Your consultation with TaxFiling24 for ${context.serviceName} is confirmed for ${context.dateLabel} at ${context.timeLabel} (${tzShort}).`,
      safeLink ? `\nJoin Meeting Link: ${safeLink}` : null,
      "\nPlease keep relevant PAN, GSTIN, notices, or prior filings handy for the session.",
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

  const timingText = context.reminderOffsetMinutes
    ? ` starting in approximately <strong>${escapeHtml(reminderLabel)}</strong>`
    : "";

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#0F172A;">
      Dear <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#334155;">
      This is a courtesy reminder for your upcoming <strong>${safeService}</strong> consultation${timingText}. Our advisor will be ready for you at the scheduled time below.
    </p>
    ${
      safeLink
        ? `
      ${renderPrimaryButton(safeLink, "Join Consultation Room")}
      <p style="margin:6px 0 4px;font-size:12px;line-height:1.5;color:#64748B;word-break:break-all;">
        Direct link: <a href="${escapeHtml(safeLink)}" target="_blank" style="color:#0A2540;text-decoration:underline;">${escapeHtml(safeLink)}</a>
      </p>
    `
        : ""
    }
    ${renderPrepChecklist()}
  `;

  return {
    html: renderShell({
      badgeLabel: "Upcoming Reminder",
      bodyHtml,
      context,
      intro: "A timely reminder so your consultation begins smoothly and right on schedule.",
      preheader: `Reminder: ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      title: "Upcoming Consultation Reminder",
      tone: "amber",
    }),
    subject: `Reminder: ${context.serviceName} at ${context.timeLabel} (${context.dateLabel})`,
    text: [
      `Dear ${context.clientName},`,
      "",
      `Friendly reminder: Your ${context.serviceName} consultation with TaxFiling24 is scheduled for ${context.dateLabel} at ${context.timeLabel} (${tzShort}).`,
      safeLink ? `\nJoin Meeting Link: ${safeLink}` : null,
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

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#0F172A;">
      Dear <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#334155;">
      Your direct meeting access for the upcoming <strong>${safeService}</strong> session is ready. Use the button below to join the consultation room at your scheduled slot.
    </p>
    ${
      safeLink
        ? `
      ${renderPrimaryButton(safeLink, "Open Meeting Room")}
      <p style="margin:8px 0 0;font-size:12px;line-height:1.5;color:#64748B;word-break:break-all;">
        If the button does not open, copy this link into your browser:<br />
        <a href="${escapeHtml(safeLink)}" target="_blank" style="color:#0A2540;text-decoration:underline;">${escapeHtml(safeLink)}</a>
      </p>
    `
        : `<p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#475569;">Your assigned specialist will share the live joining link shortly before your consultation begins.</p>`
    }
  `;

  return {
    html: renderShell({
      badgeLabel: "Meeting Link Ready",
      bodyHtml,
      context,
      intro: "Your secure consultation joining link is ready for the scheduled session.",
      preheader: `Meeting link ready for ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      title: "Your Consultation Meeting Link",
      tone: "navy",
    }),
    subject: `Meeting Link: ${context.serviceName} (${context.timeLabel}, ${context.dateLabel})`,
    text: [
      `Dear ${context.clientName},`,
      "",
      `Your meeting link for ${context.serviceName} on ${context.dateLabel} at ${context.timeLabel} (${tzShort}) is ready:`,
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

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#0F172A;">
      Dear <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#334155;">
      Your <strong>${safeService}</strong> consultation has been moved to a new date and time. Please note the updated schedule below and discard any earlier calendar entry.
    </p>
    ${
      safeLink
        ? `
      ${renderPrimaryButton(safeLink, "Open Updated Meeting Link")}
      <p style="margin:6px 0 4px;font-size:12px;line-height:1.5;color:#64748B;word-break:break-all;">
        Direct link: <a href="${escapeHtml(safeLink)}" target="_blank" style="color:#0A2540;text-decoration:underline;">${escapeHtml(safeLink)}</a>
      </p>
    `
        : ""
    }
  `;

  return {
    html: renderShell({
      badgeLabel: "Schedule Updated",
      bodyHtml,
      context,
      intro: "Your consultation has been moved to the updated date and time below.",
      preheader: `Rescheduled: ${context.serviceName} is now on ${context.dateLabel} at ${context.timeLabel} ${tzShort}.`,
      title: "Consultation Rescheduled",
      tone: "navy",
    }),
    subject: `Appointment Rescheduled: ${context.serviceName} on ${context.dateLabel}`,
    text: [
      `Dear ${context.clientName},`,
      "",
      `Your ${context.serviceName} consultation with TaxFiling24 has been rescheduled to ${context.dateLabel} at ${context.timeLabel} (${tzShort}).`,
      safeLink ? `\nMeeting Link: ${safeLink}` : null,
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
  const safeDate = escapeHtml(context.dateLabel);
  const safeTime = escapeHtml(context.timeLabel);
  const safeReason = context.reason
    ? escapeHtml(context.reason).replace(/\n/g, "<br />")
    : "";
  const bookUrl = `${getSafeSiteUrl(context.siteUrl)}/book`;

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#0F172A;">
      Dear <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#334155;">
      Your <strong>${safeService}</strong> consultation previously scheduled for <strong>${safeDate} at ${safeTime}</strong> has been cancelled and removed from our schedule.
    </p>
    ${
      safeReason
        ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;background-color:#FEF2F2;border:1px solid #FECACA;border-left:3px solid #DC2626;border-radius:6px;">
        <tr>
          <td style="padding:14px 16px;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#991B1B;margin-bottom:4px;">
              Cancellation Note
            </div>
            <div style="font-size:13px;line-height:1.6;color:#7F1D1D;">${safeReason}</div>
          </td>
        </tr>
      </table>
    `
        : ""
    }
    <p style="margin:14px 0 0;font-size:14px;line-height:1.7;color:#475569;">
      Whenever you are ready to book a fresh slot, you can pick a new time directly on our booking desk or reply to this email for assistance.
    </p>
    ${renderPrimaryButton(bookUrl, "Book a New Consultation")}
  `;

  return {
    html: renderShell({
      badgeLabel: "Cancelled",
      bodyHtml,
      context,
      intro: "This notice confirms that your scheduled consultation slot has been cancelled.",
      isCancelled: true,
      preheader: `Cancelled: ${context.serviceName} (${context.dateLabel} at ${context.timeLabel}). Rebook anytime at taxfiling24.com/book.`,
      title: "Consultation Cancelled",
      tone: "crimson",
    }),
    subject: `Appointment Cancelled: ${context.serviceName}${context.bookingReference ? ` (${context.bookingReference})` : ""}`,
    text: [
      `Dear ${context.clientName},`,
      "",
      `Your ${context.serviceName} consultation previously scheduled for ${context.dateLabel} at ${context.timeLabel} has been cancelled.`,
      context.reason ? `\nReason: ${context.reason}` : null,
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
