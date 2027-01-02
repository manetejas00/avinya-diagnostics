/**
 * Avinya Diagnostics — approved brand facts and site content.
 * Only verified facts are published. Items awaiting owner confirmation are
 * explicitly marked and rendered as honest status text instead of invented claims.
 */

export const SITE = {
  name: 'Avinya Diagnostics',
  slogan: 'Precision in Every Diagnosis.',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://diagnostics.avinyacarefoundation.org',
  phoneDigits: '7447441116',
  phoneDisplay: '+91 744 744 1116',
  phoneTel: 'tel:+917447441116',
  instagram: 'https://www.instagram.com/avinya.diagnostics/',
  facebook: 'https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr',
  region: 'Maharashtra & Goa',
  logo: '/brand/avinya-logo-512.png',
} as const;

/** Cross-website links to Avinya Care Foundation (verified production URLs). */
export const FOUNDATION = {
  home: 'https://avinyacarefoundation.org/',
  about: 'https://avinyacarefoundation.org/about',
  mission: 'https://avinyacarefoundation.org/mission',
  services: 'https://avinyacarefoundation.org/services',
  camps: 'https://avinyacarefoundation.org/camps',
  assistance: 'https://avinyacarefoundation.org/assistance',
  members: 'https://avinyacarefoundation.org/members#become-member',
  donate: 'https://avinyacarefoundation.org/donate',
  crowdfunding: 'https://avinyacarefoundation.org/crowdfunding',
  stories: 'https://avinyacarefoundation.org/stories',
} as const;

/** Primary navigation labels follow the master brief §10. */
export const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Diagnostic Tests', href: '/tests' },
  { label: 'Cancer Screening', href: '/cancer-screening' },
  { label: 'Health Packages', href: '/health-packages' },
  { label: 'Eye Care', href: '/eye-care' },
  { label: 'Insurance & Assistance', href: '/insurance' },
  { label: 'About Us', href: '/about' },
] as const;

/** Mobile menu starts with the same §10 labels, followed by secondary links. */
export const MOBILE_NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Diagnostic Tests', href: '/tests' },
  { label: 'Cancer Screening', href: '/cancer-screening' },
  { label: 'Health Packages', href: '/health-packages' },
  { label: 'Eye Care', href: '/eye-care' },
  { label: 'Insurance & Assistance', href: '/insurance' },
  { label: 'About Us', href: '/about' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Contact', href: '/contact' },
  { label: 'Avinya Care Foundation', href: '/ngo-support' },
] as const;

export const HERO = {
  eyebrow: 'Avinya Diagnostics · Maharashtra & Goa',
  titleLines: ['Precision in Every', 'Diagnosis.'],
  message:
    'Explore cancer-related testing and affordable diagnostic test options for Maharashtra and Goa. Compare listed prices and ask about availability for your location. A qualified clinician should guide test selection and interpretation.',
  image: '/images/hero/home-sample-collection-hero.jpg',
  imageAlt: 'Illustrative sample collection photograph',
  highlights: [
    'Search tests, packages and prices directly on this page',
    'Cancer screening and tumour marker information',
    'Maharashtra & Goa enquiries — availability confirmed for your location',
  ],
} as const;

export const POPULAR_TEST_QUERIES = [
  'CBC',
  'Complete Blood Count',
  'Thyroid',
  'Vitamin D',
  'PSA',
  'CA-125',
  'HbA1c',
  'Cancer Marker',
  'Liver Function',
  'Kidney Function',
] as const;

