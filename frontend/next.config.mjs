/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pino-pretty", "lokijs", "encoding"],
  turbopack: {},
};

export default nextConfig;
