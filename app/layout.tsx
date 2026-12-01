import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Campus food, together | PAU', description: 'Join campus group orders and share long-distance delivery fees.' };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
