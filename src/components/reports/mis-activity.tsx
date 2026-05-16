"use client";

import { motion } from "framer-motion";
import {
  Activity,
  Brain,
  CheckCircle2,
  Eye,
  FileText,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, initials } from "@/lib/utils";
import type { AuditLog } from "@/lib/types";

const ACTION_META: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  report_upload: {
    label: "Report uploaded",
    icon: Upload,
    tone: "bg-primary/10 text-primary",
  },
  ai_processed: {
    label: "AI processed",
    icon: Brain,
    tone: "bg-fuchsia-500/10 text-fuchsia-500",
  },
  reviewed: {
    label: "Reviewed",
    icon: Eye,
    tone: "bg-amber-500/10 text-amber-500",
  },
  approved: {
    label: "Approved",
    icon: ShieldCheck,
    tone: "bg-emerald-500/10 text-emerald-500",
  },
  published: {
    label: "Published",
    icon: Send,
    tone: "bg-cyan-500/10 text-cyan-500",
  },
  report_generated: {
    label: "AI report generated",
    icon: FileText,
    tone: "bg-violet-500/10 text-violet-500",
  },
};

export function MisActivity({ audit }: { audit: AuditLog[] }) {
  const items = audit.slice(0, 6).map((a) => ({
    action: (ACTION_META[a.action] ? a.action : "report_upload") as keyof typeof ACTION_META,
    message: a.message ?? a.action.replace(/_/g, " "),
    author: "Workspace",
    ago: formatDateTime(a.created_at),
  }));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Activity feed
            </CardTitle>
            <CardDescription>Realtime updates across reports.</CardDescription>
          </div>
          <Badge variant="success" className="gap-1">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            Live
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-muted/20 p-6 text-center text-xs text-muted-foreground">
            No activity yet — uploads, approvals and publishes will stream in here.
          </p>
        ) : (
        <ol className="relative space-y-4 border-l border-dashed pl-6">
          {items.map((a, i) => {
            const meta = ACTION_META[a.action];
            const Icon = meta.icon;
            return (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className="relative"
              >
                <span
                  className={`absolute -left-[33px] top-0 grid h-6 w-6 place-items-center rounded-full border-2 border-background ${meta.tone}`}
                >
                  <Icon className="h-3 w-3" />
                </span>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{meta.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{a.message}</p>
                  </div>
                  <span className="shrink-0 text-[10px] text-muted-foreground">
                    {a.ago}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-gradient-to-br from-primary to-fuchsia-500 text-[8px] font-bold text-white">
                    {initials(a.author)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{a.author}</span>
                  {i === 0 && (
                    <Badge variant="primary" className="ml-1 h-3.5 px-1 text-[8px]">
                      <CheckCircle2 className="mr-0.5 h-2 w-2" /> NEW
                    </Badge>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>
        )}
      </CardContent>
    </Card>
  );
}
