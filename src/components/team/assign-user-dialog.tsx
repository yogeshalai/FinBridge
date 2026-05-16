"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AppRole } from "@/lib/types";

interface AssignableProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  firm_id: string | null;
  company_id: string | null;
}

const UNASSIGNED = "__none__";

export function AssignUserDialog({
  profile,
  firms,
  companies,
  viewerRole,
  viewerFirmId,
  triggerLabel = "Assign",
}: {
  profile: AssignableProfile;
  firms: { id: string; name: string }[];
  companies: { id: string; name: string; firm_id: string }[];
  viewerRole: AppRole;
  viewerFirmId: string | null;
  triggerLabel?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [firmId, setFirmId] = useState<string>(profile.firm_id ?? UNASSIGNED);
  const [companyId, setCompanyId] = useState<string>(
    profile.company_id ?? UNASSIGNED,
  );
  const [role, setRole] = useState<AppRole>(profile.role);
  const [saving, setSaving] = useState(false);

  const isFirmAdminViewer = viewerRole === "firm_admin";
  const firmsOptions = isFirmAdminViewer
    ? firms.filter((f) => f.id === viewerFirmId)
    : firms;

  const companyOptions = useMemo(() => {
    if (firmId === UNASSIGNED) return companies;
    return companies.filter((c) => c.firm_id === firmId);
  }, [companies, firmId]);

  function onFirmChange(v: string) {
    setFirmId(v);
    // If the selected company no longer matches the firm, clear it
    if (v !== UNASSIGNED) {
      const stillValid = companies.some(
        (c) => c.id === companyId && c.firm_id === v,
      );
      if (!stillValid) setCompanyId(UNASSIGNED);
    }
  }

  async function onSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/profiles/${profile.id}/assign`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          firm_id: firmId === UNASSIGNED ? null : firmId,
          company_id: companyId === UNASSIGNED ? null : companyId,
          role,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "Failed to update");
      toast.success("Assignment updated");
      setOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to update");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign user</DialogTitle>
          <DialogDescription>
            Set the firm, company, and role for{" "}
            <span className="font-medium">
              {profile.full_name ?? profile.email}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Firm</Label>
            <Select value={firmId} onValueChange={onFirmChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select a firm" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED}>— Unassigned —</SelectItem>
                {firmsOptions.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Company</Label>
            <Select value={companyId} onValueChange={setCompanyId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a company" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED}>— No company —</SelectItem>
                {companyOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              Required for company_admin and uploader roles. Firm-only roles
              (firm_admin, accountant) can leave this empty.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as AppRole)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="firm_admin">Firm admin</SelectItem>
                <SelectItem value="accountant">Accountant</SelectItem>
                <SelectItem value="company_admin">Company admin</SelectItem>
                <SelectItem value="uploader">Uploader</SelectItem>
                {viewerRole === "platform_admin" && (
                  <SelectItem value="platform_admin">Platform admin</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button onClick={onSave} disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Save assignment"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
