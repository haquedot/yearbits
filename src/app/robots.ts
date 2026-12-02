import type { MetadataRoute } from "next"

import { normalizeAppUrl } from "@/config/app"

export default function robots(): MetadataRoute.Robots {
  const baseUrl = normalizeAppUrl(process.env.APP_URL)

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/github", "/about", "/privacy", "/terms"],
        disallow: ["/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}

