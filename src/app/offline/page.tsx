import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Offline — FinBridge",
  description: "You are offline. Reconnect to continue using FinBridge.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <div className="relative">
        <div className="absolute inset-0 blur-3xl opacity-40 bg-gradient-to-br from-blue-500 via-fuchsia-500 to-cyan-500 rounded-full" />
        <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-blue-500 via-fuchsia-500 to-cyan-500" />
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="text-3xl font-semibold tracking-tight">You&apos;re offline</h1>
        <p className="text-muted-foreground">
          FinBridge needs a network connection to sync invoices, transactions,
          and your AI assistant. We&apos;ll reconnect automatically when you&apos;re
          back online.
        </p>
      </div>
      <a
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
      >
        Try again
      </a>
    </main>
  );
}
