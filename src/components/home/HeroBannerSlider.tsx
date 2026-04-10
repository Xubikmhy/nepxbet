'use client';

import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { motion } from 'framer-motion';
import type { PromoBanner } from '@/types';

interface HeroBannerSliderProps {
  banners: PromoBanner[];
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
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="relative"
    >
      <div ref={emblaRef} className="overflow-hidden rounded-xl">
        <div className="flex">
          {banners.map((banner) => (
            <div key={banner.id} className="flex-[0_0_100%] min-w-0">
              <div
                className={`bg-gradient-to-br ${banner.gradient} rounded-xl h-[140px] sm:h-[160px] md:h-[180px] p-4 sm:p-5 flex flex-col justify-between overflow-hidden relative`}
              >
                {/* Decorative circle */}
                <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/5" />
                <div className="absolute -right-4 bottom-2 w-24 h-24 rounded-full bg-white/5" />

                <div className="relative z-10 flex-1 flex flex-col justify-center gap-1.5">
                  <h2 className="text-lg font-bold text-white leading-tight">
                    {banner.title}
                  </h2>
                  <p className="text-xs text-white/80 leading-relaxed max-w-[75%]">
                    {banner.subtitle}
                  </p>
                </div>

                <div className="relative z-10">
                  <button className="bg-white/20 backdrop-blur-sm text-white text-xs font-semibold rounded-full px-4 py-1.5 hover:bg-white/30 transition-colors duration-150 active:scale-[0.97]">
                    {banner.ctaText}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dot indicators (overlaid at bottom of banner) */}
      {banners.length > 1 && (
        <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-1.5 z-20">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollTo(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`transition-all duration-300 rounded-full ${
                index === selectedIndex
                  ? 'w-5 h-1.5 bg-[#1C6FBF]'
                  : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      )}
    </motion.section>
  );
}
