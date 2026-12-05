import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SENZY | Anime Pixel Legends Live Farm Monitor',
  description: 'Real-time Roblox Account Farming Dashboard powered by Supabase & Vercel',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className="dark">
      <body className="antialiased selection:bg-fuchsia-500/30 selection:text-fuchsia-200">
        {children}
      </body>
    </html>
  );
}
