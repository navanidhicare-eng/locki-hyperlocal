'use client';

import React, { useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';

export interface FaqItem {
  q: string;
  a: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="grid" style={{ gap: 'var(--sp-100)', marginBottom: 'var(--sp-400)' }}>
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className="card"
            style={{
              padding: 0,
              overflow: 'hidden',
              borderColor: isOpen ? 'rgba(217, 93, 50, 0.45)' : 'var(--border-primary)',
              transition: 'border-color 180ms ease',
            }}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              style={{
                width: '100%',
                minHeight: 56,
                padding: '16px 20px',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                textAlign: 'left',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <span className="title-3">{item.q}</span>
              <CaretDown
                size={18}
                weight="bold"
                aria-hidden="true"
                style={{
                  flexShrink: 0,
                  color: isOpen ? 'var(--accent)' : 'var(--text-secondary)',
                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 180ms ease',
                }}
              />
            </button>

            {isOpen && (
              <div
                style={{
                  padding: '0 20px 18px',
                  borderTop: '1px solid var(--border-primary)',
                  paddingTop: 14,
                }}
              >
                <p className="body-6" style={{ color: 'var(--text-secondary)' }}>
                  {item.a}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
