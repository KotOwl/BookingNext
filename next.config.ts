import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Don't mark Prisma as external - let webpack handle TypeScript files
  // serverExternalPackages: ["@prisma/client"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Ensure webpack processes TypeScript files from .prisma/client
      config.resolve = config.resolve || {};
      config.resolve.extensionAlias = {
        ".js": [".ts", ".js", ".tsx", ".jsx"],
      };
      // Add .ts to resolve extensions
      config.resolve.extensions = [
        ...(config.resolve.extensions || []),
        ".ts",
        ".tsx",
      ];
      // Ensure .prisma/client files are processed by webpack
      config.module = config.module || {};
      config.module.rules = config.module.rules || [];
      config.module.rules.push({
        test: /\.prisma\/client\/.*\.ts$/,
        use: {
          loader: "next-swc-loader",
          options: {
            jsc: {
              parser: {
                syntax: "typescript",
              },
              transform: {
                react: {
                  runtime: "automatic",
                },
              },
            },
          },
        },
      });
    }
    return config;
  },
};

export default nextConfig;
