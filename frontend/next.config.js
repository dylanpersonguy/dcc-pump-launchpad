/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ["localhost"],
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api",
    NEXT_PUBLIC_DCC_NODE_URL: process.env.NEXT_PUBLIC_DCC_NODE_URL || "http://localhost:6869",
    NEXT_PUBLIC_TOKEN_FACTORY: process.env.NEXT_PUBLIC_TOKEN_FACTORY || "",
    NEXT_PUBLIC_BONDING_CURVE: process.env.NEXT_PUBLIC_BONDING_CURVE || "",
  },
};

module.exports = nextConfig;
