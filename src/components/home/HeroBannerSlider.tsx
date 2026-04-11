'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { motion } from 'framer-motion';
import type { PromoBanner } from '@/types';
import { SPRING_CONFIGS, ANIMATION_TIMING } from '@/lib/constants';

interface HeroBannerSliderProps {
  banners: PromoBanner[];
}

// ─── Seeded PRNG (mulberry32) for deterministic hydration-safe values ─────────

function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Animated particles for banner background ─────────────────────────────────

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
}

function BannerParticles() {
  const particles = useMemo<Particle[]>(() => {
    const rand = seededRandom(42); // fixed seed ensures deterministic values
    return Array.from({ length: 18 }, (_, i) => ({
      id: i,
      x: rand() * 100,
      y: rand() * 100,
      size: rand() * 3 + 1,
      opacity: rand() * 0.25 + 0.05,
      duration: rand() * 6 + 4,
      delay: rand() * 3,
    }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-white"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
          }}
          initial={{ opacity: 0, y: 0 }}
          animate={{
            opacity: [p.opacity, p.opacity * 2.5, p.opacity],
            y: [-8, 8, -8],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          }}
        />
      ))}
    </div>
  );
}

export default function HeroBannerSlider({ banners }: HeroBannerSliderProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: 4000, stopOnInteraction: true }),
  ]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    onSelect();
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollTo = useCallback(
    (index: number) => {
      if (!emblaApi) return;
      emblaApi.scrollTo(index);
    },
    [emblaApi],
  );

  if (banners.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_TIMING.slow / 1000, ease: 'easeOut' as const }}
      className="relative"
    >
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {banners.map((banner) => (
            <div key={banner.id} className="flex-[0_0_100%] min-w-0">
              <div
                className={`bg-gradient-to-br ${banner.gradient} h-[140px] sm:h-[160px] md:h-[180px] p-4 sm:p-5 flex flex-col justify-between overflow-hidden relative`}
              >
                {/* Subtle gradient overlay from top for text readability */}
                <div
                  className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-transparent pointer-events-none"
                  aria-hidden="true"
                />

                {/* Animated particles */}
                <BannerParticles />

                {/* Decorative circles */}
                <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/5" />
                <div className="absolute -right-4 bottom-2 w-24 h-24 rounded-full bg-white/5" />
                <div className="absolute right-1/3 top-1/4 w-16 h-16 rounded-full bg-white/[0.03]" />

                <div className="relative z-10 flex-1 flex flex-col justify-center gap-1.5">
                  <h2 className="text-lg font-bold text-white leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                    {banner.title}
                  </h2>
                  <p className="text-xs text-white/80 leading-relaxed max-w-[75%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
                    {banner.subtitle}
                  </p>
                </div>

                <div className="relative z-10">
                  <motion.button
                    whileHover={{ scale: 1.04, boxShadow: '0 4px 20px rgba(255,184,0,0.35)' }}
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_CONFIGS.default}
                    className="bg-gradient-to-r from-[#FFB800] to-[#F0A500] text-[#111827] text-xs font-bold rounded-full px-5 py-2 shadow-[0_2px_12px_rgba(255,184,0,0.3)] hover:from-[#FFC933] hover:to-[#FFB800] transition-colors duration-200"
                  >
                    {banner.ctaText}
                  </motion.button>
                </div>

                {/* Gradient fade at bottom for smooth transition to content below */}
                <div
                  className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-[#111827] via-[#111827]/70 to-transparent pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dot indicators (overlaid at bottom of banner) */}
      {banners.length > 1 && (
        <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-1.5 z-20">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollTo(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`transition-all duration-300 rounded-full ${
                index === selectedIndex
                  ? 'w-5 h-1.5 bg-[#1C6FBF] shadow-[0_0_6px_rgba(28,111,191,0.5)]'
                  : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      )}
    </motion.section>
  );
}
