'use client';

import { HeartHandshake } from 'lucide-react';
import { CRISIS_RESOURCES } from '@/lib/safety';

export function CrisisBanner({ message }: { message?: string }) {
  return (
    <div className="rounded-2xl border border-[#d49a86] bg-[var(--accent-terracotta-soft)] p-5 text-[var(--ink-primary)]">
      <div className="flex items-start gap-3">
        <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-terracotta)]" />
        <div className="space-y-3">
          <div>
            <h3 className="font-serif-editorial text-lg font-medium">
              Support beyond self-reflection
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {message ||
                'Inward is a self-reflection tool and cannot provide crisis care. If you are experiencing severe distress or thoughts of harming yourself, please reach out to a human who can support you right now.'}
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {CRISIS_RESOURCES.map((res) => (
              <div
                key={res.region}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-3 text-xs"
              >
                <p className="font-medium text-[var(--ink-primary)]">{res.region}</p>
                <p className="mt-0.5 text-[var(--ink-secondary)]">{res.name}</p>
                <p className="mt-1 font-medium text-[var(--accent-terracotta)]">{res.contact}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
