import { getStore } from "@/lib/content";
import InboxApp from "@/components/admin/InboxApp";

export const dynamic = "force-dynamic";
export default async function InboxPage() {
  const ids = (await (await getStore({ fresh: true })).list("testimonials")).map((t) => t.id);
  return <InboxApp testimonialIds={ids} />;
}
