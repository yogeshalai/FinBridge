import { describe, it, expect } from "vitest";
import { ROLE_LABEL, ROLE_HOME } from "@/lib/roles";
import type { AppRole } from "@/lib/types";

const ROLES: AppRole[] = [
  "platform_admin",
  "firm_admin",
  "accountant",
  "company_admin",
  "uploader",
];

describe("ROLE_LABEL", () => {
  it("has a human label for every app role", () => {
    for (const r of ROLES) {
      expect(ROLE_LABEL[r]).toBeTruthy();
      expect(ROLE_LABEL[r]).toMatch(/[A-Z]/);
    }
  });
});

describe("ROLE_HOME", () => {
  it("returns a valid app path for every role", () => {
    for (const r of ROLES) {
      expect(ROLE_HOME[r]).toMatch(/^\//);
    }
  });

  it("routes accountants to the review queue", () => {
    expect(ROLE_HOME.accountant).toBe("/review");
  });

  it("routes uploaders to the upload center", () => {
    expect(ROLE_HOME.uploader).toBe("/upload");
  });
});
