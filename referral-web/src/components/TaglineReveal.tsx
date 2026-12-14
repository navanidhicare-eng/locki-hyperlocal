'use client';

import { useEffect, useRef, useState } from 'react';

interface TaglineRevealProps {
  lines: string[];
}

/**
 * B11 mandatory tagline reveal section:
 * Words start muted (~30% opacity) and transition individually in reading order
 * as the section scrolls through the viewport.
 */
export function TaglineReveal({ lines }: TaglineRevealProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const allWords = lines.flatMap((line, lineIdx) =>
    line
      .trim()
      .split(/\s+/)
      .map((word, wordIdx, arr) => ({
        word,
        isLineEnd: wordIdx === arr.length - 1,
        lineIdx,
      }))
  );

  const [revealedCount, setRevealedCount] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setRevealedCount(allWords.length);
      return;
    }

    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.85;
      const end = vh * 0.35;
      const raw = (start - rect.top) / Math.max(1, start - end);
      const clamped = Math.max(0, Math.min(1, raw));
      const count = Math.round(clamped * allWords.length);
      setRevealedCount((prev) => (count > prev ? count : prev));
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          updateProgress();
          window.addEventListener('scroll', onScroll, { passive: true });
        } else {
          window.removeEventListener('scroll', onScroll);
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    updateProgress();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [allWords.length]);

  let wordPointer = 0;

  return (
    <section
      ref={sectionRef}
      aria-label="Core value statement"
      style={{
        paddingTop: 'var(--sp-800)',
        paddingBottom: 'var(--sp-800)',
      }}
    >
      <div className="container">
        <div style={{ maxWidth: 680 }}>
          <h2 className="heading-2" style={{ color: 'var(--text-primary)' }}>
            {lines.map((line, lineIdx) => {
              const words = line.trim().split(/\s+/);
              return (
                <span key={lineIdx} style={{ display: 'block' }}>
                  {words.map((word, idx) => {
                    const currentIndex = wordPointer++;
                    const active = currentIndex < revealedCount;
                    return (
                      <span
                        key={`${lineIdx}-${idx}`}
                        style={{
                          opacity: active ? 1 : 0.28,
                          transition: 'opacity 500ms var(--ease-base)',
                          display: 'inline-block',
                          marginRight: idx < words.length - 1 ? '0.28em' : 0,
                        }}
                      >
                        {word}
                      </span>
                    );
                  })}
                </span>
              );
            })}
          </h2>
        </div>
      </div>
    </section>
  );
}