export const CANCER_SCREENING = {
  eyebrow: 'Cancer screening & diagnostic services',
  title: 'Awareness, screening, diagnosis and monitoring are different — we explain which is which.',
  intro:
    'Early awareness and appropriate screening help people start timely conversations with a qualified clinician. This section explains common cancer screening pathways and the role of tumour marker tests — it is not medical advice.',
  disclaimer:
    'Tumour marker tests alone cannot diagnose or rule out cancer. Appropriate screening and diagnostic tests should be recommended and interpreted by qualified healthcare professionals.',
  sections: [
    {
      title: 'Breast cancer',
      body: 'Breast awareness includes noticing changes in the breast or underarm and discussing them with a clinician. Screening guidance (for example, mammography) depends on age, family history and clinical assessment.',
      link: 'Ask about breast screening',
      topic: 'cancerScreening' as const,
    },
    {
      title: 'Cervical cancer',
      body: 'Cervical screening (such as Pap tests and HPV testing) helps identify changes early. Screening intervals should be confirmed with a qualified clinician.',
      link: 'Ask about cervical screening',
      topic: 'cancerScreening' as const,
    },
    {
      title: 'Oral cancer',
      body: 'Oral cavity screening is often part of a clinical examination, particularly when risk factors such as tobacco or alcohol use are present. Persistent mouth ulcers or lumps should be assessed by a clinician.',
      link: 'Ask about oral screening',
      topic: 'cancerScreening' as const,
    },
    {
      title: 'Prostate cancer',
      body: 'Prostate screening discussions may involve PSA testing and clinical assessment. PSA can be raised for reasons other than cancer, so results must be interpreted by a qualified clinician.',
      link: 'Ask about PSA testing',
      topic: 'cancerScreening' as const,
    },
    {
      title: 'Colorectal cancer',
      body: 'Colorectal screening options and timing depend on age, symptoms and family history. Discuss the right approach with a qualified clinician.',
      link: 'Ask about colorectal screening',
      topic: 'cancerScreening' as const,
    },
  ],
  riskFactorsTitle: 'Common cancer risk factors',
  riskFactors: [
    'Tobacco and alcohol use',
    'Age and family history',
    'Certain viral infections (for example, HPV)',
    'Lifestyle factors such as diet, physical activity and weight',
    'Long-term sun exposure and other environmental exposures',
  ],
  warningSignsTitle: 'Early warning signs to discuss with a clinician',
  warningSigns: [
    'A new lump or swelling that does not go away',
    'Persistent mouth ulcers or unexplained bleeding',
    'Unexplained weight loss or lasting fatigue',
    'Changes in bowel or bladder habits',
    'A persistent cough or hoarseness',
  ],
  markersTitle: 'Tumour marker tests',
  markers:
    'Tumour markers are substances that can sometimes be measured in blood. They may support monitoring or follow-up after a diagnosis, but alone they cannot diagnose or rule out cancer. Results must be interpreted by a qualified clinician along with examination and other tests.',
  stagesTitle: 'Awareness vs screening vs diagnosis vs monitoring',
  stages: [
    { name: 'Awareness', text: 'Understanding risk factors and warning signs so people reach care early.' },
    { name: 'Screening', text: 'Testing people without symptoms to identify those who need further assessment.' },
    { name: 'Diagnosis', text: 'Confirming a condition with appropriate tests, recommended and interpreted by qualified clinicians.' },
    { name: 'Monitoring', text: 'Tracking a known condition over time, including certain tumour marker tests.' },
  ],
} as const;

export const CANCER_MARKER_INITIATIVE = {
  enabled: false,
  eyebrow: 'Affordable cancer marker initiative',
  title: 'A Small Price. A Bigger Hope. A Priceless Life.',
  intro:
    'Avinya Diagnostics is working on an affordable cancer marker testing initiative for Maharashtra and Goa. Confirmed test list, per-test pricing, eligibility and availability are being verified before publication.',
  ctaLabel: 'Enquire About Cancer Marker Tests',
  topic: 'cancerMarkers' as const,
  note: 'No price is displayed here until the test list and per-test pricing are owner-confirmed.',
} as const;

