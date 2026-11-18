const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image. Vercel ignores this and
  // uses its own output, so the same config deploys both ways.
  output: 'standalone',
  // Course and blog cover images are plain URLs typed in by staff, so they are
  // rendered with <img> rather than next/image. Nothing to allow-list here.
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
