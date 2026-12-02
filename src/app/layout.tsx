import type { Metadata } from "next"
import { Geist_Mono, Outfit, Plus_Jakarta_Sans } from "next/font/google"

import { MotionProvider } from "@/components/providers/motion-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { Surface } from "@/components/ui/surface"
import { TooltipProvider } from "@/components/ui/tooltip"
import { APP_DESCRIPTION, APP_NAME, DEFAULT_APP_URL } from "@/config/app"
import { cn } from "@/lib/utils"

import "./globals.css"

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-yearbits-sans",
})

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-yearbits-heading",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-yearbits-mono",
})

export const metadata: Metadata = {
  metadataBase: new URL(DEFAULT_APP_URL),
  title: {
    default: `${APP_NAME} — Your GitHub, bit by bit.`,
    template: `%s · ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        plusJakartaSans.variable,
        outfit.variable,
        geistMono.variable,
        "font-sans"
      )}
    >
      <body className="flex min-h-svh flex-col bg-background text-foreground">
        <ThemeProvider>
          <MotionProvider>
            <TooltipProvider>
              <Surface as="main" className="flex-1">
                {children}
              </Surface>
              <Toaster />
            </TooltipProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
