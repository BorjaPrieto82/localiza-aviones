import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exportación estática para alojarla en /aviones (Apache, sin Node).
  output: "export",
  basePath: "/aviones",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
