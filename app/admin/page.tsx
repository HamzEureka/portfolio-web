import { getStore } from "@/lib/content";
import { groupWorks } from "@/lib/works";
import OverviewApp from "@/components/admin/OverviewApp";

export const dynamic = "force-dynamic";
export default async function AdminHome() {
  const s = await getStore({ fresh: true });
  const [paragraphs, stats, skills, cats, works, process, packages, testimonials, media] = await Promise.all([
    s.list("about.paragraphs"), s.list("about.stats"), s.list("skills"), s.list("works.categories"), s.list("works"), s.list("process"), s.list("packages"), s.list("testimonials"), s.listMedia(),
  ]);
  return <OverviewApp sections={{ paragraphs: paragraphs.length, stats: stats.length, photo: !!media["about.photo"], skills: skills.length, workGroups: groupWorks(cats, works).length, process: process.length, packages: packages.length, testimonials: testimonials.length }} />;
}
