// The OnTrack logo, for the PDF reports (pdfmake draws SVG from a string).
// It must stay byte for byte the same as public/logo.svg, which the app
// header shows, and src/app/icon.svg, the favicon; a test checks both.
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#7C3AED"/>
  <circle cx="32" cy="32" r="18" fill="none" stroke="#DDD6FE" stroke-width="6" opacity=".45"/>
  <path d="M32 14 A18 18 0 1 1 15.4 39" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
  <circle cx="15.4" cy="39" r="5.5" fill="#FDE68A" stroke="#fff" stroke-width="2"/>
</svg>
`;
