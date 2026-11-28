import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'DairySense | Herd Intelligence', description: 'Interactive cattle health digital twins and IoT monitoring dashboard' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
