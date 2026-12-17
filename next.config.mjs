/** @type {import('next').NextConfig} */

// The build needs the Supabase URL. On Vercel, add it under
// Project Settings > Environment Variables (see docs/INSTALLATION_GUIDE.md, Step K).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!supabaseUrl || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set (.env.local on your computer, Environment Variables on Vercel)."
  );
}

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        // This becomes "[your-project-id].supabase.co"
        hostname: new URL(supabaseUrl).hostname,
        pathname: '**',
      },
    ],
  },
};

export default nextConfig;
