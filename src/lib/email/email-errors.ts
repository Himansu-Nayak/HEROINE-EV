export class EmailError extends Error {
  readonly code: string;
  readonly retryable: boolean;

  constructor(code: string, message: string, retryable = false) {
    super(message);
    this.name = 'EmailError';
    this.code = code;
    this.retryable = retryable;
  }
}

export class EmailConfigError extends EmailError {
  constructor(message: string) {
    super('EMAIL_NOT_CONFIGURED', message, false);
    this.name = 'EmailConfigError';
  }
}

export class EmailValidationError extends EmailError {
  constructor(message: string) {
    super('EMAIL_VALIDATION_ERROR', message, false);
    this.name = 'EmailValidationError';
  }
}

export class EmailDeliveryError extends EmailError {
  constructor(message: string, retryable = false) {
    super('EMAIL_DELIVERY_ERROR', message, retryable);
    this.name = 'EmailDeliveryError';
  }
}
