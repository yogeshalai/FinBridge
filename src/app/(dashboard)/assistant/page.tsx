import { requireAuth } from "@/lib/auth";
import { AssistantChat } from "@/components/assistant/assistant-chat";

export const metadata = { title: "AI Assistant · FinBridge" };

export default async function AssistantPage() {
  const { profile } = await requireAuth();
  return <AssistantChat userName={profile.full_name ?? profile.email} />;
}
