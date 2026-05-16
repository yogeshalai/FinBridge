"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  ClipboardCheck,
  FileBarChart2,
  Building2,
  Users,
  Sparkles,
  History,
  Settings,
  Bot,
  Receipt,
  Menu,
  X,
} from "lucide-react";
import type { AppRole } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FinanceSpinner } from "@/components/ui/finance-loader";
import { useNavigation } from "@/components/dashboard/navigation-provider";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: AppRole[];
}

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["platform_admin","firm_admin","accountant","company_admin","uploader"] },
  { label: "Upload Invoice", href: "/upload", icon: Upload, roles: ["company_admin","uploader","firm_admin"] },
  { label: "Transactions", href: "/transactions", icon: Receipt, roles: ["firm_admin","accountant","company_admin","uploader"] },
  { label: "Review Queue", href: "/review", icon: ClipboardCheck, roles: ["firm_admin","accountant"] },
  { label: "Reports", href: "/reports", icon: FileBarChart2, roles: ["firm_admin","accountant","company_admin","uploader"] },
  { label: "AI Assistant", href: "/assistant", icon: Bot, roles: ["platform_admin","firm_admin","accountant","company_admin","uploader"] },
  { label: "Companies", href: "/companies", icon: Building2, roles: ["firm_admin"] },
  { label: "Team", href: "/team", icon: Users, roles: ["platform_admin", "firm_admin"] },
  { label: "Firms", href: "/firms", icon: Building2, roles: ["platform_admin"] },
  { label: "Audit Trail", href: "/audit", icon: History, roles: ["platform_admin","firm_admin","accountant","company_admin"] },
  { label: "Settings", href: "/settings", icon: Settings, roles: ["platform_admin","firm_admin","company_admin"] },
];

function SidebarNav({
  role,
  onNavigate,
}: {
  role: AppRole;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { navigateTo, pendingHref } = useNavigation();
  const items = NAV.filter((i) => i.roles.includes(role));

  function go(href: string) {
    navigateTo(href);
    onNavigate?.();
  }

  return (
    <>
      <div className="flex h-16 items-center gap-2 border-b px-5">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <Link
          href="/dashboard"
          prefetch
          onClick={(e) => {
            e.preventDefault();
            go("/dashboard");
          }}
          className="text-base font-semibold tracking-tight"
        >
          FinBridge<span className="text-primary">.</span>
        </Link>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {items.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const isPending = pendingHref === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              onClick={(e) => {
                e.preventDefault();
                go(item.href);
              }}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive || isPending
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {isPending ? (
                <FinanceSpinner />
              ) : (
                <item.icon className="h-4 w-4" />
              )}
              <span className={cn("flex-1", isPending && "opacity-80")}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-4">
        <div className="rounded-lg border bg-gradient-to-br from-primary/10 via-fuchsia-500/10 to-cyan-500/10 p-4">
          <p className="text-xs font-semibold">Need a hand?</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Ask the FinBridge AI assistant in natural language.
          </p>
          <Link
            href="/assistant"
            prefetch
            onClick={(e) => {
              e.preventDefault();
              go("/assistant");
            }}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Open assistant →
          </Link>
        </div>
      </div>
    </>
  );
}

export function Sidebar({ role }: { role: AppRole }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-background/95 backdrop-blur md:flex">
      <SidebarNav role={role} />
    </aside>
  );
}

export function MobileSidebar({ role }: { role: AppRole }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close drawer whenever the route changes (covers back/forward + nav clicks).
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Lock body scroll while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // The drawer is portalled to <body> so it escapes the topbar's
  // `backdrop-filter` containing block — otherwise `position: fixed; inset-y-0`
  // would be sized to the 64px topbar instead of the viewport.
  const drawer = mounted
    ? createPortal(
        <div className="md:hidden">
          <div
            onClick={() => setOpen(false)}
            className={cn(
              "fixed inset-0 z-[60] bg-background/70 backdrop-blur-sm transition-opacity",
              open ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            aria-hidden={!open}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            className={cn(
              "fixed inset-y-0 left-0 z-[70] flex h-screen w-72 max-w-[85%] flex-col border-r bg-background shadow-xl transition-transform duration-300 ease-out",
              open ? "translate-x-0" : "-translate-x-full",
            )}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarNav role={role} onNavigate={() => setOpen(false)} />
          </aside>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
      >
        <Menu className="h-4 w-4" />
      </button>
      {drawer}
    </>
  );
}
