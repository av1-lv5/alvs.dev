/**
 * A flat, unranked list of technologies that have crossed my radar — things
 * I know, things I want to learn, things I'm just keeping an eye on. No
 * status, no categories, just names. Kept alphabetical; the page also sorts it.
 */
export const radar: string[] = [
  "Astro",
  "Base UI",
  "Bash",
  "bat",
  "Better Auth",
  "Biome",
  "Bruno",
  "Bun",
  "Claude Code",
  "Clerk",
  "Cloudflare D1",
  "Cloudflare KV",
  "Cloudflare R2",
  "Cloudflare Workers",
  "Cloudinary",
  "CodeRabbit",
  "Codex",
  "Convex",
  "Curl",
  "Cursor",
  "Docker",
  "Drizzle",
  "Expo",
  "ffmpeg",
  "Fumadocs",
  "fzf",
  "Ghostty",
  "GoatCounter",
  "Google Maps JS API",
  "GPUI",
  "Gulp",
  "herdr",
  "Hermes",
  "Hex",
  "Hono",
  "HTMX",
  "lazygit",
  "Lemon Squeezy",
  "Mapbox",
  "Mintlify",
  "Mixpanel",
  "MongoDB",
  "Motion",
  "Mux",
  "n8n",
  "Nanostores",
  "Neon",
  "Netlify",
  "Next.js",
  "ngrok",
  "nvm",
  "Nx",
  "OpenCode",
  "Paddle",
  "Pandoc",
  "Paper",
  "Partytown",
  "Payload CMS",
  "Pi Agent",
  "PlanetScale",
  "Playwright",
  "pnpm",
  "Podman",
  "Polar",
  "PostHog",
  "Postman",
  "Puppeteer",
  "PyTorch",
  "Radix UI",
  "Razorpay",
  "React",
  "React Aria",
  "React Email",
  "React Hook Form",
  "React Native",
  "React Query",
  "Remote workflows",
  "Remotion",
  "Resend",
  "RevenueCat",
  "ripgrep",
  "Rolldown",
  "Sanity",
  "Segment Anything Model",
  "Sentry",
  "Serwist",
  "shadcn/ui",
  "SolidJS",
  "starship",
  "Supabase",
  "Svelte",
  "SvelteKit",
  "T3 Code",
  "Tailscale",
  "Tailwind CSS",
  "TanStack Form",
  "TanStack Router",
  "TanStack Start",
  "Tesseract.js",
  "Transformers.js",
  "tRPC",
  "Turso",
  "Typesense",
  "Vercel",
  "Vite",
  "Vitest",
  "Warp",
  "Whisper",
  "Zed",
  "Zero Sync",
  "Zod",
  "zoxide",
  "Zustand",
];

/**
 * Catches near-duplicates ("Next.js" vs "next js") that a plain Set check
 * would miss, since casing/spacing/punctuation drift is the likely way this
 * list grows a duplicate. Throws at import time so dev/build fails loudly
 * instead of silently accumulating dupes.
 */
function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const seen = new Map<string, string>();
for (const item of radar) {
  const key = normalize(item);
  const existing = seen.get(key);
  if (existing) {
    throw new Error(
      `radar.ts: "${item}" duplicates "${existing}" (normalize to "${key}")`,
    );
  }
  seen.set(key, item);
}
