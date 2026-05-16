"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const DEMO_USERS = [
  { email: "platform@finbridge.demo", label: "Platform Admin" },
  { email: "admin@summitca.demo", label: "Firm Admin" },
  { email: "reviewer@summitca.demo", label: "Accountant" },
  { email: "admin@acme.demo", label: "Company Admin" },
  { email: "uploader@acme.demo", label: "Uploader" },
];

export function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      toast.success("Signed in");
      router.replace(next);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message ?? "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <Button
        type="submit"
        size="lg"
        variant="gradient"
        className="w-full"
        disabled={loading}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
      </Button>

      {process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS === "true" && (
        <div className="pt-2">
          <p className="text-center text-xs uppercase tracking-wider text-muted-foreground">
            Or pick a demo persona
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_USERS.map((u) => (
              <button
                key={u.email}
                type="button"
                onClick={() => setEmail(u.email)}
                className="rounded-md border bg-background px-2.5 py-1.5 text-left text-xs hover:border-primary/50 hover:bg-primary/5"
              >
                <div className="font-medium">{u.label}</div>
                <div className="truncate text-muted-foreground">{u.email}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
