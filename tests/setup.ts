import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// jsdom doesn't implement these but Next/Radix touch them
if (typeof window !== "undefined") {
  // matchMedia
  window.matchMedia =
    window.matchMedia ||
    ((q: string) => ({
      matches: false,
      media: q,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    } as any));

  // ResizeObserver
  // @ts-expect-error - test polyfill
  window.ResizeObserver =
    window.ResizeObserver ||
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };

  // IntersectionObserver
  // @ts-expect-error - test polyfill
  window.IntersectionObserver =
    window.IntersectionObserver ||
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    };
}

// Default env so server-only modules don't crash at import
process.env.NEXT_PUBLIC_SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "anon-test-key";
process.env.SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || "service-role-test-key";
process.env.ANTHROPIC_API_KEY =
  process.env.ANTHROPIC_API_KEY || "sk-ant-test";
