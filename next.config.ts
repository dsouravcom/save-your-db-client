import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    async rewrites() {
        const apiUrl =
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

        return [
            {
                source: "/api/:path*",
                destination: `${apiUrl}/api/:path*`, // Proxy to Backend
            },
        ];
    },
};

export default nextConfig;
