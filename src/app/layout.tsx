import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "FinBridge — AI-powered financial data exchange",
  description:
    "A multi-tenant platform that connects companies with their accounting firms. Upload invoices, let Claude AI extract them, and ship clean transactions in seconds.",
  applicationName: "FinBridge",
  authors: [{ name: "FinBridge" }],
  keywords: [
    "fintech",
    "accounting",
    "multi-tenant",
    "AI invoice extraction",
    "Claude",
    "Supabase",
  ],
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
