import Hero from '@/components/landing/Hero';
import PipelineSection from '@/components/scene/PipelineSection';
import Beats from '@/components/landing/Beats';
import EvidenceTeaser from '@/components/landing/EvidenceTeaser';
import QuickStart from '@/components/landing/QuickStart';

export default function Home() {
  return (
    <main id="main" className="page-enter pt-14">
      <Hero />
      <PipelineSection />
      <Beats />
      <EvidenceTeaser />
      <QuickStart />
    </main>
  );
}
