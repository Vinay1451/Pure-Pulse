import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PurePulse Urban — Precision Urban Smog & Atmospheric Intelligence',
  description:
    'Clean, practical GenAI atmospheric assistant empowering families and urban communities to navigate winter smog with tailored low-emission routines, indoor mass-balance hacks, and verifiable impact analytics.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased bg-[#f8fafc] text-slate-900 selection:bg-teal-100 selection:text-teal-900">
        {children}
      </body>
    </html>
  );
}
