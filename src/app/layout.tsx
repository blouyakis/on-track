import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter for the whole app, the same font as the PDF reports (#131). The
// reports embed their own copy from public/fonts; the app loads the
// variable font here, which also has the medium weight it uses.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OnTrack",
  description: "A shared contribution log for teams.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
