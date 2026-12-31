import ThemeToggle from "@/components/ThemeToggle";
import MoneyTracker from "@/components/MoneyTracker";
import FocusTimer from "@/components/FocusTimer";
import KpiStrip from "@/components/KpiStrip";
import PlotHub from "@/components/PlotHub";
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Plot â€” Grow a little every day',
  description: 'A quiet place to build habits, one day at a time.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><KpiStrip />
      {children}
      <PlotHub />  <MoneyTracker />
      <FocusTimer />
      <ThemeToggle />
      </body></html>;
}



