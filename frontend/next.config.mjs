const nextConfig = {
  reactStrictMode: true,
  // Course and blog cover images are plain URLs typed in by staff, so they are
  // rendered with <img> rather than next/image. Nothing to allow-list here.
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
