"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Building2, Plus, Settings2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { BusinessType } from "@/lib/types";

const BIZ: { value: BusinessType; label: string; defaults: { name: string; code: string }[] }[] = [
  {
    value: "manufacturing",
    label: "Manufacturing",
    defaults: [
      { name: "Raw Materials", code: "RM" },
      { name: "Utilities", code: "UTIL" },
      { name: "Salaries & Wages", code: "SAL" },
      { name: "Logistics", code: "LOG" },
      { name: "Sales Revenue", code: "REV" },
    ],
  },
  {
    value: "it_services",
    label: "IT / Software",
    defaults: [
      { name: "Software Subscriptions", code: "SUB" },
      { name: "Cloud & Hosting", code: "CLD" },
      { name: "Salaries", code: "SAL" },
      { name: "Travel", code: "TRV" },
      { name: "Client Revenue", code: "REV" },
    ],
  },
  {
    value: "services",
    label: "Services",
    defaults: [
      { name: "Office Expenses", code: "OFF" },
      { name: "Salaries", code: "SAL" },
      { name: "Marketing", code: "MKT" },
      { name: "Client Revenue", code: "REV" },
    ],
  },
  {
    value: "retail",
    label: "Retail",
    defaults: [
      { name: "Inventory Purchases", code: "INV" },
      { name: "Rent & Utilities", code: "RNT" },
      { name: "Salaries", code: "SAL" },
      { name: "Store Sales", code: "REV" },
    ],
  },
  {
    value: "trading",
    label: "Trading",
    defaults: [
      { name: "Goods Purchased", code: "GP" },
      { name: "Logistics", code: "LOG" },
      { name: "Sales Revenue", code: "REV" },
    ],
  },
  { value: "healthcare", label: "Healthcare", defaults: [
    { name: "Medical Supplies", code: "MED" },
    { name: "Salaries", code: "SAL" },
    { name: "Equipment", code: "EQP" },
    { name: "Patient Revenue", code: "REV" },
  ] },
  { value: "other", label: "Other", defaults: [] },
];

export function CompaniesPanel({
  companies,
  firmId,
}: {
  companies: any[];
  firmId: string;
}) {
  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Companies</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Onboard a new client company and configure payment heads.
          </p>
        </div>
        <AddCompanyDialog firmId={firmId} />
      </header>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {companies.length === 0 && (
          <Card className="col-span-full p-10 text-center text-sm text-muted-foreground">
            No companies yet. Add one to start receiving uploads.
          </Card>
        )}
        {companies.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-primary/80 to-fuchsia-500 text-white">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{c.name}</CardTitle>
                    <CardDescription>{c.legal_name ?? "—"}</CardDescription>
                  </div>
                </div>
                <Badge variant="outline" className="capitalize">
                  {String(c.business_type).replace("_", " ")}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <KV k="GSTIN" v={c.gstin ?? "—"} />
                <KV k="PAN" v={c.pan ?? "—"} />
                <KV k="Email" v={c.contact_email ?? "—"} />
                <KV k="Industry" v={c.industry ?? "—"} />
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Payment heads ({c.payment_heads?.length ?? 0})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {c.payment_heads?.map((h: any) => (
                    <Badge
                      key={h.id}
                      variant={h.is_income ? "success" : "primary"}
                    >
                      {h.name}
                    </Badge>
                  ))}
                  {(!c.payment_heads || c.payment_heads.length === 0) && (
                    <span className="text-xs text-muted-foreground">
                      No heads configured
                    </span>
                  )}
                </div>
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

function AddCompanyDialog({ firmId }: { firmId: string }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    legal_name: "",
    gstin: "",
    pan: "",
    business_type: "services" as BusinessType,
    contact_email: "",
    industry: "",
  });

  async function submit() {
    if (!firmId) return toast.error("No firm linked");
    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const biz = BIZ.find((b) => b.value === form.business_type);
      const { data: company, error } = await supabase
        .from("companies")
        .insert({ ...form, firm_id: firmId })
        .select("*")
        .single();
      if (error) throw error;

      // seed payment heads
      if (biz && biz.defaults.length > 0) {
        await supabase.from("payment_heads").insert(
          biz.defaults.map((h, i) => ({
            company_id: company.id,
            name: h.name,
            code: h.code,
            sort_order: i,
            is_income: h.name.toLowerCase().includes("revenue") || h.name.toLowerCase().includes("sales"),
          })),
        );
      }

      toast.success("Company onboarded");
      setOpen(false);
      setForm({
        name: "",
        legal_name: "",
        gstin: "",
        pan: "",
        business_type: "services",
        contact_email: "",
        industry: "",
      });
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
        <Button variant="gradient">
          <Plus className="h-4 w-4" /> Add company
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Onboard a company</DialogTitle>
          <DialogDescription>
            Payment heads are auto-seeded from the business type.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name *">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Legal name">
            <Input value={form.legal_name} onChange={(e) => setForm({ ...form, legal_name: e.target.value })} />
          </Field>
          <Field label="GSTIN">
            <Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
          </Field>
          <Field label="PAN">
            <Input value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} />
          </Field>
          <Field label="Business type">
            <Select value={form.business_type} onValueChange={(v) => setForm({ ...form, business_type: v as BusinessType })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {BIZ.map((b) => (
                  <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Contact email">
            <Input value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
          </Field>
        </div>
        <Button variant="gradient" disabled={saving || !form.name} onClick={submit}>
          {saving ? "Creating…" : "Create company"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
