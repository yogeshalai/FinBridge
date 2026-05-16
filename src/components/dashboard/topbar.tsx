"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Bell, LogOut, Moon, Search, Sun } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { initials } from "@/lib/utils";
import { ROLE_LABEL } from "@/lib/roles";
import type { Profile } from "@/lib/types";
import { NotificationBell } from "./notification-bell";
import { MobileSidebar } from "./sidebar";

export function Topbar({ profile }: { profile: Profile }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { theme, setTheme } = useTheme();

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const lastPushedRef = useRef(query);

  // Keep input in sync if the URL changes externally (back/forward, link nav).
  useEffect(() => {
    const urlQ = searchParams.get("q") ?? "";
    if (urlQ !== lastPushedRef.current) {
      setQuery(urlQ);
      lastPushedRef.current = urlQ;
    }
  }, [searchParams]);

  // Debounced URL sync — drives the filter without lagging every keystroke.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === lastPushedRef.current) return;
    const t = setTimeout(() => {
      lastPushedRef.current = trimmed;
      const params = new URLSearchParams(searchParams.toString());
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      const target = pathname === "/transactions" ? pathname : "/transactions";
      const qs = params.toString();
      router.replace(qs ? `${target}?${qs}` : target);
    }, 250);
    return () => clearTimeout(t);
  }, [query, pathname, router, searchParams]);

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur md:px-6">
      <MobileSidebar role={profile.role} />
      <form
        className="relative max-w-md flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = query.trim();
          lastPushedRef.current = trimmed;
          const params = new URLSearchParams(searchParams.toString());
          if (trimmed) params.set("q", trimmed);
          else params.delete("q");
          const qs = params.toString();
          router.push(qs ? `/transactions?${qs}` : "/transactions");
        }}
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search invoices, vendors, transactions…"
          className="h-9 pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>

      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
        >
          <Sun className="h-4 w-4 dark:hidden" />
          <Moon className="hidden h-4 w-4 dark:block" />
        </Button>

        <NotificationBell userId={profile.id} />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-lg border bg-card px-2 py-1 text-sm hover:bg-accent">
              <Avatar className="h-7 w-7">
                <AvatarFallback>{initials(profile.full_name ?? profile.email)}</AvatarFallback>
              </Avatar>
              <div className="hidden text-left md:block">
                <div className="text-sm font-medium leading-tight">
                  {profile.full_name ?? profile.email}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {ROLE_LABEL[profile.role]}
                </div>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="font-medium">{profile.full_name}</div>
              <div className="text-xs text-muted-foreground">{profile.email}</div>
              <Badge variant="primary" className="mt-2">
                {ROLE_LABEL[profile.role]}
              </Badge>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut}>
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
