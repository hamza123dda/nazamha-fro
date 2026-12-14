import type { NextConfig } from "next";

const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
const backendUrl = apiUrl.replace(/\/api$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // Keep the API's HttpOnly session and CSRF cookies on the app origin.
      {
        source: "/api/:path*",
        destination: `${apiUrl}/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${backendUrl}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
