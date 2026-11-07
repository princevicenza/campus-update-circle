// Renders a profile photo. avatar_url may be a full https link (older
// profiles) or a path inside the private `avatars` bucket, served through
// a route that only returns files currently used as a profile photo.
export function AvatarImage({ path, className, alt = '' }: { path: string; className?: string; alt?: string }) {
  if (!path) return null;
  const url = path.startsWith('http') ? path : `/api/public/avatar/${path}`;
  return <img src={url} alt={alt} className={className} />;
}
