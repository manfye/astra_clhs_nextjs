import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Chung Ling • Campus in 3D', description: 'Explore Chung Ling High School, Penang, in an interactive Three.js campus model.' };
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>}
