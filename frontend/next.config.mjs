/** @type {import('next').NextConfig} */
const isStaticExport =
  process.env.NEXT_EXPORT === "true" ||
  process.env.npm_lifecycle_event === "build:static";

const nextConfig = {
  reactStrictMode: false, // Prevents duplicate WS connects during local dev
  images: { unoptimized: true },
  ...(isStaticExport ? { output: "export" } : {}),
};

export default nextConfig;
