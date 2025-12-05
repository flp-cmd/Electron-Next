import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  ...(isDev
    ? {}
    : {
        output: "export",
        assetPrefix: "./",
        images: {
          unoptimized: true,
        },
      }),
};

export default nextConfig;
