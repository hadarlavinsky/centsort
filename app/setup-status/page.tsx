"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, Hand, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Check {
  group: string;
  label: string;
  status: "ok" | "todo" | "manual";
  detail: string;
  next?: string;
}

interface StatusReply {
  ref: string | null;
  checkedAt: string;
  checks: Check[];
  error?: string;
}

const ICON = {
  ok: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Done" />,
  todo: <CircleDashed className="h-4 w-4 shrink-0 text-amber-500" aria-label="To do" />,
  manual: <Hand className="h-4 w-4 shrink-0 text-gray-400" aria-label="Check by hand" />,
};

// A checklist of the setup, for developers. It never shows a key.
export default function SetupStatus() {
  const [reply, setReply] = useState<StatusReply | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/setup-status", { cache: "no-store" });
      setReply(await res.json());
    } catch {
      setReply({ ref: null, checkedAt: new Date().toISOString(), checks: [], error: "Couldn't run the checks" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const checks = reply?.checks ?? [];
  const groups = Array.from(new Set(checks.map((c) => c.group)));
  const done = checks.filter((c) => c.status === "ok").length;
  const todo = checks.filter((c) => c.status === "todo").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Setup status</h1>
          <p className="text-sm text-gray-500">
            What CentSort can check about its services. Keys are never shown.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Check again
        </Button>
      </div>

      {reply?.error && <p className="text-sm text-red-600">{reply.error}</p>}

      {reply && !reply.error && (
        <p className="rounded-md bg-gray-50 px-3 py-2 text-sm">
          <b>{done}</b> done · <b>{todo}</b> to do · checked{" "}
          {new Date(reply.checkedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
          {reply.ref && (
            <>
              {" "}
              · project <code className="text-xs">{reply.ref}</code>
            </>
          )}
        </p>
      )}

      {groups.map((group) => (
        <section key={group}>
          <h2 className="mb-1.5 text-sm font-semibold uppercase tracking-wide text-gray-500">{group}</h2>
          <ul className="divide-y rounded-md border">
            {checks
              .filter((c) => c.group === group)
              .map((c) => (
                <li key={c.label} className="flex gap-3 px-3 py-2 text-sm">
                  <span className="pt-0.5">{ICON[c.status]}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap justify-between gap-x-3">
                      <span className="font-medium">{c.label}</span>
                      <span className="text-gray-600">{c.detail}</span>
                    </div>
                    {c.next && <p className="text-xs text-gray-500">Next: {c.next}</p>}
                  </div>
                </li>
              ))}
          </ul>
        </section>
      ))}

      <p className="text-xs text-gray-500">
        ✅ done · ◌ to do · ✋ check by hand (secrets can&apos;t be read from the app). The steps are in
        docs/INSTALLATION_GUIDE.md.
      </p>
    </div>
  );
}
