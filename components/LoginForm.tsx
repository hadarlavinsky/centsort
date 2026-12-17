import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { LogIn, Mail, Lock, Sparkles, ShieldCheck, ReceiptText } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const LoginForm = () => {
  const {
    email, password, handleLogin, handleGoogleLogin, handleSignup,
    setEmail, setPassword, error, isSignUpMode, setIsSignUpMode, clearError,
  } = useAuth();

  const toggleMode = () => {
    setIsSignUpMode(!isSignUpMode);
    clearError();
  };

  return (
    <section aria-label={isSignUpMode ? "Sign Up Form" : "Login Form"} className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_24px_80px_-38px_rgba(15,23,42,0.28)] lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative flex min-h-[470px] flex-col justify-between overflow-hidden bg-[#103c32] p-8 text-white sm:p-12 lg:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10 bg-emerald-400/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-white/10 bg-lime-300/10" />
        <div className="relative">
          <div className="mb-16 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50">
            <Sparkles className="h-3.5 w-3.5 text-lime-300" /> Your spending, in focus
          </div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.22em] text-emerald-200">A little more clarity</p>
          <h1 className="max-w-md text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            {isSignUpMode ? "Start with a clearer picture." : "Make sense of every dollar."}
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-emerald-50/75">
            Keep expenses organized, understand where your money goes, and find every receipt when you need it.
          </p>
        </div>
        <div className="relative mt-12 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
            <div className="mb-3 grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-lime-200"><ReceiptText className="h-4 w-4" /></div>
            <p className="text-sm font-medium">One simple log</p>
            <p className="mt-1 text-xs leading-5 text-emerald-50/65">A clear home for daily spending.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
            <div className="mb-3 grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-lime-200"><ShieldCheck className="h-4 w-4" /></div>
            <p className="text-sm font-medium">Private by design</p>
            <p className="mt-1 text-xs leading-5 text-emerald-50/65">Your account keeps your data yours.</p>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-4 bottom-24 hidden rotate-[-7deg] rounded-2xl border border-white/10 bg-white/[0.08] p-4 shadow-2xl backdrop-blur-md xl:block">
          <p className="text-[10px] uppercase tracking-widest text-emerald-100/70">This month</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">$1,284.50</p>
          <div className="mt-3 flex gap-1"><span className="h-1.5 w-14 rounded-full bg-lime-300"/><span className="h-1.5 w-8 rounded-full bg-emerald-300/60"/><span className="h-1.5 w-5 rounded-full bg-white/20"/></div>
        </div>
      </div>
      <div className="flex items-center justify-center p-7 sm:p-12 lg:p-14">
        <div className="w-full max-w-sm">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Welcome to CentSort</p>
          <h2 className="mb-2 text-3xl font-semibold tracking-tight text-slate-950">
            {isSignUpMode ? "Create your account" : "Welcome back"}
          </h2>
          <p className="mb-8 text-sm leading-6 text-slate-500">
            {isSignUpMode ? "A few details, then you’re ready to go." : "Sign in to pick up where you left off."}
          </p>
          <div className="space-y-5">
            <Button className="h-12 w-full rounded-xl bg-slate-950 text-sm font-medium shadow-sm hover:bg-slate-800" onClick={handleGoogleLogin}>
              <LogIn className="mr-2 h-4 w-4" /> Continue with Google
            </Button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200" /></div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-[11px] font-medium tracking-[0.14em] text-slate-400">Or use email</span>
              </div>
            </div>
            <form onSubmit={isSignUpMode ? (e) => { e.preventDefault(); handleSignup(); } : handleLogin} className="space-y-3.5">
              <div className="relative">
                <Input type="email" id="email" name="email" autoComplete="username email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12 rounded-xl border-slate-200 bg-slate-50/70 pr-10 focus-visible:ring-emerald-600" />
                <Mail className="absolute right-3 top-3.5 h-4 w-4 text-slate-400" />
              </div>
              <div className="relative">
                <Input type="password" id="password" name="password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="h-12 rounded-xl border-slate-200 bg-slate-50/70 pr-10 focus-visible:ring-emerald-600" />
                <Lock className="absolute right-3 top-3.5 h-4 w-4 text-slate-400" />
              </div>
              {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
              <Button type="submit" className="h-12 w-full rounded-xl bg-emerald-700 text-sm font-semibold shadow-sm hover:bg-emerald-800">
                <LogIn className="mr-2 h-4 w-4" /> {isSignUpMode ? "Create account" : "Sign in with email"}
              </Button>
            </form>
            <p className="pt-1 text-center text-sm text-slate-500">
              {isSignUpMode ? "Already have an account?" : "New to CentSort?"}{" "}
              <Link href="#" className="font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-4" onClick={toggleMode}>
                {isSignUpMode ? "Log in" : "Create an account"}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoginForm;
