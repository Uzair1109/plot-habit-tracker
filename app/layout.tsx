import ThemeToggle from "@/components/ThemeToggle";
import type { Metadata } from 'next';
import ThemeToggle from "@/components/ThemeToggle";
import './globals.css';

export const metadata: Metadata = {
  title: 'Plot — Grow a little every day',
  description: 'A quiet place to build habits, one day at a time.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}  <ThemeToggle />
      </body></html>;
}

