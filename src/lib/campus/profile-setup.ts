export type SetupProfile = { display_name: string; faculty: string; department: string; level: string; account_type: string };

/** A profile is ready when name, faculty and department are set, and students also have a level. */
export function profileComplete(p: SetupProfile | null | undefined): boolean {
  if (!p) return false;
  const name = (p.display_name || '').trim();
  if (!name || name.toLowerCase() === 'student') return false;
  if (!p.faculty || !p.department) return false;
  if (p.account_type !== 'lecturer' && !p.level) return false;
  return true;
}

/** Pages a signed-in user may open before finishing setup. */
export const SETUP_EXEMPT = ['/welcome', '/auth', '/reset-password', '/privacy', '/guidelines', '/about', '/guide', '/install'];
