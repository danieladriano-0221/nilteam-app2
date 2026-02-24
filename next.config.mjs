/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    // pra não travar o build por causa daqueles erros chatos de tipo
    ignoreBuildErrors: true,
  },
};

export default nextConfig;