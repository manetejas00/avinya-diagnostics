export type Lang = 'en' | 'hi' | 'mr';

export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'hi', label: 'हिंदी', short: 'हिं' },
  { id: 'mr', label: 'मराठी', short: 'मर' },
];

export const RATE_LABELS: Record<
  Lang,
  { price: string; confirm: string; noGst: string; enquire: string; selected: string; tests: string; test: string }
> = {
  en: {
    price: 'Price',
    confirm: 'Confirm on enquiry',
    noGst: 'No GST on diagnostic tests',
    enquire: 'Enquire',
    selected: 'selected',
    tests: 'tests',
    test: 'test',
  },
  hi: {
    price: 'दर',
    confirm: 'पूछताछ पर पुष्टि करें',
    noGst: 'डायग्नोस्टिक टेस्ट पर GST नहीं',
    enquire: 'पूछताछ करें',
    selected: 'चुने गए',
    tests: 'टेस्ट',
    test: 'टेस्ट',
  },
  mr: {
    price: 'दर',
    confirm: 'चौकशीवर निश्चित करा',
    noGst: 'डायग्नोस्टिक चाचण्यांवर GST नाही',
    enquire: 'चौकशी करा',
    selected: 'निवडलेले',
    tests: 'चाचण्या',
    test: 'चाचणी',
  },
};

export function localeForLang(lang: Lang): string {
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'mr') return 'mr-IN';
  return 'en-IN';
}
