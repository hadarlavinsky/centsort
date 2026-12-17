"use client";

import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { RouteGuard } from "@/components/RouteGuard";
import { Toaster } from "@/components/ui/toaster";
import { DEMO_MODE } from "@/lib/demo";

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen bg-[#f5f7f4] text-slate-900 antialiased`}>
        <div className="flex flex-col min-h-screen">
          {DEMO_MODE && (
            <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm font-medium text-amber-900">
              Demo mode: sample data on this computer only. Not connected to Supabase,
              OpenAI or Stripe, and nothing is saved.
            </div>
          )}
          <Header />
          <main className="mx-auto w-full max-w-6xl flex-grow px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <RouteGuard>{children}</RouteGuard>
          </main>
          <Footer />
        </div>
        <Toaster />
      </body>
    </html>
  );
}
