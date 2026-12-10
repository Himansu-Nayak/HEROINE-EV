export type OtpPurpose =
  | 'LOGIN'
  | 'REGISTER'
  | 'EMAIL_VERIFY'
  | 'MOBILE_VERIFY'
  | 'PASSWORD_RECOVERY'
  | 'RESERVATION'
  | 'TEST_RIDE'
  | 'SERVICE_BOOKING'
  | 'WARRANTY'
  | 'PROFILE_CHANGE';

export interface SmsProviderStatus {
  configured: boolean;
  provider: string;
  dltReady: boolean;
  missingRequirements: string[];
}

export function normalizeIndianMobileToE164(raw: string): string | null {
  const digits = (raw || '').replace(/[\s\-().]/g, '');
  const stripped = digits.startsWith('+91')
    ? digits.slice(3)
    : digits.startsWith('91') && digits.length === 12
      ? digits.slice(2)
      : digits.startsWith('0') && digits.length === 11
        ? digits.slice(1)
        : digits;

  if (!/^[6-9]\d{9}$/.test(stripped)) {
    return null;
  }
  return `+91${stripped}`;
}

export function getSmsOtpProviderStatus(): SmsProviderStatus {
  const missing: string[] = [];
  if (!process.env.SMS_PROVIDER?.trim()) missing.push('SMS_PROVIDER');
  if (!process.env.SMS_API_KEY?.trim()) missing.push('SMS_API_KEY');
  if (!process.env.SMS_DLT_ENTITY_ID?.trim()) missing.push('SMS_DLT_ENTITY_ID');
  if (!process.env.SMS_DLT_HEADER_ID?.trim()) missing.push('SMS_DLT_HEADER_ID');
  if (!process.env.SMS_DLT_OTP_TEMPLATE_ID?.trim()) missing.push('SMS_DLT_OTP_TEMPLATE_ID');

  return {
    configured: missing.length === 0,
    provider: process.env.SMS_PROVIDER?.trim() || 'unconfigured',
    dltReady:
      Boolean(process.env.SMS_DLT_ENTITY_ID?.trim()) &&
      Boolean(process.env.SMS_DLT_HEADER_ID?.trim()) &&
      Boolean(process.env.SMS_DLT_OTP_TEMPLATE_ID?.trim()),
    missingRequirements: missing,
  };
}

export function buildDltOtpSmsBody(params: {
  otp: string;
  purpose: OtpPurpose;
}): string {
  const purposeLabel = params.purpose.toLowerCase().replace(/_/g, ' ');
  return `HEROINE-EV: Your verification OTP is ${params.otp}. It is valid for 10 minutes for ${purposeLabel}. Never share this code. Kampa Infra and Renewable Energy Developer Private Limited.`;
}

export async function sendDltSmsOtp(params: {
  phone: string;
  otp: string;
  purpose: OtpPurpose;
}): Promise<{
  ok: boolean;
  errorCode?: 'INVALID_PHONE' | 'SMS_PROVIDER_NOT_CONFIGURED';
  e164?: string;
  message: string;
}> {
  const e164 = normalizeIndianMobileToE164(params.phone);
  if (!e164) {
    return {
      ok: false,
      errorCode: 'INVALID_PHONE',
      message: 'Enter a valid 10-digit Indian mobile number (+91).',
    };
  }

  const status = getSmsOtpProviderStatus();
  if (!status.configured) {
    return {
      ok: false,
      errorCode: 'SMS_PROVIDER_NOT_CONFIGURED',
      e164,
      message: `SMS OTP blocked: DLT/provider configuration pending (${status.missingRequirements.join(', ')}).`,
    };
  }

  return {
    ok: false,
    errorCode: 'SMS_PROVIDER_NOT_CONFIGURED',
    e164,
    message: 'SMS provider sandbox transport requires owner activation.',
  };
}
