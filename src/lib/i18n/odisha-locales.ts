export type HeroineLocale = 'en' | 'or';

export const LOCALE_STORAGE_KEY = 'heroine-ev-locale';

export interface OtpUiCopy {
  loginHeading: string;
  loginSubtitle: string;
  sendOtp: string;
  verifyOtp: string;
  resendOtp: string;
  identifierLabel: string;
  otpLabel: string;
  expiryNote: string;
  districtLabel: string;
  roadsideBanner: string;
}

export const ODISHA_UI_COPY: Record<HeroineLocale, OtpUiCopy> = {
  en: {
    loginHeading: 'Sign In to HEROINE-EV Odisha',
    loginSubtitle: 'Verify with Email or +91 Mobile OTP across all 30 districts of Odisha.',
    sendOtp: 'Send Verification OTP',
    verifyOtp: 'Verify & Continue',
    resendOtp: 'Resend OTP (60s cooldown)',
    identifierLabel: 'Email Address or +91 Mobile Number',
    otpLabel: '6-Digit Verification Code',
    expiryNote: 'Code expires in 10 minutes. Never share your OTP.',
    districtLabel: 'Select Odisha District (30 Districts)',
    roadsideBanner: 'Emergency Roadside Assistance is never blocked by OTP verification.',
  },
  or: {
    loginHeading: 'HEROINE-EV ଓଡ଼ିଶା ପୋର୍ଟାଲରେ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ',
    loginSubtitle: 'ଓଡ଼ିଶାର ସମସ୍ତ ୩୦ଟି ଜିଲ୍ଲାରେ ଇମେଲ୍ କିମ୍ବା +୯୧ ମୋବାଇଲ୍ OTP ଦ୍ୱାରା ଯାଞ୍ଚ କରନ୍ତୁ।',
    sendOtp: 'ଯାଞ୍ଚ OTP ପଠାନ୍ତୁ',
    verifyOtp: 'ଯାଞ୍ଚ କରି ଆଗକୁ ବଢ଼ନ୍ତୁ',
    resendOtp: 'ପୁନଃ OTP ପଠାନ୍ତୁ (୬୦ ସେକେଣ୍ଡ)',
    identifierLabel: 'ଇମେଲ୍ ଠିକଣା କିମ୍ବା +୯୧ ମୋବାଇଲ୍ ନମ୍ବର',
    otpLabel: '୬-ଅଙ୍କ ବିଶିଷ୍ଟ ଯାଞ୍ଚ କୋଡ୍',
    expiryNote: 'କୋଡ୍ ୧୦ ମିନିଟରେ ସମାପ୍ତ ହେବ। କାହା ସହିତ OTP ସେୟାର କରନ୍ତୁ ନାହିଁ।',
    districtLabel: 'ଓଡ଼ିଶାର ଜିଲ୍ଲା ବାଛନ୍ତୁ (୩୦ଟି ଜିଲ୍ଲା)',
    roadsideBanner: 'ଜରୁରୀକାଳୀନ ରୋଡସାଇଡ୍ ସହାୟତା OTP ଦ୍ୱାରା ଅବରୋଧ ହୁଏ ନାହିଁ।',
  },
};
