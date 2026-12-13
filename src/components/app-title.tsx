// "OnTrack" with the logo to its left, at the top of every page. The logo is
// decorative (empty alt), so the heading's accessible name stays "OnTrack".
export function AppTitle() {
  return (
    <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight">
      {/* A plain img: the SVG is tiny and next/image adds nothing for it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" width={32} height={32} className="size-8" />
      OnTrack
    </h1>
  );
}
