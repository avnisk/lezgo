import { Quote } from 'lucide-react';
import type { QuoteTemplate } from '../types/tracker';

interface QuoteBannerProps {
  quote: QuoteTemplate;
}

export function QuoteBanner({ quote }: QuoteBannerProps) {
  return (
    <section className="rounded-2xl border border-subtle bg-surface p-4 sm:p-5 flex items-start gap-3.5">
      <div className="p-2 rounded-xl bg-accent-soft text-accent shrink-0">
        <Quote className="w-4 h-4" />
      </div>
      <div className="space-y-1 min-w-0">
        <p className="text-sm sm:text-base font-medium text-primary leading-relaxed">
          &ldquo;{quote.text}&rdquo;
        </p>
        <p className="text-xs text-secondary">
          — {quote.author || 'Unknown'}
          {quote.category ? <span className="ml-2 opacity-75">· {quote.category}</span> : null}
        </p>
      </div>
    </section>
  );
}
