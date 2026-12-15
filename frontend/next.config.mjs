const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image. Vercel ignores this and
  // uses its own output, so the same config deploys both ways.
  output: 'standalone',
  // Course and blog covers can be any URL typed in by staff, so they are
  // rendered with <img> rather than next/image. Nothing to allow-list here.
  eslint: { ignoreDuringBuilds: true },
  // Room for a 2 MB course cover plus the other form fields (the default is 1 MB).
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
};

export default nextConfig;
