import { getStore, type CollectionName } from "@/lib/content";
import ContentApp from "@/components/admin/ContentApp";
import type { Item } from "@/lib/admin/schema";

export const dynamic = "force-dynamic";
const NAMES: CollectionName[] = ["works.categories", "works", "about.paragraphs", "about.stats", "skills", "process", "packages", "testimonials", "contact.links", "brief.projectTypes", "brief.footage", "brief.platforms", "brief.durations", "brief.budgets"];
export default async function ContentPage() {
  const s = await getStore({ fresh: true });
  const collections: Record<string, Item[]> = {};
  for (const n of NAMES) collections[n] = (await s.list(n)) as unknown as Item[];
  return <ContentApp data={collections} />;
}
