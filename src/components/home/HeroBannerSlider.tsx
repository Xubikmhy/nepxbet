'use client';

import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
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
  const sectionRef = useRef<HTMLElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const dotContainerRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [showSwipeHint, setShowSwipeHint] = useState(true);

  // Parallax effect on scroll (direct DOM manipulation, no setState)
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          if (sectionRef.current && parallaxRef.current) {
            const rect = sectionRef.current.getBoundingClientRect();
            const offset = rect.top * 0.12;
            parallaxRef.current.style.transform = `translateY(${offset}px)`;
          }
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Hide swipe hint after first user interaction
  useEffect(() => {
    if (!showSwipeHint) return;
    const dismiss = () => setShowSwipeHint(false);
    window.addEventListener('touchstart', dismiss, { once: true, passive: true });
    window.addEventListener('mousedown', dismiss, { once: true, passive: true });
    return () => {
      window.removeEventListener('touchstart', dismiss);
      window.removeEventListener('mousedown', dismiss);
    };
  }, [showSwipeHint]);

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

  // Update sliding dot indicator position
  const updateDotIndicator = useCallback(() => {
    const container = dotContainerRef.current;
    const dot = dotRefs.current[selectedIndex];
    const indicator = container?.querySelector('.dot-indicator-slider') as HTMLElement;
    if (!container || !dot || !indicator) return;

    const containerRect = container.getBoundingClientRect();
    const dotRect = dot.getBoundingClientRect();
    indicator.style.left = `${dotRect.left - containerRect.left + dotRect.width / 2 - 14}px`;
    indicator.style.width = '28px';
  }, [selectedIndex]);

  useEffect(() => {
    requestAnimationFrame(updateDotIndicator);
  }, [updateDotIndicator]);

  if (banners.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_TIMING.slow / 1000, ease: 'easeOut' as const }}
      className="relative"
      ref={sectionRef}
    >
      <div ref={emblaRef} className="overflow-hidden">
        <div ref={parallaxRef} className="flex will-change-transform">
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
                    whileHover={{ scale: 1.04, boxShadow: '0 4px 20px rgba(59,158,255,0.35)' }}
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_CONFIGS.default}
                    className="bg-gradient-to-r from-[#3B9EFF] to-[#2B7FD4] text-white text-xs font-bold rounded-full px-5 py-2 shadow-[0_2px_12px_rgba(59,158,255,0.3)] hover:from-[#5CB8FF] hover:to-[#3B9EFF] transition-colors duration-200"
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

      {/* Swipe hint animation */}
      {showSwipeHint && banners.length > 1 && (
        <motion.div
          className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex items-center gap-1 pointer-events-none"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: [0.5, 0.8, 0.5], x: [-4, 4, -4] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' as const }}
          exit={{ opacity: 0 }}
        >
          <div className="flex flex-col gap-0.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </motion.div>
      )}

      {/* Dot indicators with sliding active indicator */}
      {banners.length > 1 && (
        <div ref={dotContainerRef} className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-[6px] z-20">
          {/* Sliding active pill indicator */}
          <span
            className="dot-indicator-slider absolute h-[6px] rounded-full bg-[#1C6FBF] shadow-[0_0_10px_rgba(28,111,191,0.6)] pointer-events-none"
            style={{
              left: 0,
              width: 0,
              transition: 'left 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          />
          {banners.map((_, index) => (
            <button
              key={index}
              ref={(el) => { dotRefs.current[index] = el; }}
              onClick={() => scrollTo(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`transition-all duration-300 rounded-full w-[6px] h-[6px] ${
                index === selectedIndex
                  ? 'bg-[#1C6FBF]'
                  : 'bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      )}
    </motion.section>
  );
}