export const EYE_CARE = {
  eyebrow: 'Eye care services',
  title: 'Eye health awareness and eye check-up guidance.',
  intro:
    'Eye care education and check-up guidance — separate from diagnostic laboratory testing.',
  availableTitle: 'Available services',
  available: [
    'Eye check-up assistance guidance',
    'Eye specialist consultation guidance',
  ],
  educationTitle: 'Educational information',
  education: [
    { title: 'Eye health awareness', text: 'Everyday eye health: screen breaks, protective eyewear, and not ignoring changes in vision.' },
    { title: 'Vision screening', text: 'Vision screening helps identify people who need a full eye examination by a qualified professional.' },
    { title: 'Cataract guidance', text: 'Cataract assessment and treatment options are confirmed by an eye specialist.' },
    { title: 'Diabetic eye care awareness', text: 'People living with diabetes should ask their clinician about regular eye examinations.' },
    { title: 'Preventive eye care', text: 'Routine eye checks and early discussion of symptoms help protect long-term vision.' },
  ],
  partner: {
    name: "Dr Agarwal's Eye Hospital (Virar)",
    url: 'https://www.dragarwal.com/eye-hospital/virar/',
    note: 'External eye care partner listed for reference. Services and availability are confirmed by the partner.',
  },
  topic: 'eyeCare' as const,
} as const;

export const INSURANCE = {
  eyebrow: 'Health insurance guidance',
  title: 'Healthcare assistance and insurance information.',
  intro:
    'General guidance on health insurance, government healthcare schemes and documentation. Avinya Diagnostics is not an insurance provider or intermediary, and no approval, coverage, claim settlement or eligibility is promised.',
  sections: [
    { title: 'Health insurance guidance', text: 'Understand what your policy covers, network hospitals, waiting periods and documentation before treatment.' },
    { title: 'Cancer-related insurance enquiries', text: 'Ask your insurer about cancer cover terms, waiting periods and claim documentation requirements.' },
    { title: 'Hospitalization coverage guidance', text: 'Check cashless and reimbursement options at the hospital where you plan to receive care.' },
    { title: 'Government healthcare schemes', text: 'Government schemes such as Ayushman Bharat PM-JAY and Mahatma Jyotirao Phule Jan Arogya Yojana (MJPJAY) may apply depending on eligibility.' },
    { title: 'Cashless treatment guidance', text: 'Cashless treatment depends on network hospitals and insurer approval.' },
    { title: 'Documentation assistance' },
    { title: 'Eligibility guidance' },
    { title: 'Claim-related general assistance' },
  ],
  cta: {
    enquire: 'Enquire About Health Insurance',
    schemes: 'Check Healthcare Scheme Eligibility',
    guidance: 'Request Free Guidance',
  },
  disclaimer:
    'Avinya Diagnostics does not guarantee insurance approval, coverage, claim settlement or scheme eligibility. Scheme and policy decisions are made by the respective authority or insurer.',
} as const;

export const CONSULTATION = {
  eyebrow: 'Free consultation & guidance',
  title: 'Guidance for your next step.',
  intro:
    'Free guidance on diagnostic enquiries, preventive healthcare and healthcare schemes. This is general assistance — not a doctor consultation unless a qualified healthcare professional is available.',
  categories: [
    { title: 'Cancer screening guidance', topic: 'cancerScreening' as const },
    { title: 'Diagnostic test guidance', topic: 'test' as const },
    { title: 'Preventive healthcare guidance', topic: 'general' as const },
    { title: 'Eye care guidance', topic: 'eyeCare' as const },
    { title: 'Healthcare scheme assistance', topic: 'insurance' as const },
    { title: 'Insurance information', topic: 'insurance' as const },
    { title: 'Patient support', topic: 'general' as const },
    { title: 'Diagnostic report guidance', topic: 'test' as const },
  ],
  note: 'Free doctor consultations are not advertised unless a qualified healthcare professional is available — ask the team what kind of guidance is currently offered.',
} as const;

