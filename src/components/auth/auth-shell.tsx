"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, ShieldCheck, ScanLine, Bot } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-mesh opacity-60" />
      <div className="pointer-events-none absolute inset-0 -z-10 grid-bg opacity-20" />

      <div className="grid min-h-screen lg:grid-cols-2">
        {/* hero panel */}
        <div className="relative hidden flex-col justify-between p-12 lg:flex">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            FinBridge
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <h2 className="max-w-md text-3xl font-bold tracking-tight">
              The AI back-office for accounting firms and their clients.
            </h2>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <Bullet icon={ScanLine}>
                Claude Vision extracts every invoice into structured JSON.
              </Bullet>
              <Bullet icon={ShieldCheck}>
                Multi-tenant by design — Postgres RLS keeps companies isolated.
              </Bullet>
              <Bullet icon={Bot}>
                Ask "show unpaid invoices this month" — get an answer.
              </Bullet>
            </ul>
            <div className="rounded-xl border bg-card/60 p-5 text-sm backdrop-blur">
              <p className="font-semibold">Demo accounts</p>
              <ul className="mt-2 grid gap-1 font-mono text-xs text-muted-foreground">
                <li>platform@finbridge.demo</li>
                <li>admin@summitca.demo</li>
                <li>reviewer@summitca.demo</li>
                <li>admin@acme.demo</li>
                <li>uploader@acme.demo</li>
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                Password for all: <span className="font-mono">Demo@12345</span>
              </p>
            </div>
          </motion.div>

          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} FinBridge · Hackathon edition
          </p>
        </div>

        {/* form panel */}
        <div className="flex items-center justify-center p-6 lg:p-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md space-y-6 rounded-2xl border bg-card/80 p-8 shadow-xl backdrop-blur"
          >
            <div className="text-center">
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
            </div>
            {children}
            {footer && <div className="pt-2">{footer}</div>}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function Bullet({
  icon: Icon,
  children,
}: {
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span>{children}</span>
    </li>
  );
}
