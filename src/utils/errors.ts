/**
 * ==========================================================
 * NAME: errors.ts
 * TYPE: API error utility module
 * PURPOSE: Classifies API failures, constructs typed `ApiError` instances, and maps unknown errors to user-facing text.
 * DEPENDENCIES: none (standard Error and AbortSignal types)
 * USE CASES: Classifying HTTP statuses, normalizing network/parse/abort failures, deciding retryability, and rendering safe messages.
 * ==========================================================
 */
/**
 * High-level classification of an API failure.
 */
export type ApiErrorKind =
  | "aborted"
  | "bad-request"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "rate-limited"
  | "server-error"
  | "service-unavailable"
  | "network"
  | "invalid-response"
  | "missing-data"
  | "unknown";

/**
 * Result of classifying an HTTP status code.
 */
export interface HttpErrorClassification {
  /** Classification derived from the HTTP status. */
  kind: ApiErrorKind;
  /** Whether retrying the failed request is allowed. */
  retryable: boolean;
}

/**
 * Constructor options for an {@link ApiError}.
 */
export interface ApiErrorOptions {
  /** HTTP status code associated with the failure, when available. */
  status?: number | null;
  /** Explicit retryability override; defaults by error kind when omitted. */
  retryable?: boolean;
  /** Original error or value that caused this failure. */
  cause?: unknown;
}

const RETRYABLE_KINDS: ReadonlySet<ApiErrorKind> = new Set([
  "network",
  "rate-limited",
  "server-error",
  "service-unavailable",
]);

/**
 * Error carrying a normalized API failure classification and retryability.
 */
export class ApiError extends Error {
  /** Failure classification used for messages and retry decisions. */
  readonly kind: ApiErrorKind;
  /** HTTP status code associated with the failure, or `null`. */
  readonly status: number | null;
  /** Whether a retry action should be offered to the user. */
  readonly retryable: boolean;

  /**
   * Creates an API error.
   *
   * @param kind - Failure classification.
   * @param message - User-facing error message.
   * @param options - Optional status, retryability override, and cause.
   */
  constructor(
    kind: ApiErrorKind,
    message: string,
    options: ApiErrorOptions = {},
  ) {
    super(
      message,
      options.cause === undefined ? undefined : { cause: options.cause },
    );
    this.name = "ApiError";
    this.kind = kind;
    this.status = options.status ?? null;
    this.retryable = options.retryable ?? RETRYABLE_KINDS.has(kind);
  }
}

/**
 * Classifies an HTTP status code into a normalized error kind and retryability flag.
 *
 * @param status - HTTP response status code.
 * @returns The classification for the status.
 */
export function classifyHttpStatus(status: number): HttpErrorClassification {
  if (status === 401) {
    return { kind: "unauthorized", retryable: false };
  }
  if (status === 403) {
    return { kind: "forbidden", retryable: false };
  }
  if (status === 404) {
    return { kind: "not-found", retryable: false };
  }
  if (status === 429) {
    return { kind: "rate-limited", retryable: true };
  }
  if (status === 502 || status === 503 || status === 504) {
    return { kind: "service-unavailable", retryable: true };
  }
  if (status >= 500 && status <= 599) {
    return { kind: "server-error", retryable: true };
  }
  if (status >= 400 && status <= 499) {
    return { kind: "bad-request", retryable: false };
  }
  return { kind: "unknown", retryable: false };
}

/**
 * Creates an {@link ApiError} classified from an HTTP status code.
 *
 * @param status - HTTP response status code.
 * @param message - User-facing error message.
 * @param cause - Optional original cause.
 * @returns The classified API error.
 */
export function createHttpError(
  status: number,
  message: string,
  cause?: unknown,
): ApiError {
  const { kind, retryable } = classifyHttpStatus(status);
  return new ApiError(kind, message, { status, retryable, cause });
}

/**
 * Creates a retryable network failure.
 *
 * @param message - User-facing error message.
 * @param cause - Optional original cause.
 * @returns A retryable network API error.
 */
export function createNetworkError(message: string, cause?: unknown): ApiError {
  return new ApiError("network", message, { retryable: true, cause });
}

/**
 * Creates a non-retryable invalid-response failure.
 *
 * @param message - User-facing error message.
 * @param cause - Optional original cause.
 * @returns An invalid-response API error.
 */
export function createInvalidResponseError(
  message: string,
  cause?: unknown,
): ApiError {
  return new ApiError("invalid-response", message, {
    retryable: false,
    cause,
  });
}

/**
 * Creates a non-retryable error for missing required response data.
 *
 * @param message - User-facing error message.
 * @returns A missing-data API error.
 */
export function createMissingDataError(message: string): ApiError {
  return new ApiError("missing-data", message);
}

/**
 * Creates a non-retryable error representing a cancelled request.
 *
 * @param cause - Optional original abort cause.
 * @returns An aborted API error.
 */
export function createAbortError(cause?: unknown): ApiError {
  return new ApiError("aborted", "Request was cancelled", {
    retryable: false,
    cause,
  });
}

/**
 * Determines whether an unknown value represents a cancelled request.
 *
 * @param error - Error or value to inspect.
 * @returns `true` for API, DOM, or Axios-style abort errors.
 */
export function isAbortError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.kind === "aborted";
  }
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const name = (error as { name?: unknown }).name;
  const code = (error as { code?: unknown }).code;
  return (
    name === "AbortError" ||
    name === "CancelledError" ||
    name === "CanceledError" ||
    code === "ABORT_ERR"
  );
}

/**
 * Maps an unknown error value to a safe user-facing message.
 *
 * @param error - Error or value to translate.
 * @returns The error's message when usable, otherwise a generic fallback.
 */
export function getUserMessage(error: unknown): string {
  if (isAbortError(error)) {
    return "Something went wrong";
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "string" && error.length > 0) {
    return error;
  }
  return "Something went wrong";
}
