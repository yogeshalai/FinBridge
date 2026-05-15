"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { Activity } from "lucide-react";
import type { AuditLog } from "@/lib/types";

export function RecentActivity({ audit }: { audit: AuditLog[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
        <CardDescription>Audit timeline across your workspace</CardDescription>
      </CardHeader>
      <CardContent>
        {audit.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <ol className="relative space-y-4 border-l pl-6">
            {audit.map((a) => (
              <li key={a.id} className="relative">
                <span className="absolute -left-[29px] top-1 grid h-5 w-5 place-items-center rounded-full border bg-background">
                  <Activity className="h-2.5 w-2.5 text-primary" />
                </span>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium capitalize">
                    {a.action.replace(/_/g, " ")}{" "}
                    {a.entity_type && (
                      <span className="text-muted-foreground">· {a.entity_type}</span>
                    )}
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(a.created_at)}
                  </span>
                </div>
                {a.message && (
                  <p className="mt-1 text-xs text-muted-foreground">{a.message}</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
