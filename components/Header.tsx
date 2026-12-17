"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet, LogOut, UserCircle, Coins } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

// The bar at the top of every page. It has a white background and dark text,
// so it stays readable whatever the page behind it looks like.
const Header = () => {
  const { isLoggedIn, user, signOut } = useAuth();
  const pathname = usePathname();

  const navLink = (href: string, label: string, Icon: typeof UserCircle) => (
    <Link
      href={href}
      className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors hover:bg-slate-100 ${
        pathname === href ? "bg-emerald-50 text-emerald-800" : "text-slate-600"
      }`}
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href={isLoggedIn ? "/dashboard" : "/"}
          className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-700 text-white shadow-sm"><Coins className="h-5 w-5" /></span>
          <span>CentSort<span className="text-emerald-700">.</span></span>
        </Link>

        {isLoggedIn && (
          <nav className="flex items-center gap-1 sm:gap-2">
            {navLink("/dashboard", "My Expenses", Wallet)}
            {navLink("/profile", "Profile & Subscription", UserCircle)}
            {user && (
              <Link
                href="/profile"
                title="Your plan"
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${
                  user.subscription_plan === "premium"
                    ? "border-violet-200 bg-violet-50 text-violet-700"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {user.subscription_plan ?? "free"}
              </Link>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={signOut}
              className="ml-1"
            >
              <LogOut className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
