import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

/**
 * What a page may load. Pages are built once and served as files, so inline scripts can't carry a one-time code;
 * script-src-attr still blocks every onerror= and onload= that would slip past lib/cleanHtml.ts.
 */
const csp = {
  "default-src": "'self'",
  // Scripts come from this site only. 'wasm-unsafe-eval': the OCR reader and some PDF picture decoders are WebAssembly.
  "script-src": `'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  "script-src-attr": "'none'",
  // The PDF reader, the OCR reader and the confetti run as workers made from our own code.
  "worker-src": "'self' blob:",
  "style-src": "'self' 'unsafe-inline'",
  "font-src": "'self' data:",
  // Documents may show pictures from any website, and exports read them again to put them in the file.
  "img-src": "'self' data: blob: https:",
  "media-src": "'self' data: blob: https:",
  "connect-src": `'self' data: blob: https:${dev ? " ws:" : ""}`,
  "frame-src": "'none'",
  "object-src": "'none'",
  "base-uri": "'self'",
  "form-action": "'self'",
  "frame-ancestors": "'self'",
};

const nextConfig: NextConfig = {
  // next dev would write extra files into this folder
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: Object.entries(csp).map(([k, v]) => `${k} ${v}`).join("; ") },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
