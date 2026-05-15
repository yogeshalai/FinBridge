"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { FinanceLoader } from "@/components/ui/finance-loader";

interface NavCtxValue {
  navigateTo: (href: string) => void;
  pendingHref: string | null;
}

const NavCtx = createContext<NavCtxValue>({
  navigateTo: () => {},
  pendingHref: null,
});

/**
 * Provides navigation state to the dashboard tree. Wrap the *entire*
 * dashboard (Sidebar + Topbar + content) so every consumer gets the
 * real context value. Use <NavigationContent> to gate the content
 * area that should swap to the loader while navigation is pending.
 */
export function NavigationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  // clear pending state once we've arrived
  useEffect(() => {
    if (
      pendingHref &&
      (pathname === pendingHref || pathname.startsWith(pendingHref + "/"))
    ) {
      setPendingHref(null);
    }
  }, [pathname, pendingHref]);

  // safety net — never get stuck on the loader
  useEffect(() => {
    if (!pendingHref) return;
    const t = setTimeout(() => setPendingHref(null), 8000);
    return () => clearTimeout(t);
  }, [pendingHref]);

  function navigateTo(href: string) {
    if (href === pathname) return;
    setPendingHref(href);
    router.push(href);
  }

  return (
    <NavCtx.Provider value={{ navigateTo, pendingHref }}>
      {children}
    </NavCtx.Provider>
  );
}

/**
 * Swaps its children with the FinanceLoader while a navigation
 * triggered via `navigateTo` is in flight.
 */
export function NavigationContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { pendingHref } = useContext(NavCtx);
  return pendingHref ? (
    <FinanceLoader message="Loading your financials…" />
  ) : (
    children
  );
}

export function useNavigation() {
  return useContext(NavCtx);
}
