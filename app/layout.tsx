import ThemeToggle from "@/components/ThemeToggle";
import FocusTimer from "@/components/FocusTimer";
import KpiStrip from "@/components/KpiStrip";
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Plot — Grow a little every day',
  description: 'A quiet place to build habits, one day at a time.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><KpiStrip />
      {children}  <FocusTimer />
      <ThemeToggle />
      </body></html>;
}



