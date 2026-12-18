import { getStore } from "@/lib/content";
import MediaApp from "@/components/admin/MediaApp";

export const dynamic = "force-dynamic";
export default async function MediaPage() { return <MediaApp data={await (await getStore({ fresh: true })).listMedia()} />; }
