"use client"

import * as React from "react"
import { Lock, LogOut, ShieldCheck } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Flex } from "@/components/ui/flex"
import { Text } from "@/components/ui/text"

interface SessionState {
  configured: boolean
  authenticated: boolean
  username?: string
}

export function PrivateGitHubConnect() {
  const [session, setSession] = React.useState<SessionState | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [showConfigNotice, setShowConfigNotice] = React.useState(false)

  React.useEffect(() => {
    let active = true
    fetch("/api/auth/github/session")
      .then((res) => (res.ok ? (res.json() as Promise<SessionState>) : null))
      .then((data) => {
        if (active && data) {
          setSession(data)
        }
      })
      .catch(() => {
        if (active) {
          setSession({ configured: false, authenticated: false })
        }
      })
    return () => {
      active = false
    }
  }, [])

  const handleDisconnect = async () => {
    setBusy(true)
    try {
      await fetch("/api/auth/github/logout", { method: "POST" })
      setSession((prev) => ({
        configured: prev?.configured ?? true,
        authenticated: false,
      }))
    } finally {
      setBusy(false)
    }
  }

  if (session?.authenticated && session.username) {
    return (
      <Alert className="bg-card/85">
        <ShieldCheck className="size-4 text-status-success" />
        <AlertTitle>
          <Flex align="center" gap="sm" wrap="wrap">
            <Text as="span" weight="semibold">
              Connected as @{session.username}
            </Text>
            <Badge variant="secondary">Private Contributions Enabled</Badge>
          </Flex>
        </AlertTitle>
        <AlertDescription>
          <Flex align="center" justify="between" gap="md" wrap="wrap">
            <Text as="span" size="sm" tone="muted">
              Your own GitHub recap can include private repository activity.
            </Text>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={handleDisconnect}
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Disconnect
            </Button>
          </Flex>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <Alert className="bg-card/85">
      <Lock className="size-4 text-primary" />
      <AlertTitle>Include Private Contributions (Optional)</AlertTitle>
      <AlertDescription>
        <Flex align="center" justify="between" gap="md" wrap="wrap">
          <Text as="span" size="sm" tone="muted">
            Sign in with GitHub (read:user) to include your own private
            contributions alongside public activity.
          </Text>
          {session?.configured ? (
            <AppLink
              href="/api/auth/github/login"
              native
              variant="outline"
              size="sm"
              className="rounded-full"
            >
              Connect Private GitHub
            </AppLink>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setShowConfigNotice((curr) => !curr)}
            >
              Connect Private GitHub
            </Button>
          )}
        </Flex>
        {showConfigNotice && !session?.configured ? (
          <Text size="xs" tone="muted" className="mt-2">
            GitHub OAuth requires GITHUB_OAUTH_CLIENT_ID and
            GITHUB_OAUTH_CLIENT_SECRET in server environment variables. Public
            GitHub recaps work immediately without signing in.
          </Text>
        ) : null}
      </AlertDescription>
    </Alert>
  )
}
