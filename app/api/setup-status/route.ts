// GET /api/setup-status: checks how far the Supabase setup has got, from this
// computer's server, and returns only yes/no results (never a key). Used by
// the /setup-status page. It only works while developing (npm run dev).
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type Status = "ok" | "todo" | "manual";
interface Check {
  group: string;
  label: string;
  status: Status;
  detail: string;
  next?: string; // what to do, pointing at the installation guide's step
}

const TIMEOUT = 8000;

async function get(url: string, key: string, init: RequestInit = {}) {
  return fetch(url, {
    ...init,
    headers: { apikey: key, ...(init.headers || {}) },
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
  });
}

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Only available while developing" }, { status: 404 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const ref = url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/)?.[1] ?? null;
  const checks: Check[] = [];

  // 1. .env.local
  checks.push({
    group: "Your computer (.env.local)",
    label: "Supabase project URL",
    status: ref ? "ok" : "todo",
    detail: ref ? `Set. Project ref: ${ref}` : "Missing or not a supabase.co address",
    next: ref ? undefined : "Step C4: put NEXT_PUBLIC_SUPABASE_URL in .env.local",
  });
  const keyOk = key.startsWith("sb_publishable_");
  checks.push({
    group: "Your computer (.env.local)",
    label: "Supabase publishable key",
    status: keyOk ? "ok" : "todo",
    detail: keyOk ? "Set (value hidden)" : "Missing or not a publishable key",
    next: keyOk ? undefined : "Step C4: put NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local",
  });

  if (!ref || !keyOk) {
    return NextResponse.json({ ref, checkedAt: new Date().toISOString(), checks });
  }

  // 2. Sign-in settings (public information)
  try {
    const res = await get(`${url}/auth/v1/settings`, key);
    const s = await res.json();
    checks.push({
      group: "Supabase sign-in",
      label: "Project reachable with the publishable key",
      status: res.ok ? "ok" : "todo",
      detail: res.ok ? "Yes" : `No (HTTP ${res.status})`,
      next: res.ok ? undefined : "Check the URL and key in .env.local (Step C3/C4)",
    });
    if (res.ok) {
      checks.push({
        group: "Supabase sign-in",
        label: "Email and password sign-in",
        status: s.external?.email ? "ok" : "todo",
        detail: s.external?.email ? "On" : "Off",
        next: s.external?.email ? undefined : "Authentication > Sign In / Providers > Email: turn it on",
      });
      checks.push({
        group: "Supabase sign-in",
        label: "Confirm email turned off",
        status: s.mailer_autoconfirm ? "ok" : "todo",
        detail: s.mailer_autoconfirm ? "Off (new users can sign in right away)" : "Still on",
        next: s.mailer_autoconfirm ? undefined : "Step C6: Authentication > Sign In / Providers > turn off Confirm email",
      });
      checks.push({
        group: "Supabase sign-in",
        label: "Google sign-in",
        status: s.external?.google ? "ok" : "todo",
        detail: s.external?.google ? "On" : "Off",
        next: s.external?.google ? undefined : "Step D: create the Google OAuth client and turn on Google in Supabase",
      });
    }
  } catch {
    checks.push({
      group: "Supabase sign-in",
      label: "Project reachable with the publishable key",
      status: "todo",
      detail: "No answer (offline, or the project is paused)",
    });
  }
  checks.push({
    group: "Supabase sign-in",
    label: "Site URL and redirect URL",
    status: "manual",
    detail: "Can't be read with the publishable key",
    next: "Step C6: Authentication > URL Configuration: Site URL http://localhost:3000, redirect http://localhost:3000/**",
  });

  // 3. Database tables (created by npx supabase db push)
  for (const table of ["profiles", "expenses", "usage_tracking"]) {
    try {
      const res = await get(`${url}/rest/v1/${table}?select=*&limit=0`, key);
      const exists = res.ok;
      checks.push({
        group: "Database (Step G)",
        label: `Table ${table}`,
        status: exists ? "ok" : "todo",
        detail: exists ? "Exists" : "Not created yet",
        next: exists ? undefined : "Step C5 (link) then Step G: npx supabase db push",
      });
    } catch {
      checks.push({ group: "Database (Step G)", label: `Table ${table}`, status: "todo", detail: "No answer" });
    }
  }
  checks.push({
    group: "Database (Step G)",
    label: "Private receipts storage bucket",
    status: "manual",
    detail: "Private, so only visible after signing in",
    next: "After db push, check Storage in the Supabase dashboard",
  });

  // 4. Edge Functions: a function that isn't deployed answers 404.
  for (const fn of ["create-expense-with-ai", "create-stripe-session", "stripe-webhook"]) {
    try {
      const res = await get(`${url}/functions/v1/${fn}`, key, { method: "OPTIONS" });
      const deployed = res.status !== 404;
      checks.push({
        group: "Edge Functions (Step H)",
        label: fn,
        status: deployed ? "ok" : "todo",
        detail: deployed ? "Deployed" : "Not deployed yet",
        next: deployed
          ? undefined
          : `npx supabase functions deploy ${fn}${fn === "stripe-webhook" ? " --no-verify-jwt" : ""}`,
      });
    } catch {
      checks.push({ group: "Edge Functions (Step H)", label: fn, status: "todo", detail: "No answer" });
    }
  }

  // 5. Secret keys: they can't (and shouldn't) be read from here.
  for (const [label, step] of [
    ["OPENAI_API_KEY secret", "Step E: npx supabase secrets set OPENAI_API_KEY=..."],
    ["STRIPE_SECRET_KEY and STRIPE_PRICE_ID secrets", "Step F: npx supabase secrets set ..."],
    ["Vault secret named stripe", "Step F5: SQL Editor, select vault.create_secret(...)"],
    ["STRIPE_WEBHOOK_SECRET secret and the Stripe event destination", "Step H2/H3"],
  ]) {
    checks.push({
      group: "Secret keys (checked by you)",
      label,
      status: "manual",
      detail: "Secret: can't be checked from the app",
      next: step,
    });
  }

  return NextResponse.json({ ref, checkedAt: new Date().toISOString(), checks });
}
