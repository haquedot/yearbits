"use client";

import * as React from "react";
import { Lock, LogOut, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AppLink } from "@/components/ui/app-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Flex } from "@/components/ui/flex";
import { Text } from "@/components/ui/text";

interface SessionState {
  configured: boolean;
  authenticated: boolean;
  username?: string;
}

export function PrivateGitHubConnect() {
  const [session, setSession] = React.useState<SessionState | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/auth/github/session")
      .then((res) => (res.ok ? (res.json() as Promise<SessionState>) : null))
      .then((data) => {
        if (active && data) {
          setSession(data);
        }
      })
      .catch(() => {
        // Ignore transient session check errors
      });
    return () => {
      active = false;
    };
  }, []);

  if (!session || !session.configured) {
    return null;
  }

  const handleDisconnect = async () => {
    setBusy(true);
    try {
      await fetch("/api/auth/github/logout", { method: "POST" });
      setSession({ configured: true, authenticated: false });
    } finally {
      setBusy(false);
    }
  };

  if (session.authenticated && session.username) {
    return (
      <Alert>
        <ShieldCheck className="h-4 w-4" />
        <AlertTitle>
          <Flex align="center" gap="sm" wrap="wrap">
            <Text as="span">Connected as @{session.username}</Text>
            <Badge variant="secondary">Private Contributions Enabled</Badge>
          </Flex>
        </AlertTitle>
        <AlertDescription>
          <Flex align="center" justify="between" gap="md" wrap="wrap">
            <Text as="span" size="sm">
              Your own GitHub recap can include private repository activity.
            </Text>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={handleDisconnect}
            >
              <LogOut className="h-3.5 w-3.5" />
              Disconnect
            </Button>
          </Flex>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert>
      <Lock className="h-4 w-4" />
      <AlertTitle>Include Private Contributions (Optional)</AlertTitle>
      <AlertDescription>
        <Flex align="center" justify="between" gap="md" wrap="wrap">
          <Text as="span" size="sm">
            Sign in with GitHub (`read:user`) to include your own private
            contributions.
          </Text>
          <AppLink href="/api/auth/github/login" variant="outline" size="sm">
            Connect Private GitHub
          </AppLink>
        </Flex>
      </AlertDescription>
    </Alert>
  );
}

