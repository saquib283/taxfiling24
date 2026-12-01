import {
  buildAppointmentCancelledEmail,
  buildAppointmentConfirmationEmail,
  buildAppointmentEmailContext,
  buildAppointmentReminderEmail,
  buildAppointmentRescheduledEmail,
  buildBookingReceivedEmail,
  buildMeetingLinkEmail,
} from "@/lib/appointment-emails";
import { type BookingServiceConfig, type BookingSettings } from "@/lib/booking";
import { sendTransactionalEmail } from "@/lib/email-delivery";
import { sendWhatsAppMessage, normalizePhoneNumber } from "@/lib/whatsapp";
import { getSettings } from "@/lib/settings";

import { SITE_URL } from "@/lib/seo";

export type AppointmentNotificationType =
  | "BOOKING_RECEIVED"
  | "CONFIRMATION"
  | "REMINDER"
  | "MEETING_LINK"
  | "RESCHEDULED"
  | "CANCELLED";

export interface AppointmentNotificationAppointment {
  bookingReference?: string | null;
  cancellationReason?: string | null;
  date: Date | string;
  durationMinutes?: number | null;
  email: string;
  phone?: string | null;
  locationLabel?: string | null;
  locationType?: string | null;
  meetingLink?: string | null;
  message?: string | null;
  name: string;
  service?: string | null;
  time: string;
}

export async function sendAppointmentNotification(params: {
  appointment: AppointmentNotificationAppointment;
  reminderOffsetMinutes?: number | null;
  service?: BookingServiceConfig;
  settings?: BookingSettings;
  settingsMap?: Record<string, string>;
  type: AppointmentNotificationType;
}) {
  const settingsMap = params.settingsMap || (await getSettings());
  const serviceName = params.service?.name || params.appointment.service || "Consultation";
  const locationType = params.appointment.locationType || params.service?.meetingType || "VIDEO";
  const locationLabel =
    params.appointment.locationLabel || params.service?.locationLabel || "";
  const durationMinutes =
    params.appointment.durationMinutes ?? params.service?.durationMinutes ?? null;
  const context = buildAppointmentEmailContext({
    bookingReference: params.appointment.bookingReference,
    clientName: params.appointment.name,
    date: params.appointment.date,
    durationMinutes,
    locationLabel,
    locationType,
    meetingLink: params.appointment.meetingLink,
    message: params.appointment.message,
    reminderOffsetMinutes: params.reminderOffsetMinutes,
    serviceName,
    siteUrl: SITE_URL,
    supportEmail: settingsMap.contact_email || settingsMap.EMAIL_FROM_EMAIL,
    supportPhone: settingsMap.contact_phone,
    time: params.appointment.time,
    timezoneLabel: params.settings?.timezone || "Asia/Kolkata",
  });

  let email: { html: string; subject: string; text: string };

  switch (params.type) {
    case "BOOKING_RECEIVED":
      email = buildBookingReceivedEmail(context);
      break;
    case "CONFIRMATION":
      email = buildAppointmentConfirmationEmail(context);
      break;
    case "MEETING_LINK":
      email = buildMeetingLinkEmail(context);
      break;
    case "RESCHEDULED":
      email = buildAppointmentRescheduledEmail(context);
      break;
    case "CANCELLED":
      email = buildAppointmentCancelledEmail({
        ...context,
        reason: params.appointment.cancellationReason,
      });
      break;
    case "REMINDER":
    default:
      email = buildAppointmentReminderEmail(context);
      break;
  }

  // Send WhatsApp notification alongside email only when phone normalizes cleanly (skips "N/A")
  const normalizedPhone = normalizePhoneNumber(params.appointment.phone || "");
  if (normalizedPhone) {
    let waText = "";
    if (params.type === "BOOKING_RECEIVED") {
      waText = `Namaste ${context.clientName}! 🙏\n\nWe have received your consultation request with *TaxFiling24* for *${serviceName}*. Our advisory desk will confirm your slot shortly.\n\n📅 *Requested Date:* ${context.dateLabel}\n⏰ *Requested Time:* ${context.timeLabel}\n🔖 *Reference:* ${context.bookingReference || "TF24-APT"}\n\n*TaxFiling24 Advisory Team*`;
    } else if (params.type === "CONFIRMATION") {
      waText = `Namaste ${context.clientName}! 🙏\n\nYour consultation booking with *TaxFiling24* for *${serviceName}* is confirmed!\n\n📅 *Date:* ${context.dateLabel}\n⏰ *Time:* ${context.timeLabel}\n📍 *Mode:* ${locationLabel || "Online Video Conference"}\n${context.meetingLink ? `🔗 *Meeting Link:* ${context.meetingLink}\n` : ""}🔖 *Booking Reference:* ${context.bookingReference || "TF24-APT"}\n\nWe look forward to speaking with you!\n*TaxFiling24 Advisory Team*`;
    } else if (params.type === "RESCHEDULED") {
      waText = `Namaste ${context.clientName}! 📅\n\nYour consultation with *TaxFiling24* for *${serviceName}* has been rescheduled.\n\n📅 *New Date:* ${context.dateLabel}\n⏰ *New Time:* ${context.timeLabel}\n${context.meetingLink ? `🔗 *Meeting Link:* ${context.meetingLink}\n` : ""}🔖 *Reference:* ${context.bookingReference || "TF24-APT"}\n\n*TaxFiling24 Advisory Team*`;
    } else if (params.type === "MEETING_LINK" && context.meetingLink) {
      waText = `Namaste ${context.clientName}! 🔗\n\nYour meeting link for *${serviceName}* on *${context.dateLabel}* at *${context.timeLabel}* is ready:\n${context.meetingLink}\n\n*TaxFiling24 Advisory Team*`;
    } else if (params.type === "REMINDER") {
      waText = `Namaste ${context.clientName}! ⏰\n\nFriendly reminder: Your consultation with *TaxFiling24* for *${serviceName}* is coming up on *${context.dateLabel}* at *${context.timeLabel}*.\n\n${context.meetingLink ? `🔗 *Join Link:* ${context.meetingLink}\n` : ""}If you need to reschedule or have questions, reply directly to this chat.\n\n*TaxFiling24*`;
    } else if (params.type === "CANCELLED") {
      waText = `Hello ${context.clientName}, your appointment with TaxFiling24 for ${serviceName} on ${context.dateLabel} has been cancelled.${params.appointment.cancellationReason ? ` Reason: ${params.appointment.cancellationReason}` : ""} To book a new slot, visit https://taxfiling24.com/book.`;
    }

    if (waText) {
      sendWhatsAppMessage({
        to: normalizedPhone,
        text: waText,
      }).catch((waErr) =>
        console.warn("[WhatsApp] Appointment notification dispatch skipped/failed:", waErr)
      );
    }
  }

  return sendTransactionalEmail({
    html: email.html,
    subject: email.subject,
    tags: [
      { name: "appointment_email_type", value: params.type.toLowerCase() },
      ...(params.appointment.bookingReference
        ? [{ name: "booking_reference", value: params.appointment.bookingReference }]
        : []),
    ],
    text: email.text,
    to: params.appointment.email,
  });
}
