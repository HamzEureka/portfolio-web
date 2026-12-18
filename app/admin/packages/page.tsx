import { getStore } from "@/lib/content";
import ContentApp from "@/components/admin/ContentApp";
import type { Item } from "@/lib/admin/schema";

export const dynamic = "force-dynamic";
export default async function PackagesPage() {
  const packages = (await (await getStore({ fresh: true })).list("packages")) as unknown as Item[];
  return <ContentApp data={{ packages }} title="الباقات" lead="أضف باقة، أو عدّل اسمها وسعرها ومزاياها وشارتها، أو احذفها. إذا حذفت كل الباقات يظهر مكانها زر «اطلب عرض سعر»." />;
}
