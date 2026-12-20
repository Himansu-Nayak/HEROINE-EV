import type { EmailTemplateId, RenderedEmailContent } from '../email-types';
import { escapeHtml } from '../email-validators';
import { renderHeroineEmailHtml } from './layout';

type TemplateData = Record<string, string | number | boolean | undefined>;

function str(data: TemplateData, key: string, fallback = ''): string {
  const val = data[key];
  return val === undefined || val === null ? fallback : String(val);
}

function row(label: string, value: string): string {
  return `<tr>
    <td style="padding:6px 0;font-family:'JetBrains Mono',monospace;font-size:12px;color:#8A8A8A;text-transform:uppercase;">${escapeHtml(label)}</td>
    <td align="right" style="padding:6px 0;font-family:'JetBrains Mono',monospace;font-size:13px;color:#FFFFFF;font-weight:600;">${escapeHtml(value)}</td>
  </tr>`;
}

function specBox(rowsHtml: string): string {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;padding:14px 16px;background-color:#0E0E0E;border:1px solid #242424;border-radius:10px;">
    ${rowsHtml}
  </table>`;
}

export const EMAIL_TEMPLATE_IDS: EmailTemplateId[] = [
  'customer-welcome',
  'email-verification-otp',
  'password-reset',
  'test-ride-confirmation',
  'test-ride-reminder',
  'test-ride-cancellation',
  'reservation-confirmation',
  'reservation-status-update',
  'payment-receipt',
  'payment-failure',
  'service-booking-confirmation',
  'service-booking-update',
  'warranty-claim-acknowledgement',
  'roadside-assistance-acknowledgement',
  'support-ticket-acknowledgement',
  'newsletter-confirmation',
  'career-application-acknowledgement',
  'dealer-lead-notification',
  'admin-operational-notification',
  'account-security-alert',
];

export function renderEmailTemplate(
  templateId: EmailTemplateId,
  data: TemplateData,
  siteUrl = 'https://heroineev.com'
): RenderedEmailContent {
  const name = str(data, 'fullName', 'Rider');
  const ref = str(data, 'referenceId', str(data, 'passCode', str(data, 'reservationCode', 'PENDING')));

  switch (templateId) {
    case 'customer-welcome': {
      const subject = 'Welcome to HEROINE-EV — Account Created';
      const text = `Welcome ${name} to HEROINE-EV. Explore Pulse S, Apex GT, and Veloce Urban at ${siteUrl}/vehicles.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'WELCOME // HEROINE-EV',
        title: `Welcome aboard, ${name}.`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Your HEROINE-EV account is ready. Manage test rides, allocation holds, and vehicle telemetry from your portal.</p>`,
        ctaLabel: 'Open Account Portal',
        ctaUrl: `${siteUrl}/account`,
      });
      return { subject, html, text };
    }

    case 'email-verification-otp': {
      const otp = str(data, 'otpCode');
      const ttlMinutes = str(data, 'ttlMinutes', '10');
      const subject = 'Your HEROINE-EV Verification Code';
      const text = `Your HEROINE-EV verification code is ${otp}. It expires in ${ttlMinutes} minutes and can be used once. Do not share this code.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'SECURITY // EMAIL OTP',
        title: 'Verify Your Email Address',
        bodyHtml: `<p style="margin:0 0 14px 0;">Enter the single-use verification code below. It expires in ${escapeHtml(ttlMinutes)} minutes.</p>
          <div style="margin:16px 0;padding:18px;text-align:center;background-color:#0E0E0E;border:1px solid #16A66A;border-radius:12px;font-family:'JetBrains Mono',monospace;font-size:30px;font-weight:700;letter-spacing:0.24em;color:#16A66A;">
            ${escapeHtml(otp)}
          </div>
          <p style="margin:0;font-size:13px;color:#8A8A8A;">If you did not request this code, you can safely ignore this message.</p>`,
      });
      return { subject, html, text };
    }

    case 'password-reset': {
      const resetUrl = str(data, 'resetUrl', `${siteUrl}/account/reset-password`);
      const subject = 'Reset Your HEROINE-EV Password';
      const text = `Use this link to reset your HEROINE-EV password: ${resetUrl}`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'ACCOUNT SECURITY',
        title: 'Password Reset Request',
        bodyHtml: `<p style="margin:0 0 12px 0;">We received a request to reset your HEROINE-EV password. This link is valid for a limited time.</p>`,
        ctaLabel: 'Reset Password',
        ctaUrl: resetUrl,
      });
      return { subject, html, text };
    }

    case 'test-ride-confirmation': {
      const model = str(data, 'modelId', 'Pulse S');
      const city = str(data, 'city', 'Bhubaneswar');
      const slotDate = str(data, 'slotDate', 'TBD');
      const slotTime = str(data, 'slotTime', 'TBD');
      const subject = `Test Ride Pass ${ref} — HEROINE ${model}`;
      const text = `Hi ${name}, your test ride request (${ref}) for ${model} in ${city} on ${slotDate} (${slotTime}) is recorded.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'TEST RIDE // PASS ISSUED',
        title: `Pass ${ref} Confirmed`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)}, your priority test-ride details are below.</p>
          ${specBox(row('Pass Code', ref) + row('Model', model) + row('City', city) + row('Schedule', `${slotDate} · ${slotTime}`))}`,
        ctaLabel: 'View Test Ride Pass',
        ctaUrl: `${siteUrl}/test-ride/pass?code=${encodeURIComponent(ref)}`,
      });
      return { subject, html, text };
    }

    case 'test-ride-reminder': {
      const model = str(data, 'modelId', 'Pulse S');
      const slotDate = str(data, 'slotDate', 'Upcoming');
      const slotTime = str(data, 'slotTime', 'Scheduled');
      const subject = `Reminder: HEROINE ${model} Test Ride (${ref})`;
      const text = `Reminder for ${name}: Test ride ${ref} for ${model} is scheduled on ${slotDate} at ${slotTime}.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'TEST RIDE REMINDER',
        title: 'Your Test Ride Is Coming Up',
        bodyHtml: `<p style="margin:0 0 12px 0;">Please bring a valid driving license for your ${escapeHtml(model)} session.</p>
          ${specBox(row('Pass Code', ref) + row('Schedule', `${slotDate} · ${slotTime}`))}`,
        ctaLabel: 'Manage Pass',
        ctaUrl: `${siteUrl}/test-ride/pass?code=${encodeURIComponent(ref)}`,
      });
      return { subject, html, text };
    }

    case 'test-ride-cancellation': {
      const subject = `Test Ride Cancelled — ${ref}`;
      const text = `Hi ${name}, your test ride pass ${ref} has been cancelled. Book a new slot anytime at ${siteUrl}/test-ride/book.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'TEST RIDE CANCELLED',
        title: `Booking ${ref} Cancelled`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Your test ride slot (${escapeHtml(ref)}) has been cancelled as requested.</p>`,
        ctaLabel: 'Rebook Test Ride',
        ctaUrl: `${siteUrl}/test-ride/book`,
      });
      return { subject, html, text };
    }

    case 'reservation-confirmation': {
      const model = str(data, 'modelId', 'Pulse S');
      const colorway = str(data, 'colorway', 'Standard');
      const city = str(data, 'city', 'Bhubaneswar');
      const subject = `Allocation Hold ${ref} — HEROINE ${model}`;
      const text = `Hi ${name}, your non-payment allocation hold ${ref} for ${model} (${colorway}) in ${city} is HELD. No payment was collected online.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'CHASSIS ALLOCATION // HELD',
        title: `Allocation Hold ${ref}`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)}, your non-payment allocation hold is recorded. The Odisha team will confirm final allocation.</p>
          ${specBox(row('Reservation', ref) + row('Model', model) + row('Finish', colorway) + row('City', city) + row('Status', 'HELD (Non-Payment)'))}`,
        ctaLabel: 'View Bookings',
        ctaUrl: `${siteUrl}/account/bookings`,
      });
      return { subject, html, text };
    }

    case 'reservation-status-update': {
      const status = str(data, 'status', 'UPDATED');
      const subject = `Reservation ${ref} Status: ${status}`;
      const text = `Reservation ${ref} status updated to ${status}.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'RESERVATION UPDATE',
        title: `Allocation ${ref}: ${status}`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Your reservation status has been updated.</p>${specBox(row('Reference', ref) + row('Status', status))}`,
        ctaLabel: 'Check Account',
        ctaUrl: `${siteUrl}/account/bookings`,
      });
      return { subject, html, text };
    }

    case 'payment-receipt': {
      const amount = str(data, 'amountFormatted', 'Verified');
      const currency = str(data, 'currency', 'INR');
      const subject = `Payment Receipt ${ref} — HEROINE-EV`;
      const text = `Payment receipt ${ref}: ${amount} (${currency}) confirmed via verified payment webhook.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'VERIFIED PAYMENT RECEIPT',
        title: `Receipt ${ref}`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Thank you ${escapeHtml(name)}. Your payment has been verified.</p>
          ${specBox(row('Receipt Ref', ref) + row('Amount', `${amount} ${currency}`))}`,
      });
      return { subject, html, text };
    }

    case 'payment-failure': {
      const reason = str(data, 'reason', 'Payment was not completed');
      const subject = `Payment Not Completed — ${ref}`;
      const text = `Payment attempt for ${ref} did not succeed: ${reason}. No confirmed charge was recorded.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'PAYMENT ALERT',
        title: `Payment Attempt Unsuccessful`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Your payment attempt for ${escapeHtml(ref)} could not be completed (${escapeHtml(reason)}).</p>`,
        ctaLabel: 'Return to Account',
        ctaUrl: `${siteUrl}/account/bookings`,
      });
      return { subject, html, text };
    }

    case 'service-booking-confirmation': {
      const subject = `Service Slot ${ref} Scheduled — HEROINE-EV`;
      const text = `Hi ${name}, your service booking ${ref} is recorded.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'SERVICE WORKSHOP',
        title: `Service Ticket ${ref}`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Your service appointment request (${escapeHtml(ref)}) has been logged.</p>`,
        ctaLabel: 'Ownership Hub',
        ctaUrl: `${siteUrl}/ownership`,
      });
      return { subject, html, text };
    }

    case 'service-booking-update': {
      const status = str(data, 'status', 'IN PROGRESS');
      const subject = `Service Update ${ref}: ${status}`;
      const text = `Service ticket ${ref} status: ${status}.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'SERVICE UPDATE',
        title: `Ticket ${ref}: ${status}`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Your service ticket status is now ${escapeHtml(status)}.</p>`,
      });
      return { subject, html, text };
    }

    case 'warranty-claim-acknowledgement': {
      const subject = `Warranty Claim ${ref} Received — HEROINE-EV`;
      const text = `Warranty claim ${ref} has been received for review.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'WARRANTY DESK',
        title: `Claim ${ref} Received`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Your warranty claim (${escapeHtml(ref)}) is logged for inspection.</p>`,
      });
      return { subject, html, text };
    }

    case 'roadside-assistance-acknowledgement': {
      const subject = `Roadside Dispatch ${ref} Logged — HEROINE-EV`;
      const text = `Roadside assistance request ${ref} has been logged. For immediate emergencies, contact local emergency services.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'ROADSIDE ASSISTANCE // SOS',
        title: `Dispatch ${ref} Logged`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Your roadside triage reference (${escapeHtml(ref)}) is recorded.</p>`,
      });
      return { subject, html, text };
    }

    case 'support-ticket-acknowledgement': {
      const subject = `Support Request ${ref} Received — HEROINE-EV`;
      const text = `Hi ${name}, support ticket ${ref} has been received by HEROINE-EV concierge.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'CONCIERGE SUPPORT',
        title: `Ticket ${ref} Received`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Hi ${escapeHtml(name)}, our support team has received your inquiry (${escapeHtml(ref)}).</p>`,
      });
      return { subject, html, text };
    }

    case 'newsletter-confirmation': {
      const subject = 'Subscribed to HEROINE-EV Telemetry Dispatches';
      const text = `You are subscribed to HEROINE-EV engineering & rollout dispatches. Reply or visit ${siteUrl}/privacy to manage preferences.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'TELEMETRY DISPATCHES',
        title: 'Subscription Confirmed',
        bodyHtml: `<p style="margin:0 0 12px 0;">You will receive verified HEROINE-EV engineering dispatches and rollout updates.</p>`,
        ctaLabel: 'Explore Lineup',
        ctaUrl: `${siteUrl}/vehicles`,
      });
      return { subject, html, text };
    }

    case 'career-application-acknowledgement': {
      const role = str(data, 'role', 'Open Role');
      const subject = `Application Received (${ref}) — HEROINE-EV Careers`;
      const text = `Hi ${name}, your application ${ref} for ${role} has been received.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'HEROINE-EV CAREERS',
        title: `Application ${ref} Received`,
        bodyHtml: `<p style="margin:0 0 12px 0;">Thank you for applying for <strong>${escapeHtml(role)}</strong>.</p>`,
      });
      return { subject, html, text };
    }

    case 'dealer-lead-notification': {
      const city = str(data, 'city', 'Studio');
      const subject = `New Studio Lead ${ref} (${city}) — HEROINE-EV`;
      const text = `Authorized studio notification: Lead ${ref} in ${city}. View details in the Dealer/Admin portal.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'AUTHORIZED DEALER PORTAL',
        title: `New Studio Lead ${ref}`,
        bodyHtml: `<p style="margin:0 0 12px 0;">A customer action requires studio follow-up.</p>${specBox(row('Reference', ref) + row('City', city))}`,
        ctaLabel: 'Open Admin Portal',
        ctaUrl: `${siteUrl}/admin`,
      });
      return { subject, html, text };
    }

    case 'admin-operational-notification': {
      const eventName = str(data, 'eventName', 'Operational Event');
      const subject = `[OPS] ${eventName} (${ref}) — HEROINE-EV`;
      const text = `Operational event ${eventName} (${ref}) recorded. Inspect /admin/notifications for details.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'OPERATIONAL ALERT',
        title: eventName,
        bodyHtml: `<p style="margin:0 0 12px 0;">Event reference: <strong>${escapeHtml(ref)}</strong>. Customer PII is omitted from operational alerts.</p>`,
        ctaLabel: 'View Admin Notifications',
        ctaUrl: `${siteUrl}/admin/notifications`,
      });
      return { subject, html, text };
    }

    case 'account-security-alert': {
      const alertType = str(data, 'alertType', 'Account Security Activity');
      const subject = `Security Alert: ${alertType} — HEROINE-EV`;
      const text = `Security alert for your HEROINE-EV account: ${alertType}. If this was not you, reset your password immediately.`;
      const html = renderHeroineEmailHtml({
        eyebrow: 'SECURITY ALERT',
        title: alertType,
        bodyHtml: `<p style="margin:0 0 12px 0;">We detected security-sensitive activity on your account. If you did not authorize this, reset your password immediately.</p>`,
        ctaLabel: 'Review Security Settings',
        ctaUrl: `${siteUrl}/account/settings`,
      });
      return { subject, html, text };
    }
  }
}