export const IMAGING = {
  eyebrow: 'Imaging services',
  title: 'MRI and CT Scan — Coming Soon',
  intro: 'MRI and CT scan services are not currently available through Avinya Diagnostics unless confirmed by the team.',
  status: 'Coming Soon',
  items: [
    {
      name: 'MRI Scan',
      slug: '/mri-scan',
      status: 'Coming Soon',
      enquiry: 'imaging' as const,
      note: 'Availability, pricing and booking are not yet confirmed.',
      summary:
        'Magnetic Resonance Imaging (MRI) is a non-invasive imaging method that uses a magnetic field and radio waves to create detailed images of organs, soft tissues, bones and the nervous system. It does not use ionising radiation.',
      educational: [
        {
          title: 'What MRI is used for',
          text: 'A clinician may recommend MRI to assess soft tissues, joints, the brain and spinal cord, or certain abdominal and pelvic conditions. The right imaging test depends on symptoms, clinical history and examination.',
        },
        {
          title: 'Safety and eligibility',
          text: 'MRI is not suitable for everyone. Pacemakers, certain implants and metal fragments can affect safety, so eligibility must be assessed by a qualified clinician and the imaging centre before any scan.',
        },
        {
          title: 'Preparation and reports',
          text: 'Preparation requirements, scan duration and reporting times vary by examination and centre. These details are confirmed by the team only once availability is established — none are published here yet.',
        },
      ],
      faqs: [
        {
          question: 'Is MRI Scan available at Avinya Diagnostics?',
          answer: 'MRI Scan is marked Coming Soon and is not currently available through Avinya Diagnostics unless confirmed by the team. Please enquire before planning a visit.',
        },
        {
          question: 'When will MRI Scan services start?',
          answer: 'No launch date has been announced. Availability will be published on this page once it is confirmed.',
        },
        {
          question: 'Does MRI use radiation?',
          answer: 'MRI uses a magnetic field and radio waves and does not use ionising radiation. A qualified clinician decides whether MRI is appropriate for your symptoms.',
        },
        {
          question: 'Can I book an MRI Scan here?',
          answer: 'No. Online booking is not offered for this coming-soon service. You can ask the team about current availability.',
        },
      ],
    },
    {
      name: 'CT Scan',
      slug: '/ct-scan',
      status: 'Coming Soon',
      enquiry: 'imaging' as const,
      note: 'Availability, pricing and booking are not yet confirmed.',
      summary:
        'Computed Tomography (CT) is an imaging method that uses X-rays and computer processing to create cross-sectional images of the body. It is commonly used to assess injuries, chest and abdominal conditions, and certain suspected or known diseases.',
      educational: [
        {
          title: 'What CT is used for',
          text: 'A clinician may recommend a CT scan to evaluate trauma, internal bleeding, lung conditions, abdominal pain, or to help investigate and monitor certain cancers. The choice of imaging depends on clinical assessment.',
        },
        {
          title: 'Radiation and eligibility',
          text: 'CT involves ionising radiation. A qualified clinician weighs the benefits and risks, and may consider alternatives or special precautions for children and pregnant patients.',
        },
        {
          title: 'Preparation and reports',
          text: 'Fasting, contrast requirements, scan duration and reporting times depend on the specific examination and centre. These details are not published here because the service is not yet confirmed.',
        },
      ],
      faqs: [
        {
          question: 'Is CT Scan available at Avinya Diagnostics?',
          answer: 'CT Scan is marked Coming Soon and is not currently available through Avinya Diagnostics unless confirmed by the team. Please enquire before planning a visit.',
        },
        {
          question: 'When will CT Scan services start?',
          answer: 'No launch date has been announced. Availability will be published on this page once it is confirmed.',
        },
        {
          question: 'Does a CT Scan use radiation?',
          answer: 'Yes. CT uses X-rays (ionising radiation). Your clinician decides whether a CT scan is appropriate and whether another imaging method may be suitable.',
        },
        {
          question: 'Can I book a CT Scan here?',
          answer: 'No. Online booking is not offered for this coming-soon service. You can ask the team about current availability.',
        },
      ],
    },
  ],
  ctaLabel: 'Enquire About Availability',
} as const;

export const SERVICE_AREAS = {
  eyebrow: 'Service coverage',
  title: 'Maharashtra & Goa.',
  intro:
    'Avinya Diagnostics focuses on Maharashtra and Goa. Specific city availability depends on confirmed operations and partner laboratory access.',
  confirmedTitle: 'Check availability for your location',
  confirmed: ['Maharashtra (availability by enquiry)', 'Goa (availability by enquiry)'],
  pendingNote:
    'Contact us to confirm service availability in your area. City-level availability is not listed until confirmed.',
  topic: 'serviceArea' as const,
} as const;

