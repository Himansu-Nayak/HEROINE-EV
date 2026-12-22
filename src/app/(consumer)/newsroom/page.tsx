'use client';

import React, { useMemo, useState } from 'react';
import { NEWSROOM_ARTICLES } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import type { NewsArticle } from '@/types';

const CATEGORIES = ['ALL', 'INFRASTRUCTURE', 'ENGINEERING', 'TELEMETRY', 'CORPORATE'] as const;

export default function NewsroomPage() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('ALL');
  const [search, setSearch] = useState('');
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);

  const featured = NEWSROOM_ARTICLES[0];
  const articles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NEWSROOM_ARTICLES.filter((a) => {
      if (cat !== 'ALL' && a.category !== cat) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.excerpt.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [cat, search]);

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="max-w-4xl mb-space-xl">
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            HEROINE NEWSROOM // LIVE DISPATCHES
          </span>
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-1 leading-[1.05]">
            Engineering Dispatches &amp; Corporate Press.
          </h1>
          <p className="text-telemetry-muted mt-3">
            Official platform updates, Odisha network verification notes, and owner care resources
            across all 30 districts of Odisha.
          </p>
        </div>

        {/* Featured Dispatch */}
        <article className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl bg-surface-dark border border-surface-border overflow-hidden mb-space-xl">
          <div className="lg:col-span-6 min-h-[280px] bg-surface-container-lowest">
            <StitchImage
              src={featured.image}
              alt={featured.title}
              priority
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-space-xl flex flex-col justify-between gap-6">
            <div>
              <span className="font-badge-pill text-badge-pill text-secondary uppercase">
                LATEST PRESS RELEASE // {featured.date} · {featured.readTime}
              </span>
              <h2 className="font-headline-md text-pure-white uppercase mt-2">
                {featured.title}
              </h2>
              <p className="text-sm text-telemetry-muted mt-3 leading-relaxed">
                {featured.excerpt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveArticle(featured)}
              className="w-max px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
            >
              Read Full Release →
            </button>
          </div>
        </article>

        {/* Filter & Search */}
        <div className="flex flex-col md:flex-row gap-4 justify-between mb-space-lg">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`px-4 py-2 rounded-full font-badge-pill text-badge-pill uppercase cursor-pointer ${
                  cat === c
                    ? 'bg-primary text-deep-black'
                    : 'bg-surface-dark border border-surface-border text-telemetry-muted'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <input
            type="search"
            aria-label="Search press releases"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dispatches..."
            className="w-full md:w-64 bg-surface-dark border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white outline-none focus:border-primary"
          />
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          {articles.map((article) => (
            <article
              key={article.id}
              className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-52 bg-surface-container-lowest">
                  <StitchImage
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-space-lg">
                  <span className="font-badge-pill text-[10px] text-primary uppercase">
                    {article.category} · {article.date} · {article.readTime}
                  </span>
                  <h3 className="font-headline-sm text-pure-white mt-2">{article.title}</h3>
                  <p className="text-sm text-telemetry-muted mt-2">{article.excerpt}</p>
                </div>
              </div>
              <div className="p-space-lg pt-0">
                <button
                  type="button"
                  onClick={() => setActiveArticle(article)}
                  className="text-xs font-label-data uppercase text-primary hover:underline cursor-pointer"
                >
                  Read Dossier →
                </button>
              </div>
            </article>
          ))}
        </div>
      </Container>

      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeArticle.title}
          className="fixed inset-0 z-50 bg-deep-black/85 backdrop-blur-lg flex items-center justify-center p-4"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-surface-dark border border-surface-border p-space-xl space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-badge-pill text-badge-pill text-primary uppercase">
                {`${activeArticle.category} // ${activeArticle.date}`}
              </span>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close dispatch"
                className="p-1.5 rounded-full text-telemetry-muted hover:text-pure-white cursor-pointer"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <h2 className="font-headline-md text-pure-white">{activeArticle.title}</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {activeArticle.excerpt}
            </p>
            <p className="text-xs text-telemetry-muted border-t border-surface-border pt-4">
              Editorial release archive preview (CMS integration pending).
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
