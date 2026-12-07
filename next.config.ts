import type { NextConfig } from "next";

// Browser security rules sent with every page.
const securityHeaders = [
  // Only ever load this site over HTTPS, for the next 2 years.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // No other website may show these pages inside a frame (stops click-jacking tricks).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  // Browsers must not guess file types (stops a disguised upload running as a script).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites only learn that a visitor came from here, not which page.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site never needs the camera, microphone or location.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  // Kept simple on purpose: pages render per request unless they are fully static.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Don't advertise that the site runs on Next.js.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
