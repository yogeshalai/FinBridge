"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Building, Plus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";

export function FirmsPanel({ firms }: { firms: any[] }) {
  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Accounting firms
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Onboarded firms across the FinBridge platform.
          </p>
        </div>
        <AddFirmDialog />
      </header>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {firms.map((f) => (
          <Card key={f.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-primary/80 to-cyan-500 text-white">
                    <Building className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{f.name}</CardTitle>
                    <CardDescription className="text-xs">@{f.slug}</CardDescription>
                  </div>
                </div>
                <Badge variant={f.is_active ? "success" : "destructive"}>
                  {f.is_active ? "Active" : "Disabled"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{f.contact_email}</p>
              <p className="mt-1 text-xs text-muted-foreground">{f.address ?? "—"}</p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <KV k="Companies" v={String(f.companies?.length ?? 0)} />
                <KV k="Onboarded" v={formatDate(f.created_at)} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</p>
      <p className="font-medium">{v}</p>
    </div>
  );
}

function AddFirmDialog() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "", contact_email: "", address: "" });

  async function submit() {
    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("firms").insert(form);
      if (error) throw error;
      toast.success("Firm onboarded");
      setOpen(false);
      location.reload();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="gradient"><Plus className="h-4 w-4" /> Add firm</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Onboard accounting firm</DialogTitle>
          <DialogDescription>
            Firms manage their own accountants and client companies.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Slug</Label>
            <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="acme-ca" />
          </div>
          <div className="space-y-1.5">
            <Label>Contact email</Label>
            <Input value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Address</Label>
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
        </div>
        <Button variant="gradient" disabled={saving || !form.name || !form.slug} onClick={submit}>
          {saving ? "Creating…" : "Create firm"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
