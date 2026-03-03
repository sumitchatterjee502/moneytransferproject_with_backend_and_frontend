import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    ignoreDuringBuilds: true,
  },

  typescript: {
    ignoreBuildErrors: true
  },
    images: {
      remotePatterns: [
        {
          protocol: 'http',
          hostname: 'localhost',
          port: '3002',
          pathname: '/public/images/uploads/**',
        },
        // Add other domains if needed
        {
          protocol: 'https',
          hostname: 'sendbe.dapl.live',
          port: '',
          pathname: '/Public/Images/uploads/**',
        }
      ],
      unoptimized: true,
    },

  async headers() {
    return [
      {
        source: '/(.*)',
        
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'no-referrer-when-downgrade', // or 'origin', 'unsafe-url', etc.

          },
        ],

      },
    ];
    
  },
};

export default nextConfig;
