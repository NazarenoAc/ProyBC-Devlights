import type { NextConfig } from 'next';

const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
    reactStrictMode: true,
    allowedDevOrigins: ['192.168.*.*'],
    async rewrites() {
        return [
        {
            source: '/api/:path*',
            destination: `${backendUrl}/api/:path*`,
        },
        {
            // Real time: Socket.IO also goes through the same origin.
            source: '/socket.io/:path*',
            destination: `${backendUrl}/socket.io/:path*`,
        },
        ];
    },
};

export default nextConfig;