export const WHY_CHOOSE = {
  eyebrow: 'Why choose Avinya Diagnostics',
  title: 'Clear test information, direct answers, no fake numbers.',
  points: [
    { title: 'Full information upfront', text: 'Test details, preparation instructions, sample type and pricing are shown on each test page where verified.' },
    { title: 'Cancer-focused diagnostics', text: 'Cancer screening guidance, tumour marker tests and preventive health packages.' },
    { title: 'Simple direct enquiries', text: 'Ask about any test, package or service with one tap — no forms, no login. Opens WhatsApp once the verified number is confirmed; otherwise calls the team directly.' },
    { title: 'Honest status', text: 'Coming-soon services and pending pricing are labelled clearly. We never publish invented counts, ratings or accuracy claims.' },
  ],
} as const;

export const HOW_TO_ENQUIRE = {
  eyebrow: 'How to enquire',
  title: 'Three simple steps.',
  steps: [
    'Search for a test or package, or pick a service page.',
    'Tap the enquiry button — your test name and details are added automatically.',
    'Message or call the team for availability, preparation and appointment details for your location.',
  ],
} as const;

export const AFFORDABLE = {
  eyebrow: 'Affordable healthcare initiatives',
  title: 'Care that stays within reach.',
  cards: [
    { title: 'Affordable test options', text: 'Explore listed prices for cancer-related and other diagnostic tests. Ask about options for your budget and location in Maharashtra or Goa; availability and final charges are confirmed on enquiry.' },
    { title: 'Cancer screening focus', text: 'Awareness and screening guidance help people get the right test at the right time.' },
    { title: 'Guidance and assistance', text: 'Ask the team about healthcare scheme guidance and patient support, in collaboration with Avinya Care Foundation.' },
  ],
} as const;

export const FOUNDATION_SECTION = {
  eyebrow: 'Avinya Care Foundation',
  title: 'A registered public charitable trust (2022).',
  intro:
    'Avinya Care Foundation works towards making cancer awareness, early screening and essential healthcare more accessible to individuals and families. Avinya Diagnostics is a separate diagnostic healthcare service.',
  links: [
    { label: 'About Avinya Care Foundation', href: FOUNDATION.about },
    { label: 'Our Mission', href: FOUNDATION.mission },
    { label: 'Cancer Awareness', href: FOUNDATION.services },
    { label: 'Health Camps', href: FOUNDATION.camps },
    { label: 'Patient Support', href: FOUNDATION.assistance },
    { label: 'Free Membership', href: FOUNDATION.members },
    { label: 'Donations', href: FOUNDATION.donate },
  ],
} as const;

/** Foundation leadership (approved names and designations from the Foundation). */
export const FOUNDATION_LEADERSHIP = [
  {
    name: 'Chandresh Pandey',
    role: 'Chairman',
    image: '/images/foundation-team/chandresh-pandey.webp',
    imageAlt: 'Portrait of Chandresh Pandey, Chairman of Avinya Care Foundation',
  },
  {
    name: 'Sagar Warekar',
    role: 'Treasurer',
    image: '/images/foundation-team/sagar-warekar.webp',
    imageAlt: 'Portrait of Sagar Warekar, Treasurer of Avinya Care Foundation',
  },
  {
    name: 'Tejas Mane',
    role: 'Secretary',
    image: '/images/foundation-team/tejas-mane.webp',
    imageAlt: 'Portrait of Tejas Mane, Secretary of Avinya Care Foundation',
  },
  {
    name: 'Chirag Shah',
    role: 'Honorary Advisor',
    image: '/images/foundation-team/chirag-shah.webp',
    imageAlt: 'Portrait of Chirag Shah, Honorary Advisor to Avinya Care Foundation',
  },
  {
    name: 'Ajay Pandey',
    role: 'Finance Advisor',
    image: '/images/foundation-team/ajay-pandey.webp',
    imageAlt: 'Portrait of Ajay Pandey, Finance Advisor to Avinya Care Foundation',
  },
  {
    name: 'Ranjeet Mane',
    role: 'NGO Advisor',
    image: '/images/foundation-team/ranjeet-mane.webp',
    imageAlt: 'Portrait of Ranjeet Mane, NGO Advisor to Avinya Care Foundation',
  },
] as const;

