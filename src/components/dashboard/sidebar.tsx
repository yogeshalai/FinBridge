"use client";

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

export function Sidebar({ role }: { role: AppRole }) {
  const pathname = usePathname();
  const { navigateTo, pendingHref } = useNavigation();
  const items = NAV.filter((i) => i.roles.includes(role));

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-background/95 backdrop-blur md:flex">
      <div className="flex h-16 items-center gap-2 border-b px-5">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <Link
          href="/dashboard"
          prefetch
          onClick={(e) => {
            e.preventDefault();
            navigateTo("/dashboard");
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
                navigateTo(item.href);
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
              navigateTo("/assistant");
            }}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Open assistant →
          </Link>
        </div>
      </div>
    </aside>
  );
}
