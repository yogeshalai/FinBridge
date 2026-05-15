import { requireAuth } from "@/lib/auth";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import {
  NavigationProvider,
  NavigationContent,
} from "@/components/dashboard/navigation-provider";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireAuth();
  return (
    <NavigationProvider>
      <div className="flex min-h-screen bg-muted/20">
        <Sidebar role={profile.role} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar profile={profile} />
          <main className="flex-1 p-6 md:p-8">
            <div className="mx-auto max-w-7xl">
              <NavigationContent>{children}</NavigationContent>
            </div>
          </main>
        </div>
      </div>
    </NavigationProvider>
  );
}
