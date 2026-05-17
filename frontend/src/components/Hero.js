import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../AppContext';

const CATEGORIES = ['PREMIUM', 'BUSINESS', 'SPORT', 'ECONOMY', 'TAXI', 'ELECTRIC'];

// Hero rotating cars (premium curated) — use crossorigin-friendly direct URLs
const HERO_CARS = [
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1563720223185-11003d516935?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1555215695-3004980ad54e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1502877338535-766e1452684a?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80',
];

export default function Hero() {
  const { t } = useApp();
  const [scrollY, setScrollY] = useState(0);
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    const handler = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    const it = setInterval(() => setImgIdx(i => (i + 1) % HERO_CARS.length), 4500);
    return () => clearInterval(it);
  }, []);

  return (
    <section className="relative overflow-hidden py-24 md:py-32 min-h-[88vh]" data-testid="hero">
      {/* Rotating car carousel background */}
      <div className="absolute inset-0 -z-10">
        {HERO_CARS.map((src, i) => (
          <motion.div
            key={src}
            className="absolute inset-0"
            initial={false}
            animate={{ opacity: i === imgIdx ? 1 : 0, scale: i === imgIdx ? 1.02 : 1.08 }}
            transition={{ opacity: { duration: 1.4 }, scale: { duration: 6, ease: 'linear' } }}
            style={{ transform: `translateY(${scrollY * 0.25}px)` }}
          >
            <img src={src} alt="" className="w-full h-[110%] object-cover" loading="eager"/>
          </motion.div>
        ))}
        {/* Subtle vignette for readability — keep cars visible */}
        <div className="absolute inset-0 pointer-events-none" style={{background: 'linear-gradient(to bottom, rgba(5,5,7,0.55) 0%, rgba(5,5,7,0.25) 40%, rgba(5,5,7,0.55) 100%)'}}/>
        <div className="absolute inset-0 pointer-events-none" style={{background: 'linear-gradient(to right, rgba(5,5,7,0.75) 0%, rgba(5,5,7,0.15) 55%, rgba(5,5,7,0.3) 100%)'}}/>
        <div className="absolute inset-0" style={{background:'radial-gradient(800px 500px at 20% 30%, rgba(212,175,55,0.18), transparent 60%)'}}/>
        {/* Indicator dots */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          {HERO_CARS.map((_, i) => (
            <button key={i} onClick={() => setImgIdx(i)}
              className={`h-1.5 rounded-full transition-all ${i === imgIdx ? 'w-8 gold-bg' : 'w-1.5 bg-white/30'}`}
              data-testid={`hero-dot-${i}`}/>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 relative">
        <motion.div initial={{opacity:0, y:24}} animate={{opacity:1, y:0}} transition={{duration:0.7}}>
          <span className="chip" data-testid="hero-kicker">{t.hero.kicker}</span>
          <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-bold mt-6 leading-[1.05] max-w-5xl">
            {t.hero.title}
            <br />
            <span className="gold-gradient">{t.hero.titleAccent}</span>
          </h1>
          <p className="mt-6 text-zinc-300 text-lg max-w-2xl">{t.hero.subtitle}</p>
          <a href="#catalog" className="btn-gold inline-flex items-center gap-2 mt-8 text-base px-7 py-3" data-testid="hero-cta">
            Выбрать авто →
          </a>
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
            >
              <span style={{ WebkitTextStroke: '1.2px #f9e076', color: 'rgba(249,224,118,0.18)' }}>{c}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
