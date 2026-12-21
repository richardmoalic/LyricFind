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

export interface HttpErrorClassification {
  kind: ApiErrorKind;
  retryable: boolean;
}

export interface ApiErrorOptions {
  status?: number | null;
  retryable?: boolean;
  cause?: unknown;
}

const RETRYABLE_KINDS: ReadonlySet<ApiErrorKind> = new Set([
  "network",
  "rate-limited",
  "server-error",
  "service-unavailable",
]);

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly retryable: boolean;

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

export function classifyHttpStatus(status: number): HttpErrorClassification {
  if (status === 400) {
    return { kind: "bad-request", retryable: false };
  }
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

export function createHttpError(
  status: number,
  message: string,
  cause?: unknown,
): ApiError {
  const { kind, retryable } = classifyHttpStatus(status);
  return new ApiError(kind, message, { status, retryable, cause });
}

export function createNetworkError(message: string, cause?: unknown): ApiError {
  return new ApiError("network", message, { retryable: true, cause });
}

export function createInvalidResponseError(
  message: string,
  cause?: unknown,
): ApiError {
  return new ApiError("invalid-response", message, {
    retryable: false,
    cause,
  });
}

export function createMissingDataError(message: string): ApiError {
  return new ApiError("missing-data", message, { retryable: false });
}

export function createAbortError(cause?: unknown): ApiError {
  return new ApiError("aborted", "Request was cancelled", {
    retryable: false,
    cause,
  });
}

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

export function getUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.kind === "aborted" || !error.message
      ? "Something went wrong"
      : error.message;
  }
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
