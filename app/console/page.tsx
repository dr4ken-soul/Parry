import type { Metadata } from 'next';
import ConsoleApp from '@/components/console/ConsoleApp';

export const metadata: Metadata = { title: 'Console', description: 'Inspect Parry decisions, evidence, latency and partition state.' };

export default function ConsolePage() {
  return <ConsoleApp />;
}
