export const BRAND_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-03_at_4.37.32_AM_b72520c5.jpeg';

export const nav = {
  brand: 'CartStacks',
  cta: { label: 'Book a discovery call', href: '#get-started' },
};

export const hero = {
  h1: 'What could you ship if your software team moved like founders?',
  sub: 'CartStacks designs, engineers, and launches custom SaaS platforms, high-converting websites, and tailored business software — built end-to-end with clean code you own.',
  primary: { label: 'Start a project', href: '#get-started' },
  secondary: { label: 'Explore our services', href: '#product' },
  cue: 'Scroll to open',
};

const L = 'https://rbp-genai-template.vercel.app';
export const logos = ['halden', 'tessera', 'quillon', 'oakline', 'marlowe', 'brightwater'].map((n) => ({
  name: n[0].toUpperCase() + n.slice(1),
  src: `${L}/logos/${n}.svg`,
}));

export const features = {
  h2: 'One agency for the software that grows your business',
  items: [
    {
      label: 'SaaS Products',
      text: 'Architect and ship multi-tenant platforms ready for paying subscribers from day one.',
    },
    {
      label: 'Websites',
      text: 'Launch bespoke marketing sites and headless storefronts engineered for speed and conversion.',
    },
    {
      label: 'Internal Tools',
      text: 'Replace brittle spreadsheets with custom CRMs, client portals, and automated workflows.',
    },
    {
      label: 'Retainers',
      text: 'Embed a dedicated senior squad shipping features, QA, and cloud upgrades every week.',
    },
  ],
};

export const steps = {
  h2: 'Three layers between a product idea and production launch',
  items: [
    {
      n: '01',
      title: 'Scope architecture & roadmap',
      text: 'We map your user flows, database schema, third-party APIs, and fixed sprint milestones before writing a single line of code.',
    },
    {
      n: '02',
      title: 'Design & engineer in weekly sprints',
      text: 'Senior product designers and full-stack engineers deploy live staging builds every Friday so you test real software, not slide decks.',
    },
    {
      n: '03',
      title: 'Launch, hand over & scale',
      text: 'We ship to your cloud with automated tests, clean documentation, 100% IP ownership, and optional ongoing engineering retainers.',
    },
  ],
};

export const integrations = {
  items: [
    'notion',
    'confluence',
    'gmail',
    'google-drive',
    'airtable',
    'google-calendar',
    'linear',
    'asana',
    'zoom',
    'slack',
    'github',
    'salesforce',
  ].map((id) => ({
    id,
    name: id
      .split('-')
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' '),
    src: `${L}/integrations/${id}.svg`,
  })),
  link: { label: 'Discuss custom integrations', href: '#get-started' },
};

export const privacy = {
  h2: 'Your code and product stay yours',
  items: [
    {
      title: '100% IP & code ownership',
      text: 'Every GitHub repository, Figma system, and cloud account is built under your organization with zero agency lock-in.',
    },
    {
      title: 'Clean, maintainable architecture',
      text: 'Strict TypeScript, modular APIs, and automated test suites any in-house engineer can extend with confidence.',
    },
    {
      title: 'Security baked in from day one',
      text: 'Role-based permissions, encrypted secrets, SSO authentication, and audit logging come standard across SaaS builds.',
    },
    {
      title: 'Transparent weekly delivery',
      text: 'Direct Slack channels, live Linear sprint boards, and recorded Friday demos keep every stakeholder aligned.',
    },
  ],
};

