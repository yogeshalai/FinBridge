import Link from "next/link";
import { Sparkles } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="border-t border-border/50 bg-background/50 py-10">
      <div className="container flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-primary via-fuchsia-500 to-cyan-500">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold">FinBridge</span>
          <span className="text-xs text-muted-foreground">
            · AI financial data exchange
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Built for the FinBridge Hackathon · © {new Date().getFullYear()}
        </p>
        <div className="flex items-center gap-5 text-sm text-muted-foreground">
          <Link href="/login">Login</Link>
          <Link href="/signup">Signup</Link>
          <a href="https://anthropic.com" target="_blank" rel="noreferrer">
            Built with Claude
          </a>
        </div>
      </div>
    </footer>
  );
}
