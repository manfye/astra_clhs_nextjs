import type { Metadata, Viewport } from 'next';
import site from '../../data/campus-site.json';
import './globals.css';

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  applicationName: site.name,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-MY"><body>{children}</body></html>;
}
