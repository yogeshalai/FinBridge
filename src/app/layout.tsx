import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { PwaManager } from "@/components/pwa/pwa-manager";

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
  appleWebApp: {
    capable: true,
    title: "FinBridge",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
    apple: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>
          {children}
          <PwaManager />
        </Providers>
      </body>
    </html>
  );
}
