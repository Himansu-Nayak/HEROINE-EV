import { escapeHtml } from '../email-validators';

export interface EmailLayoutOptions {
  eyebrow: string;
  title: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}

export function renderHeroineEmailHtml(opts: EmailLayoutOptions): string {
  const safeEyebrow = escapeHtml(opts.eyebrow);
  const safeTitle = escapeHtml(opts.title);
  const safeFooter = escapeHtml(
    opts.footerNote ||
      'HEROINE-EV · Kampa Infra and Renewable Energy Developer Private Limited · https://heroineev.com'
  );
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://heroineev.com').replace(/\/$/, '');

  const ctaBlock =
    opts.ctaLabel && opts.ctaUrl
      ? `<tr>
          <td style="padding:20px 0 8px 0;">
            <a href="${escapeHtml(opts.ctaUrl)}" style="display:inline-block;background-color:#F04491;color:#FFFFFF;font-family:'Space Grotesk',Geist,Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;text-decoration:none;padding:13px 26px;border-radius:9999px;">
              ${escapeHtml(opts.ctaLabel)}
            </a>
          </td>
        </tr>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#0E0E0E;color:#FFFFFF;font-family:Geist,Inter,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0E0E0E;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#111111;border:1px solid #242424;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #242424;background-color:#0E0E0E;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-family:'Space Grotesk',Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:0.06em;color:#FFFFFF;">
                    <img src="${escapeHtml(siteUrl)}/assets/brand/heroine-ev-logo.png" alt="HEROINE-EV" width="110" height="28" style="display:inline-block;vertical-align:middle;border:0;max-height:28px;width:auto;" />
                    <span style="margin-left:8px;vertical-align:middle;">HEROINE<span style="color:#F04491;">-EV</span></span>
                  </td>
                  <td align="right" style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:0.08em;color:#16A66A;text-transform:uppercase;">
                    <img src="${escapeHtml(siteUrl)}/assets/brand/kampa-infra-logo.png" alt="Kampa Infra and Renewable Energy Developer Private Limited" width="90" height="24" style="display:inline-block;vertical-align:middle;border:0;max-height:24px;width:auto;background:#FFFFFF;padding:2px 6px;border-radius:4px;" />
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#16A66A;padding-bottom:8px;">
                    ${safeEyebrow}
                  </td>
                </tr>
                <tr>
                  <td style="font-family:'Space Grotesk',Arial,sans-serif;font-size:24px;font-weight:700;line-height:1.25;color:#FFFFFF;padding-bottom:16px;">
                    ${safeTitle}
                  </td>
                </tr>
                <tr>
                  <td style="font-size:15px;line-height:1.6;color:#E5E2E1;">
                    ${opts.bodyHtml}
                  </td>
                </tr>
                ${ctaBlock}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:#0E0E0E;border-top:1px solid #242424;font-family:'JetBrains Mono',monospace;font-size:11px;color:#8A8A8A;">
              ${safeFooter}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
