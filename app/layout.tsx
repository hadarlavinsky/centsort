"use client";

import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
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
      <body
        className={`${inter.className} bg-gradient-to-br from-emerald-600 to-teal-700 min-h-screen`}
      >
        <div className="flex flex-col min-h-screen">
          {DEMO_MODE && (
            <div className="bg-amber-300 px-4 py-1.5 text-center text-sm font-medium text-amber-950">
              Demo mode: sample data on this computer only. Not connected to Supabase,
              OpenAI or Stripe, and nothing is saved.
            </div>
          )}
          <Header />
          <main className="flex-grow container mx-auto px-4 py-8">
            <Card className="w-full max-w-2xl mx-auto">
              <CardContent className="p-6">
                <RouteGuard>{children}</RouteGuard>
              </CardContent>
            </Card>
          </main>
          <Footer />
        </div>
        <Toaster />
      </body>
    </html>
  );
}