const P = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=320`;
export const testimonials = [
  {
    quote:
      'CartStacks took our multi-tenant SaaS from wireframes to paying enterprise pilots in six weeks — without cutting a single corner on code quality.',
    name: 'Maya Alvarez',
    title: 'Co-Founder & COO',
    company: 'Halden',
    photo: P(18788183),
  },
  {
    quote:
      'They rebuilt our marketing flagship and custom client portal under one design system. Demo bookings doubled in the first quarter after launch.',
    name: 'Marcus Lim',
    title: 'VP of Product',
    company: 'Oakline',
    photo: P(36763381),
  },
  {
    quote:
      'Replacing five disconnected spreadsheets with a tailored CartStacks operations platform saved our account managers ten hours every single week.',
    name: 'Camila Duarte',
    title: 'Head of Operations',
    company: 'Quillon',
    photo: P(35495792),
  },
  {
    quote:
      'Working with CartStacks feels like having a founding engineering team on tap. Every Friday demo shipped straight to production cleanly.',
    name: 'Luca Moretti',
    title: 'Founder',
    company: 'Tessera',
    photo: P(5088236),
  },
];

export const stats = [
  { value: 65, suffix: '+', label: 'custom SaaS & web products shipped' },
  { value: 4.9, suffix: '/5', label: 'average client satisfaction score', decimals: 1 },
  { value: 14, suffix: ' days', label: 'median time to first clickable build' },
  { value: 99.9, suffix: '%', label: 'uptime across managed cloud apps', decimals: 1 },
];

export const pricing = {
  yearlyBadge: 'Save 20% quarterly+',
  tiers: [
    {
      name: 'Launch Website',
      monthly: 3000,
      yearly: 2400,
      unit: '/sprint',
      note: 'bundled retainer rate',
      features: [
        'Bespoke SaaS or agency website',
        'Custom design system & 3D motion',
        'Headless CMS & technical SEO',
        'Sub-second performance launch',
      ],
      cta: { label: 'Request website quote', href: '#get-started' },
    },
    {
      name: 'SaaS Build Squad',
      popular: true,
      monthly: 6000,
      yearly: 4800,
      unit: '/month',
      note: 'billed quarterly or yearly',
      features: [
        'Dedicated senior full-stack & UI squad',
        'Custom SaaS, billing, auth & APIs',
        'Weekly staging demos & automated QA',
        '100% GitHub repo & IP transfer',
      ],
      cta: { label: 'Book a discovery call', href: '#get-started' },
    },
    {
      name: 'Enterprise Partner',
      monthly: 12000,
      yearly: 9600,
      unit: '/month',
      note: 'billed quarterly or yearly',
      features: [
        'Multi-engineer product & AI squad',
        'Custom ERP, CRM & cloud migration',
        'Dedicated technical architect & SLA',
        'SSO, security review & priority support',
      ],
      cta: {
        label: 'Talk to engineering',
        href: 'mailto:rahatiqbal420@gmail.com?subject=CartStacks%20Enterprise%20Inquiry',
      },
    },
  ],
  note: 'Early-stage startups and non-profits qualify for tailored milestone payment schedules.',
};

export const faq = [
  {
    q: 'What types of websites and software does CartStacks build?',
    a: 'We engineer full-stack SaaS platforms, high-converting marketing websites, custom e-commerce storefronts, B2B client portals, internal ERPs/CRMs, and AI workflow tools tailored to your business.',
  },
  {
    q: 'Who owns the source code and intellectual property?',
    a: 'You do — 100%. Every repository, Figma design file, database, and cloud account is created inside your own organization with zero proprietary lock-in.',
  },
  {
    q: 'How fast can we launch an MVP or custom website?',
    a: 'Custom marketing websites typically ship in 2–3 weeks. Full-stack SaaS MVPs and custom software platforms reach their first clickable build within 14 days and launch in 4–8 weeks.',
  },
  {
    q: 'Can you integrate with our existing CRM, payments, and APIs?',
    a: 'Yes. We routinely build production integrations with Stripe, Salesforce, HubSpot, Slack, Linear, Notion, Airtable, ERP systems, and custom REST or GraphQL APIs.',
  },
  {
    q: 'Do you provide ongoing maintenance and feature scaling after launch?',
    a: 'Yes. Clients can transition cleanly to our flexible monthly retainer squad for continuous feature velocity, cloud monitoring, and SLA support, or hand off to an internal team.',
  },
  {
    q: 'How do we start a project with CartStacks?',
    a: 'Book a free 30-minute discovery call below. Within 48 hours we deliver a clear technical architecture plan, sprint timeline, and transparent fixed or retainer quote.',
  },
];

export const closing = {
  h2: 'Ship your next SaaS product without hiring a full department',
  primary: 'Book a discovery call',
  secondary: 'Request service scope',
  note: 'Free 30-minute technical scoping call. Response within 24 hours.',
};

export const footer = {
  columns: [
    {
      title: 'Services',
      links: ['Overview', 'How it works', 'Integrations', 'Ownership', 'Pricing', 'Questions'],
    },
    { title: 'Agency', links: ['Clients', 'About', 'Careers', 'Contact'] },
    { title: 'Resources', links: ['Service catalog', 'Tech stack', 'Security', 'Status'] },
    { title: 'Legal', links: ['Privacy', 'Terms', 'MSA & IP'] },
  ],
  copyright: '© 2026 CartStacks — An RHT Ventures Ltd. Brand.',
  social: [
    { n: 'X', href: 'https://x.com/cartstacks' },
    { n: 'LinkedIn', href: 'https://linkedin.com/company/cartstacks' },
    { n: 'GitHub', href: 'https://github.com/cartstacks' },
  ],
};
