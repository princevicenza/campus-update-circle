export function BrandWordmark({ footer = false }: { footer?: boolean }) {
  return <span className="min-w-0">
    <span className={`font-display block whitespace-nowrap font-extrabold leading-tight ${footer ? 'text-3xl' : 'text-lg sm:text-2xl'}`}>my cam<span className="text-primary">pulse.</span></span>
    <span className={`${footer ? 'block mt-2' : 'hidden min-[400px]:block'} text-[10px] font-semibold uppercase text-muted-foreground`}>The Student Signal</span>
  </span>;
}