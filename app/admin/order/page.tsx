import { getStore, type CollectionName } from "@/lib/content";
import ContentApp from "@/components/admin/ContentApp";
import TextsApp from "@/components/admin/TextsApp";
import type { Item } from "@/lib/admin/schema";

export const dynamic = "force-dynamic";
// What a visitor chooses in the order form (services, durations, budgets/prices...), and the WhatsApp number that receives the request.
const NAMES: CollectionName[] = ["brief.projectTypes", "brief.durations", "brief.budgets", "brief.footage", "brief.platforms", "contact.links"];
export default async function OrderPage() {
  const s = await getStore({ fresh: true });
  const collections: Record<string, Item[]> = {};
  for (const n of NAMES) collections[n] = (await s.list(n)) as unknown as Item[];
  return (
    <>
      <ContentApp data={collections} title="نموذج الطلب" lead="الخدمات والأسعار والمدد التي يختارها الزائر في نموذج «اطلب عرض سعر»، ورقم الواتساب الذي تصله الطلبات (تحت «التواصل»)." />
      <TextsApp data={await s.listTexts()} prefix="brief." title="نصوص نموذج الطلب" lead="العناوين والتسميات التي تظهر داخل النموذج." />
    </>
  );
}
