"use client"

import { useRouter } from "next/navigation"

import {
  StoryErrorState,
  type StoryErrorStateProps,
} from "@/features/story-player/components/StoryErrorState"

export type StoryErrorRetryViewProps = Omit<StoryErrorStateProps, "onRetry">

export function StoryErrorRetryView(props: StoryErrorRetryViewProps) {
  const router = useRouter()

  return (
    <StoryErrorState
      {...props}
      onRetry={() => {
        router.refresh()
      }}
    />
  )
}

