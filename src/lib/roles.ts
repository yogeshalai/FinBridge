import type { AppRole } from "@/lib/types";

export const ROLE_LABEL: Record<AppRole, string> = {
  platform_admin: "Platform Admin",
  firm_admin: "Firm Admin",
  accountant: "Accountant",
  company_admin: "Company Admin",
  uploader: "Uploader",
};

export const ROLE_HOME: Record<AppRole, string> = {
  platform_admin: "/dashboard",
  firm_admin: "/dashboard",
  accountant: "/review",
  company_admin: "/dashboard",
  uploader: "/upload",
};
