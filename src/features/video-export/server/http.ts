import "server-only"

import { randomUUID } from "node:crypto"

import { NextResponse, type NextRequest } from "next/server"

import { AppError, toPublicErrorPayload } from "@/lib/errors"
import { getServerEnv } from "@/lib/server/env"

const ownerCookie = "yearbits-video-owner"
export const videoHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
}

export function videoError(error: unknown) {
  const { status, body } = toPublicErrorPayload(error, randomUUID())
  const headers = new Headers(videoHeaders)
  if (body.error.retryAfterSeconds) headers.set("Retry-After", String(body.error.retryAfterSeconds))
  return NextResponse.json(body, { status, headers })
}

export function requireVideoOrigin(request: NextRequest) {
  const origin = request.headers.get("origin")
  if (!origin || (origin !== request.nextUrl.origin && origin !== new URL(getServerEnv().APP_URL).origin)) {
    throw new AppError({ code: "ACCESS_DENIED", message: "Video exports must be requested from Yearbits." })
  }
  return origin
}

export function readVideoOwner(request: NextRequest): string | undefined {
  const owner = request.cookies.get(ownerCookie)?.value
  return owner && /^[a-f0-9]{64}$/.test(owner) ? owner : undefined
}

export function setVideoOwner(response: NextResponse, owner: string, origin: string) {
  response.cookies.set(ownerCookie, owner, {
    httpOnly: true, secure: origin.startsWith("https://"), sameSite: "strict",
    maxAge: 3 * 60 * 60, path: "/api/v1/export/video",
  })
}

export async function readVideoBody(request: NextRequest): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json") || !request.body) {
    throw new AppError({ code: "INVALID_INPUT", message: "Send a JSON video export request." })
  }
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let text = ""
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 4096) {
        await reader.cancel()
        throw new Error("Request size limit exceeded")
      }
      text += decoder.decode(value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } catch {
    throw new AppError({ code: "INVALID_INPUT", message: "The video export request is invalid or too large." })
  } finally {
    reader.releaseLock()
  }
}
