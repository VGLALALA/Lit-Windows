import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // PGlite ships WASM + data files that must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // The seed data lives one level up (../data/seed), so trace from the repo root.
  outputFileTracingRoot: path.join(process.cwd(), ".."),
  outputFileTracingIncludes: { "/**": ["../data/seed/**"] },
};

export default nextConfig;
