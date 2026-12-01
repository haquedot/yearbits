import {
  Briefcase,
  Camera,
  Code2,
  GitBranch,
  MessageSquare,
  type LucideProps,
} from "lucide-react"

import type { PlatformIconName } from "@/features/wrapped"

export interface PlatformIconProps extends LucideProps {
  name: PlatformIconName
}

const ICON_MAP = {
  github: GitBranch,
  "code-2": Code2,
  briefcase: Briefcase,
  "message-square": MessageSquare,
  camera: Camera,
} as const

export function PlatformIcon({ name, ...props }: PlatformIconProps) {
  const Icon = ICON_MAP[name]
  return <Icon aria-hidden="true" {...props} />
}

