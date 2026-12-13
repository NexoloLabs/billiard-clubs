import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { site } from './catalog';
import './base.css';
import './page.css';
import './tools.css';
import './small.css';

const headline = localFont({
  src: './InterTight.woff2',
  weight: '500',
  variable: '--display',
  display: 'swap',
  adjustFontFallback: 'Arial',
  preload: false,
});
const copy = localFont({
  src: './GolosText.woff2',
  weight: '400 600',
  variable: '--text',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={headline.variable + ' ' + copy.variable}>
      <body>{children}</body>
    </html>
  );
}
