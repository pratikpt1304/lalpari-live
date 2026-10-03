/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Prevents duplicate WS connects during local dev
  images: { unoptimized: true },
  ...(process.env.NEXT_EXPORT === "true" ? { output: "export" } : {}),
};

export default nextConfig;
