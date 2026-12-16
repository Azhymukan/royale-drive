import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../AppContext';

const CATEGORIES = ['PREMIUM', 'BUSINESS', 'SPORT', 'ECONOMY', 'TAXI', 'ELECTRIC'];

const HERO_CARS = [
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1600&q=80',
  'https://images.unsplash.com/photo-1563720223185-11003d516935?w=1600&q=80',
  'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1600&q=80',
  'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=1600&q=80',
  'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=1600&q=80',
  'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1600&q=80',
];

const TOP_STRIP = [
  'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=800&q=75',
  'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&q=75',
  'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=800&q=75',
  'https://images.unsplash.com/photo-1580274455191-1c62238fa333?w=800&q=75',
  'https://images.unsplash.com/photo-1596220445-a831bfc4bdb1?w=800&q=75',
  'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800&q=75',
  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=75',
  'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=75',
];

const BOTTOM_STRIP = [
  'https://images.unsplash.com/photo-1471444928139-48c5bf5173f8?w=800&q=75',
  'https://images.unsplash.com/photo-1519245659620-e859806a8d3b?w=800&q=75',
  'https://images.unsplash.com/photo-1553440569-bcc63803a83d?w=800&q=75',
  'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&q=75',
  'https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&q=75',
  'https://images.unsplash.com/photo-1518987048-93e29699e79a?w=800&q=75',
  'https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?w=800&q=75',
  'https://images.unsplash.com/photo-1476503636232-7a7b1d1a4a72?w=800&q=75',
];

function Strip({ images, direction = 'left', speed = 30 }) {
  const all = [...images, ...images, ...images];
  const anim = direction === 'left'
    ? { x: ['0%', '-33.33%'] }
    : { x: ['-33.33%', '0%'] };

  return (
    <div style={{ height: '164px', overflow: 'hidden', position: 'relative' }}>
      <motion.div
        className="flex gap-3"
        style={{ width: 'max-content', position: 'absolute', top: 0, left: 0 }}
        animate={anim}
        transition={{ duration: speed, repeat: Infinity, ease: 'linear' }}
      >
        {all.map((src, i) => (
          <div key={i} className="flex-shrink-0 rounded-xl overflow-hidden" style={{ width: '260px', height: '156px' }}>
            <img
              src={src}
              alt=""
              className="w-full h-full object-cover"
              style={{ filter: 'brightness(0.65) saturate(0.7)' }}
              loading="lazy"
            />
          </div>
        ))}
      </motion.div>
    </div>
  );
}

function InfiniteCarStrip() {
  return (
    <section className="relative bg-black py-0" style={{ overflow: 'hidden' }} data-testid="hero-categories">
      <div className="absolute inset-y-0 left-0 w-24 z-10 pointer-events-none" style={{ background: 'linear-gradient(to right, #000, transparent)' }} />
      <div className="absolute inset-y-0 right-0 w-24 z-10 pointer-events-none" style={{ background: 'linear-gradient(to left, #000, transparent)' }} />
      <div className="absolute inset-x-0 top-0 h-px z-10" style={{ background: 'linear-gradient(to right, transparent, rgba(212,175,55,0.6), transparent)' }} />
      <div className="absolute inset-x-0 bottom-0 h-px z-10" style={{ background: 'linear-gradient(to right, transparent, rgba(212,175,55,0.6), transparent)' }} />

      <Strip images={TOP_STRIP} direction="left" speed={35} />

      {/* Категории между лентами */}
      <div className="relative z-20 py-5" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.8), rgba(0,0,0,0.9), rgba(0,0,0,0.8))' }}>
        <div className="flex flex-wrap gap-x-6 gap-y-1 justify-center px-6">
          {CATEGORIES.map((c, i) => (
            <motion.span
              key={c}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.07 }}
              className="font-display text-3xl md:text-5xl font-bold tracking-widest"
              style={{
                WebkitTextStroke: '1.5px rgba(212,175,55,0.85)',
                color: 'transparent',
                textShadow: '0 0 25px rgba(212,175,55,0.2)',
              }}
              data-testid={`hero-cat-${c}`}
            >
              {c}
            </motion.span>
          ))}
        </div>
      </div>

      <Strip images={BOTTOM_STRIP} direction="right" speed={28} />
    </section>
  );
}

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
    <>
      <section className="relative overflow-hidden py-24 md:py-32 min-h-[88vh]" data-testid="hero">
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
              <img src={src} alt="" className="w-full h-[110%] object-cover" loading="eager" />
            </motion.div>
          ))}
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to bottom, rgba(5,5,7,0.55) 0%, rgba(5,5,7,0.25) 40%, rgba(5,5,7,0.55) 100%)' }} />
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to right, rgba(5,5,7,0.75) 0%, rgba(5,5,7,0.15) 55%, rgba(5,5,7,0.3) 100%)' }} />
          <div className="absolute inset-0" style={{ background: 'radial-gradient(800px 500px at 20% 30%, rgba(212,175,55,0.18), transparent 60%)' }} />
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {HERO_CARS.map((_, i) => (
              <button key={i} onClick={() => setImgIdx(i)}
                className={`h-1.5 rounded-full transition-all ${i === imgIdx ? 'w-8 gold-bg' : 'w-1.5 bg-white/30'}`}
                data-testid={`hero-dot-${i}`} />
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-5 relative">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <span className="chip" data-testid="hero-kicker">{t.hero.kicker}</span>
            <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-bold mt-6 leading-[1.05] max-w-5xl">
              {t.hero.title}<br />
              <span className="gold-gradient">{t.hero.titleAccent}</span>
            </h1>
            <p className="mt-6 text-zinc-300 text-lg max-w-2xl">{t.hero.subtitle}</p>
            <a href="#catalog" className="btn-gold inline-flex items-center gap-2 mt-8 text-base px-7 py-3" data-testid="hero-cta">
              {t.catalog?.selectCar || 'Выбрать авто →'}
            </a>
          </motion.div>
        </div>
      </section>

      <InfiniteCarStrip />
    </>
  );
}