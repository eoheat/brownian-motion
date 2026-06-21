/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack(config, { isServer }) {
    // Web Workers expect `self` as the global object. Apply this ONLY to the
    // client/worker build — forcing it on the server build breaks Node chunk
    // loading (`self` is undefined in Node), which fails `next build`.
    if (!isServer) {
      config.output.globalObject = 'self';
    }
    return config;
  },
};

export default nextConfig;
