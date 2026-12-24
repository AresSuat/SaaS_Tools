/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg", "stripe"],
  devIndicators: false,
};

export default nextConfig;
