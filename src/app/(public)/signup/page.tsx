import Link from "next/link";
import { SignupForm } from "@/components/auth/signup-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata = { title: "Sign up · FinBridge" };

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your FinBridge account"
      subtitle="Onboard your firm, invite accountants and start receiving invoices."
      footer={
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <SignupForm />
    </AuthShell>
  );
}
