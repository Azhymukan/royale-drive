import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../AppContext';

const CATEGORIES = ['PREMIUM', 'BUSINESS', 'SPORT', 'ECONOMY', 'TAXI', 'ELECTRIC'];

export default function Hero() {
  const { t } = useApp();
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handler = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <section className="relative overflow-hidden py-24 md:py-32" data-testid="hero">
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/40 to-[#050507]"></div>
        <img src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1900" alt="" className="w-full h-full object-cover opacity-20" />
      </div>

      <div className="max-w-7xl mx-auto px-5 relative">
        <motion.div initial={{opacity:0, y:24}} animate={{opacity:1, y:0}} transition={{duration:0.7}}>
          <span className="chip" data-testid="hero-kicker">{t.hero.kicker}</span>
          <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-bold mt-6 leading-[1.05] max-w-5xl">
            {t.hero.title}
            <br />
            <span className="gold-gradient">{t.hero.titleAccent}</span>
          </h1>
          <p className="mt-6 text-zinc-400 text-lg max-w-2xl">{t.hero.subtitle}</p>
        </motion.div>

        <div className="mt-14 flex gap-6 flex-wrap" data-testid="hero-categories">
          {CATEGORIES.map((c, i) => (
            <motion.div
              key={c}
              style={{ transform: `translateX(${-scrollY * 0.15 * (i % 2 ? -1 : 1)}px)` }}
              className="font-display text-3xl md:text-5xl font-bold tracking-wider"
              data-testid={`hero-cat-${c}`}
              animate={{ opacity: [0.55, 1, 0.55] }}
              transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.3 }}
              style={{ color: 'transparent' }}
            >
              <span style={{ WebkitTextStroke: '1.2px #f9e076', color: 'rgba(249,224,118,0.18)' }}>{c}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
