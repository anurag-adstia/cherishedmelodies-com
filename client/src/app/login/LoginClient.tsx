"use client";

import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Logo } from "@/components/brand/Logo";

export function LoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);

  const signIn = async (method: "google" | "email") => {
    setBusy(method);
    await new Promise((r) => setTimeout(r, 900));
    router.push("/dashboard");
  };

  return (
    <div className="w-full rounded-3xl border border-border bg-elevated p-8 shadow-card">
      <Logo size={36} wordmarkClassName="text-lg" />
      <h1 className="mt-6 text-2xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-sm text-fg-muted">Sign in to see your songs and continue any drafts.</p>

      <Button
        variant="outline"
        className="mt-6 w-full"
        size="lg"
        loading={busy === "google"}
        onClick={() => signIn("google")}
        icon={
          <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
            <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
          </svg>
        }
      >
        Continue with Google
      </Button>

      <div className="my-6 flex items-center gap-3 text-xs text-fg-subtle">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void signIn("email");
        }}
        className="space-y-4"
      >
        <Field label="Email" htmlFor="email">
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
        <Button type="submit" className="w-full" size="lg" loading={busy === "email"} icon={<Mail className="size-4" />}>
          Send magic link
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-fg-subtle">Mock sign-in. Any input takes you to the demo account.</p>
    </div>
  );
}