export const PARTNERS = [
  { name: "Dr Agarwal's Eye Hospital (Virar)", url: 'https://www.dragarwal.com/eye-hospital/virar/', note: 'Eye care partner' },
  { name: 'Suburban Diagnostics', url: 'https://www.suburbandiagnostics.com/', note: 'Diagnostic healthcare partner' },
  { name: 'AVC Dhanam', url: 'https://avcdhanam.com/', note: 'Healthcare partner' },
] as const;

export const FAQS = [
  {
    category: 'Enquiries',
    question: 'How do I enquire about a test or package?',
    answer: 'Select tests or open a test or package page and tap the enquiry button. The editable message lists the selected names and included tests where supplied, without prices. You can optionally add patient details and your question before sending, or call the team.',
  },
  {
    category: 'Enquiries',
    question: 'Do I need an account or login to see test prices?',
    answer: 'No. Test details, listed prices and preparation instructions are shown publicly on this website — no account, login or form submission is needed.',
  },
  {
    category: 'Tests & reports',
    question: 'Are test prices final?',
    answer: 'Listed prices are shown with “+ GST, if applicable”. This does not mean every test is taxable. The team confirms any applicable tax, additional charges and the final amount before an appointment. Where a price is not listed, please enquire.',
  },
  {
    category: 'Tests & reports',
    question: 'How long do reports take?',
    answer: 'Expected reporting time is displayed on each test page where available. The team confirms the expected report time before your appointment.',
  },
  {
    category: 'Tests & reports',
    question: 'Can a tumour marker blood test diagnose cancer?',
    answer: 'No. Tumour marker tests alone cannot diagnose or rule out cancer. Appropriate screening and diagnostic tests should be recommended and interpreted by qualified healthcare professionals.',
  },
  {
    category: 'Services',
    question: 'Are MRI and CT Scan services available?',
    answer: 'MRI and CT Scan services are marked Coming Soon and are not currently available through Avinya Diagnostics unless confirmed by the team. Ask for availability before planning a visit.',
  },
  {
    category: 'Services',
    question: 'Do you serve Maharashtra and Goa?',
    answer: 'Avinya Diagnostics focuses on Maharashtra and Goa. City-level availability is confirmed by enquiry — contact us to confirm service availability in your area.',
  },
  {
    category: 'Support',
    question: 'Is health insurance guidance guaranteed?',
    answer: 'No. Guidance about health insurance and government healthcare schemes is general information only. Insurance approval, coverage, claim settlement and scheme eligibility depend on the insurer or authority and cannot be guaranteed.',
  },
  {
    category: 'Support',
    question: 'Is free consultation a doctor consultation?',
    answer: 'Free assistance is general guidance about diagnostic tests, preventive healthcare and healthcare schemes. It is not a doctor consultation unless a qualified healthcare professional is available — ask the team what is currently offered.',
  },
  {
    category: 'Privacy',
    question: 'Should I share medical details in my first message?',
    answer: 'Please do not send medical reports, prescriptions or identity documents in an initial enquiry. The team will guide you on what information is needed and how to share it securely.',
  },
] as const;

export const ABOUT = {
  title: 'About Avinya Diagnostics',
  lead: 'Precision in Every Diagnosis.',
  paragraphs: [
    'Avinya Diagnostics focuses on cancer-related testing information and affordable diagnostic test options for Maharashtra and Goa. Availability depends on your location and is confirmed on enquiry.',
    'The website helps you find test information, preparation instructions, pricing and enquiry guidance directly — without needing an account or form.',
    'Avinya Diagnostics is a separate diagnostic healthcare service from Avinya Care Foundation, a registered public charitable trust. Medical records, bookings, reports and payments remain separate in each organisation.',
  ],
} as const;
