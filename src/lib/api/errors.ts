export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: string[];
  readonly requestId?: string;

  constructor(options: {
    message: string;
    status: number;
    code: string;
    details?: string[];
    requestId?: string;
  }) {
    super(options.message);
    this.name = 'ApiClientError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details ?? [];
    this.requestId = options.requestId;
  }
}
