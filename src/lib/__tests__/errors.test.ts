import { describe, expect, it } from "vitest"

import {
  AppError,
  ERROR_HTTP_STATUS,
  toPublicErrorPayload,
} from "@/lib/errors"

describe("Error taxonomy", () => {
  it("maps documented error codes to expected HTTP statuses", () => {
    expect(ERROR_HTTP_STATUS.INVALID_INPUT).toBe(400)
    expect(ERROR_HTTP_STATUS.UNSUPPORTED_YEAR).toBe(400)
    expect(ERROR_HTTP_STATUS.ACCESS_DENIED).toBe(403)
    expect(ERROR_HTTP_STATUS.NOT_FOUND).toBe(404)
    expect(ERROR_HTTP_STATUS.PLATFORM_DISABLED).toBe(404)
    expect(ERROR_HTTP_STATUS.RATE_LIMITED).toBe(429)
    expect(ERROR_HTTP_STATUS.PROVIDER_RATE_LIMITED).toBe(429)
    expect(ERROR_HTTP_STATUS.UPSTREAM_ERROR).toBe(502)
    expect(ERROR_HTTP_STATUS.UPSTREAM_UNAVAILABLE).toBe(503)
    expect(ERROR_HTTP_STATUS.TIMEOUT).toBe(504)
  })

  it("serializes AppError cleanly with retry metadata", () => {
    const err = new AppError({
      code: "PROVIDER_RATE_LIMITED",
      message: "GitHub is temporarily busy. Try again later.",
      retryAfterSeconds: 60,
    })

    const result = toPublicErrorPayload(err, "req_123")
    expect(result).toEqual({
      status: 429,
      body: {
        error: {
          code: "PROVIDER_RATE_LIMITED",
          message: "GitHub is temporarily busy. Try again later.",
          retryable: true,
          requestId: "req_123",
          retryAfterSeconds: 60,
        },
      },
    })
  })

  it("redacts unknown internal errors safely", () => {
    const internal = new Error("secret_token=ghp_123456 leaked in stack")
    const result = toPublicErrorPayload(internal, "req_999")

    expect(result.status).toBe(500)
    expect(result.body.error.code).toBe("INTERNAL_ERROR")
    expect(result.body.error.message).not.toContain("ghp_123456")
    expect(result.body.error.retryable).toBe(false)
  })
})

