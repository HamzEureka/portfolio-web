import { getStore } from "@/lib/content";
import TextsApp from "@/components/admin/TextsApp";

export const dynamic = "force-dynamic";
export default async function TextsPage() { return <TextsApp data={await (await getStore({ fresh: true })).listTexts()} />; }
