import type { Metadata } from "next";
import localFont from "next/font/local";
import { copy } from "./club";
import "./club.css";

const ru = localFont({ src: "../node_modules/@fontsource-variable/onest/files/onest-cyrillic-wght-normal.woff2", weight: "100 900", display: "swap", variable: "--ru", adjustFontFallback: false });
const latin = localFont({ src: "../node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2", weight: "100 900", display: "swap", variable: "--latin", adjustFontFallback: false });

export const metadata: Metadata = {
  title: copy.name + " · " + copy.type,
  description: copy.description,
  robots: { index: false, follow: false },
};
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru" className={ru.variable + " " + latin.variable}><body>{children}</body></html>;
}
