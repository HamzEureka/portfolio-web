// Which sections of the public page are shown. One rule for the page and for the admin overview:
// a section whose content was deleted disappears (and so does its menu link); packages are replaced by the order button.
export interface SectionInput { paragraphs: number; stats: number; photo: boolean; skills: number; workGroups: number; process: number; packages: number; testimonials: number }
export interface SectionVisibility { about: boolean; skills: boolean; work: boolean; process: boolean; packages: boolean; testi: boolean }

export function visibleSections(c: SectionInput): SectionVisibility {
  return { about: c.paragraphs + c.stats > 0 || c.photo, skills: c.skills > 0, work: c.workGroups > 0, process: c.process > 0, packages: c.packages > 0, testi: c.testimonials > 0 };
}
