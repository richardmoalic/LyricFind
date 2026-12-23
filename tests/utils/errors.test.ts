/**
 * ==========================================================
 * NAME: errors.test.ts
 * TYPE: Utility unit test suite
 * PURPOSE: Verifies status classification, error factories, retryability, abort detection, and user message extraction.
 * DEPENDENCIES: vitest, @/utils/errors
 * USE CASES: Regression coverage for centralized API error handling.
 * ==========================================================
 */
import { describe, expect, it } from "vitest";
import {
  ApiError,
  classifyHttpStatus,
  createAbortError,
  createHttpError,
  createInvalidResponseError,
  createMissingDataError,
  createNetworkError,
  getUserMessage,
  isAbortError,
} from "@/utils/errors";

describe("classifyHttpStatus", () => {
  it.each([
    [400, "bad-request", false],
    [401, "unauthorized", false],
    [403, "forbidden", false],
    [404, "not-found", false],
    [429, "rate-limited", true],
    [500, "server-error", true],
    [501, "server-error", true],
    [502, "service-unavailable", true],
    [503, "service-unavailable", true],
    [504, "service-unavailable", true],
    [418, "bad-request", false],
    [499, "bad-request", false],
    [599, "server-error", true],
    [600, "unknown", false],
    [302, "unknown", false],
  ] as const)("classifies HTTP %i as %s", (status, kind, retryable) => {
    expect(classifyHttpStatus(status)).toEqual({ kind, retryable });
  });
});

describe("ApiError", () => {
  it("omits an own cause property when no cause is supplied", () => {
    const error = new ApiError("unknown", "Unexpected failure");

    expect(Object.hasOwn(error, "cause")).toBe(false);
  });
});

describe("error factories", () => {
  const cause = new Error("root cause");

  it.each(["network", "rate-limited", "server-error", "service-unavailable"] as const)(
    "derives retryability for %s when not supplied",
    (kind) => {
      expect(new ApiError(kind, "Retryable failure").retryable).toBe(true);
    },
  );

  it("derives non-retryability from the error kind when not supplied", () => {
    expect(new ApiError("not-found", "No lyrics found").retryable).toBe(false);
    expect(new ApiError("missing-data", "Data is missing").retryable).toBe(false);
  });

  it("creates HTTP errors with status and classification metadata", () => {
    const error = createHttpError(503, "Failed to fetch lyrics", cause);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: "ApiError",
      kind: "service-unavailable",
      status: 503,
      retryable: true,
    });
    expect(error.message).toBe("Failed to fetch lyrics");
    expect(error.cause).toBe(cause);
  });

  it("creates network errors as retryable", () => {
    const error = createNetworkError("Failed to fetch lyrics", cause);

    expect(error).toMatchObject({
      kind: "network",
      status: null,
      retryable: true,
    });
    expect(error.message).toBe("Failed to fetch lyrics");
    expect(error.cause).toBe(cause);
  });

  it("creates invalid response errors as non-retryable", () => {
    const error = createInvalidResponseError("Failed to fetch lyrics", cause);

    expect(error).toMatchObject({
      kind: "invalid-response",
      status: null,
      retryable: false,
    });
    expect(error.message).toBe("Failed to fetch lyrics");
    expect(error.cause).toBe(cause);
  });

  it("creates missing data errors as non-retryable", () => {
    const error = createMissingDataError("Data is missing");

    expect(error).toMatchObject({
      kind: "missing-data",
      status: null,
      retryable: false,
    });
    expect(error.message).toBe("Data is missing");
  });

  it("creates abort errors as non-retryable", () => {
    const error = createAbortError(cause);

    expect(error).toMatchObject({
      kind: "aborted",
      status: null,
      retryable: false,
    });
    expect(error.message).toBe("Request was cancelled");
    expect(error.cause).toBe(cause);
  });
});

describe("isAbortError", () => {
  it("recognizes native abort, cancellation names, abort codes, and ApiError aborts", () => {
    expect(isAbortError(new DOMException("Aborted", "AbortError"))).toBe(true);

    const cancelled = new Error("CancelledError");
    cancelled.name = "CancelledError";
    expect(isAbortError(cancelled)).toBe(true);

    const canceled = new Error("CanceledError");
    canceled.name = "CanceledError";
    expect(isAbortError(canceled)).toBe(true);

    expect(
      isAbortError(Object.assign(new Error("aborted"), { code: "ABORT_ERR" })),
    ).toBe(true);
    expect(isAbortError(createAbortError())).toBe(true);
  });

  it("returns false for non-abort values", () => {
    expect(isAbortError(new Error("Network failure"))).toBe(false);
    expect(isAbortError(null)).toBe(false);
    expect(isAbortError(undefined)).toBe(false);
    expect(isAbortError("AbortError")).toBe(false);
    expect(isAbortError(404)).toBe(false);
  });
});

describe("getUserMessage", () => {
  it("returns curated messages from ApiError", () => {
    expect(getUserMessage(createHttpError(404, "No lyrics found"))).toBe(
      "No lyrics found",
    );
  });

  it("hides aborted errors behind a generic message", () => {
    const namedAbortError = new Error("Aborted");
    namedAbortError.name = "AbortError";

    expect(getUserMessage(createAbortError())).toBe("Something went wrong");
    expect(getUserMessage(namedAbortError)).toBe("Something went wrong");
    expect(
      getUserMessage(new DOMException("Aborted", "AbortError")),
    ).toBe("Something went wrong");
  });

  it("preserves existing fallback behavior", () => {
    expect(getUserMessage(new Error("Test error message"))).toBe(
      "Test error message",
    );
    expect(getUserMessage("plain string")).toBe("plain string");
    expect(getUserMessage({ unexpected: true })).toBe("Something went wrong");
    expect(getUserMessage(new Error(""))).toBe("Something went wrong");
    expect(getUserMessage("")).toBe("Something went wrong");
    expect(getUserMessage(null)).toBe("Something went wrong");
  });
});
