export interface SecurityHeader {
  key: string;
  value: string;
}

export interface SecurityHeaderOptions {
  nodeEnv?: string;
  siteUrl?: string;
  apiBaseUrl?: string;
  enableHsts?: boolean;
  nonce?: string;
}

// Exact origins only — no wildcard source expressions.
const PAYMENT_SCRIPT_ORIGINS = [
  'https://checkout.razorpay.com',
  'https://sdk.cashfree.com',
  'https://payments.cashfree.com',
];
const PAYMENT_CONNECT_ORIGINS = [
  'https://api.razorpay.com',
  'https://checkout.razorpay.com',
  'https://api.cashfree.com',
  'https://sandbox.cashfree.com',
  'https://payments.cashfree.com',
  'https://api.phonepe.com',
];
const PAYMENT_FRAME_ORIGINS = [
  'https://api.razorpay.com',
  'https://checkout.razorpay.com',
  'https://sdk.cashfree.com',
  'https://sandbox.cashfree.com',
  'https://payments.cashfree.com',
  'https://api.phonepe.com',
];
const PAYMENT_FORM_ORIGINS = [
  'https://checkout.razorpay.com',
  'https://sdk.cashfree.com',
  'https://payments.cashfree.com',
];

function parseOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

export function buildContentSecurityPolicy(options: SecurityHeaderOptions = {}): string {
  const isProduction = options.nodeEnv === 'production';
  const siteOrigin = parseOrigin(options.siteUrl);
  const apiOrigin = parseOrigin(options.apiBaseUrl);
  const upgradeInsecure = Boolean(isProduction && siteOrigin?.startsWith('https://'));

  const directives: Array<[string, string[] | null]> = [
    ['default-src', ["'self'"]],
    [
      'script-src',
      isProduction && options.nonce
        ? [
            "'self'",
            `'nonce-${options.nonce}'`,
            "'strict-dynamic'",
            ...PAYMENT_SCRIPT_ORIGINS,
          ]
        : [
            "'self'",
            "'unsafe-inline'",
            ...(isProduction ? [] : ["'unsafe-eval'"]),
            ...PAYMENT_SCRIPT_ORIGINS,
          ],
    ],
    [
      'style-src',
      [
        "'self'",
        "'unsafe-inline'",
        'https://fonts.googleapis.com',
      ],
    ],
    ['font-src', ["'self'", 'https://fonts.gstatic.com']],
    [
      'img-src',
      [
        "'self'",
        'data:',
        'blob:',
        'https://lh3.googleusercontent.com',
      ],
    ],
    [
      'connect-src',
      unique([
        "'self'",
        ...(apiOrigin ? [apiOrigin] : []),
        ...PAYMENT_CONNECT_ORIGINS,
        // Required for the <link rel="preconnect"> hints used by the Material Symbols stylesheet.
        'https://fonts.googleapis.com',
        'https://fonts.gstatic.com',
      ]),
    ],
    ['frame-src', ["'self'", ...PAYMENT_FRAME_ORIGINS]],
    ['object-src', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['frame-ancestors', ["'self'"]],
    ['form-action', ["'self'", ...PAYMENT_FORM_ORIGINS]],
    ['manifest-src', ["'self'"]],
    ['worker-src', ["'self'", 'blob:']],
    ['upgrade-insecure-requests', upgradeInsecure ? [] : null],
  ];

  return directives
    .filter((entry): entry is [string, string[]] => entry[1] !== null)
    .map(([name, values]) => (values.length === 0 ? name : `${name} ${values.join(' ')}`))
    .join('; ');
}

/**
 * Builds the response security header set. HSTS is only emitted when the
 * deployment explicitly enables it AND the configured public site URL is a
 * verified non-loopback HTTPS origin.
 */
export function buildSecurityHeaders(options: SecurityHeaderOptions = {}): SecurityHeader[] {
  const csp = buildContentSecurityPolicy(options);
  const headers: SecurityHeader[] = [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-DNS-Prefetch-Control', value: 'off' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(self), payment=(self)',
    },
  ];

  if (options.enableHsts) {
    try {
      const site = new URL(options.siteUrl || '');
      const hostname = site.hostname.toLowerCase();
      const isLoopback =
        hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';
      if (site.protocol === 'https:' && !isLoopback) {
        headers.push({
          key: 'Strict-Transport-Security',
          value: 'max-age=31536000; includeSubDomains',
        });
      }
    } catch {
      // Missing/invalid site URL means HTTPS deployment is not verified: omit HSTS.
    }
  }

  return headers;
}
