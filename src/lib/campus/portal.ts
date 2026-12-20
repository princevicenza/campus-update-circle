type Profileish = { faculty: string; department: string; level: string };
type Postish = { faculty: string; department: string; level: string };

export const portalPath = (level: string, accountType?: string) =>
  accountType === 'lecturer'
    ? ('/lecturer-portal' as const)
    : level === 'Graduate'
      ? ('/graduate-portal' as const)
      : level === 'Jambite' || level === 'Aspirant'
        ? ('/jamb' as const)
        : ('/portal' as const);

export function opportunitiesFor<T extends { category: string; level: string }>(posts: T[], audience: 'graduate' | 'undergraduate'): T[] {
  return posts.filter(p => p.category === 'Opportunities' && (audience === 'graduate' ? p.level === 'Graduate' : p.level !== 'Graduate'));
}

/** Explicit graduate updates plus open resources and events; opportunities must be graduate-targeted. */
export function forGraduates<T extends Postish & { category: string }>(posts: T[], profile: Profileish): T[] {
  return forYou(posts, { ...profile, level: 'Graduate' }).filter(p =>
    p.level === 'Graduate' || ['Resources', 'Events'].includes(p.category)
  );
}

/** Posts relevant to a student: their faculty/department/level first, then campus-wide. Other faculties and other levels are excluded. */
export function forYou<T extends Postish>(posts: T[], profile: Profileish): T[] {
  const score = (p: T) => {
    if (p.faculty && p.faculty !== 'Campus-wide' && p.faculty !== profile.faculty) return -1;
    if (p.level && profile.level && p.level !== profile.level) return -1;
    let s = 0;
    if (p.faculty && p.faculty === profile.faculty) s += 2;
    if (p.department && p.department === profile.department) s += 2;
    else if (p.department && profile.department && p.department !== profile.department) return -1;
    if (p.level && p.level === profile.level) s += 1;
    return s;
  };
  return posts.map(p => [p, score(p)] as const).filter(([, s]) => s >= 0).sort((a, b) => b[1] - a[1]).map(([p]) => p);
}

/** A post is closed once its event date (Events) or application deadline (Opportunities) has passed. */
export function isClosed(p: { category: string; event_date?: string | null; deadline?: string | null }, now = new Date()) {
  const when = p.category === 'Events' ? p.event_date : p.category === 'Opportunities' ? p.deadline : null;
  return !!when && new Date(when) < now;
}
