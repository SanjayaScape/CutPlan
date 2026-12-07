import { Head } from '@inertiajs/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useEffect } from 'react';
import { ClosingCTA } from '@/components/cutplan/ClosingCTA';
import { FeaturesSection } from '@/components/cutplan/FeaturesSection';
import { Footer } from '@/components/cutplan/Footer';
import { HeroSection } from '@/components/cutplan/HeroSection';
import { NestingSimulator } from '@/components/cutplan/simulator/NestingSimulator';
import { StickyNavbar } from '@/components/cutplan/StickyNavbar';
import { TestimonialSection } from '@/components/cutplan/TestimonialSection';

export default function Welcome() {
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const lenis = new Lenis({
            autoRaf: true,
            anchors: true,
            lerp: 0.085,
            smoothWheel: true,
            wheelMultiplier: 0.95,
        });

        return () => {
            lenis.destroy();
        };
    }, []);

    return (
        <>
            <Head title="CutPlan — Fabric Cutting & Pattern Nesting Planner" />
            <div className="min-h-screen bg-[#F3F1E9] text-[#252525]">
                <StickyNavbar />
                <HeroSection />
                <main>
                    <NestingSimulator />
                    <FeaturesSection />
                    <TestimonialSection />
                    <ClosingCTA />
                </main>
                <Footer />
            </div>
        </>
    );
}
