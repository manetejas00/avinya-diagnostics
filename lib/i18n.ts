export type Lang = 'en' | 'hi' | 'mr';

export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'hi', label: 'हिंदी', short: 'हिं' },
  { id: 'mr', label: 'मराठी', short: 'मर' },
];

export const RATE_LABELS: Record<
  Lang,
  {
    price: string; confirm: string; noGst: string; enquire: string; selected: string; tests: string; test: string;
    reportTime: string; homeCollection: string; viewTest: string; selectForEnquiry: string; clearSelection: string;
    allCategories: string; searchPlaceholder: string; sortBy: string; recommended: string; nameAZ: string; priceLow: string; priceHigh: string;
    showing: string; noResults: string; noResultsHelp: string; language: string; homeCollectionAvailable: string;
  }
> = {
  en: {
    price: 'Price',
    confirm: 'Confirm on enquiry',
    noGst: 'No GST on diagnostic tests',
    enquire: 'Enquire',
    selected: 'selected',
    tests: 'tests',
    test: 'test',
    reportTime: 'Report time',
    homeCollection: 'Home collection',
    viewTest: 'View test',
    selectForEnquiry: 'Select for WhatsApp enquiry',
    clearSelection: 'Clear selection',
    allCategories: 'All categories',
    searchPlaceholder: 'Search test name, code, or keyword...',
    sortBy: 'Sort tests',
    recommended: 'Recommended',
    nameAZ: 'Name (A–Z)',
    priceLow: 'Price (low to high)',
    priceHigh: 'Price (high to low)',
    showing: 'found',
    noResults: 'No tests match your search',
    noResultsHelp: 'Try another test name or ask the team on WhatsApp/call.',
    language: 'Language',
    homeCollectionAvailable: 'Home collection available',
  },
  hi: {
    price: 'दर',
    confirm: 'पूछताछ पर पुष्टि करें',
    noGst: 'डायग्नोस्टिक टेस्ट पर GST नहीं',
    enquire: 'पूछताछ करें',
    selected: 'चुने गए',
    tests: 'टेस्ट',
    test: 'टेस्ट',
    reportTime: 'रिपोर्ट समय',
    homeCollection: 'होम कलेक्शन',
    viewTest: 'टेस्ट देखें',
    selectForEnquiry: 'WhatsApp पूछताछ के लिए चुनें',
    clearSelection: 'चयन हटाएँ',
    allCategories: 'सभी श्रेणियाँ',
    searchPlaceholder: 'टेस्ट नाम, कोड या कीवर्ड खोजें...',
    sortBy: 'टेस्ट क्रम',
    recommended: 'सुझाए गए',
    nameAZ: 'नाम (A–Z)',
    priceLow: 'दर (कम से अधिक)',
    priceHigh: 'दर (अधिक से कम)',
    showing: 'मिले',
    noResults: 'आपकी खोज से कोई टेस्ट नहीं मिला',
    noResultsHelp: 'दूसरा नाम आज़माएँ या WhatsApp/कॉल पर पूछें।',
    language: 'भाषा',
    homeCollectionAvailable: 'होम कलेक्शन उपलब्ध',
  },
  mr: {
    price: 'दर',
    confirm: 'चौकशीवर निश्चित करा',
    noGst: 'डायग्नोस्टिक चाचण्यांवर GST नाही',
    enquire: 'चौकशी करा',
    selected: 'निवडलेले',
    tests: 'चाचण्या',
    test: 'चाचणी',
    reportTime: 'अहवाल वेळ',
    homeCollection: 'होम कलेक्शन',
    viewTest: 'चाचणी पहा',
    selectForEnquiry: 'WhatsApp चौकशीसाठी निवडा',
    clearSelection: 'निवड काढा',
    allCategories: 'सर्व श्रेणी',
    searchPlaceholder: 'चाचणीचे नाव, कोड किंवा कीवर्ड शोधा...',
    sortBy: 'चाचणी क्रम',
    recommended: 'शिफारस केलेले',
    nameAZ: 'नाव (A–Z)',
    priceLow: 'दर (कमी ते जास्त)',
    priceHigh: 'दर (जास्त ते कमी)',
    showing: 'सापडल्या',
    noResults: 'तुमच्या शोधाशी जुळणारी चाचणी नाही',
    noResultsHelp: 'दुसरे नाव वापरा किंवा WhatsApp/कॉलवर चौकशी करा.',
    language: 'भाषा',
    homeCollectionAvailable: 'होम कलेक्शन उपलब्ध',
  },
};

export function localeForLang(lang: Lang): string {
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'mr') return 'mr-IN';
  return 'en-IN';
}
