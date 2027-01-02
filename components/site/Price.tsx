'use client';

import { formatRupees } from '@/lib/catalogue';
import { localeForLang, RATE_LABELS } from '@/lib/i18n';
import { useLanguage } from '@/components/site/LanguageProvider';

export function Price({ value, fallback }: { value: number | null | undefined; fallback?: string }) {
  const { lang } = useLanguage();
  const labels = RATE_LABELS[lang];
  const text = formatRupees(value, localeForLang(lang));
  return <>{text ?? fallback ?? labels.confirm}</>;
}

export function RateLabel() {
  const { lang } = useLanguage();
  return <>{RATE_LABELS[lang].price}</>;
}

export function NoGstNote() {
  const { lang } = useLanguage();
  return <>{RATE_LABELS[lang].noGst}</>;
}
