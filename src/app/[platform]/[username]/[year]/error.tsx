"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { StoryErrorState } from "@/features/story-player"

export default function WrappedStoryError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const params = useParams<{
    platform?: string
    username?: string
    year?: string
  }>()

  return (
    <StoryErrorState
      code="INTERNAL_ERROR"
      message="An unexpected error occurred while displaying this story."
      platform={typeof params?.platform === "string" ? params.platform : "github"}
      username={
        typeof params?.username === "string" ? params.username : undefined
      }
      year={typeof params?.year === "string" ? params.year : undefined}
      retryable
      onRetry={reset}
    />
  )
}

