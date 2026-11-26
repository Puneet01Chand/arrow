import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Admin uploads are delivered from ImageKit; starter artwork ships in /public.
    remotePatterns: [{ protocol: "https", hostname: "ik.imagekit.io", pathname: "/**" }],
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The store, admin and previews have separate root layouts (app/global-not-found.tsx).
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // The 3D home page's GLSL shaders are imported as plain strings.
      "*.{frag,vert,glsl}": {
        loaders: ["raw-loader"],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
