import type { BrandEntity } from '../../types/cms';

export const CV_PDF_ASSET_URL = '/assets/aistudio/MD_Rahat_Iqbal__CV.Main_5daa5f88.pdf';
export const CV_PDF_DEFAULT_FILENAME = 'MD_Rahat_Iqbal_CV.pdf';

/**
 * Exact section serial following the top navigation bar:
 * 01 Profile -> 02 Experience -> 03 Ventures -> 04 Projects -> 05 Resume -> 06 Contact
 */
export const BIO_NAV_SECTION_SERIAL = [
  { index: '01', id: 'story', navLabel: 'Profile' },
  { index: '02', id: 'experience', navLabel: 'Experience' },
  { index: '03', id: 'ventures', navLabel: 'Ventures' },
  { index: '04', id: 'campaigns', navLabel: 'Projects' },
  { index: '05', id: 'credentials', navLabel: 'Resume' },
  { index: '06', id: 'contact', navLabel: 'Contact' },
] as const;

export interface CvMetricItem {
  value: string;
  label: string;
  context: string;
}

export interface CvProvenStrength {
  id: string;
  index: string;
  metric: string;
  metricUnit: string;
  title: string;
  tagline: string;
  provenBy: string;
  proofPoints: readonly {
    label: string;
    detail: string;
  }[];
  capabilities: readonly string[];
  organizations: readonly string[];
}

export interface CvSkillGroup {
  index: string;
  title: string;
  shortTitle: string;
  focus: string;
  items: string[];
}

export interface CvExperienceEntry {
  id: string;
  role: string;
  company: string;
  division?: string;
  location: string;
  period: string;
  focusArea: string;
  highlights: string[];
  /** Backwards-compatible fields kept for consumers */
  organization: string;
  bullets: string[];
}

export interface CvCampaignItem {
  index: string;
  client: string;
  domain: string;
  title: string;
  objective: string;
  execution: string;
  deliverable: string;
  summary: string;
}

export interface CvEducationItem {
  degree: string;
  major: string;
  institution: string;
  metric: string;
  status?: string;
  year: string;
}

export interface CvCertificationItem {
  title: string;
  issuer: string;
  status: string;
}

export interface CvLeadershipItem {
  role: string;
  organization: string;
  period: string;
  scope: string;
}

export interface CvLanguageItem {
  label: string;
  proficiency: string;
}

export interface CvReferenceItem {
  name: string;
  role: string;
  organization: string;
  phone: string;
}

export const CV_PROFILE = {
  fullName: 'MD. Rahat Iqbal',
  headline: 'Business Intelligence · Digital Growth · AI-Driven Operations',
  fullHeadline:
    'Business Administration Intelligence & Digital Marketing | Data Analytics, Administrative Expert & AI Driven Operation',
  location: 'Rampura, Dhaka, Bangladesh',
  phone: '+880 1308 050 850',
  email: 'rahat.iqbal.bd@gmail.com',
  linkedin: 'https://www.linkedin.com/in/mr-rht/',
  /** Concise executive positioning distilled from CV summary (zero wall of text) */
  positioning:
    'Accounting-trained strategist turning campaign analytics, multi-platform content systems, and AI workflows into verified commercial outcomes.',
  summaryPillars: [
    'Quantitative analysis & financial discipline',
    'Multi-channel paid acquisition & lead systems',
    'Process automation & AI-assisted operations',
  ],
  summary:
    'High adaptability professional combining an accounting foundation with digital growth and business intelligence capabilities. Demonstrates a steep learning curve and cross-functional agility across quantitative analysis, process optimization, and digital marketing execution.',
} as const;

export const CV_SIGNATURE_PROOF = {
  focalValue: '+40%',
  focalTitle: 'Verified Sales Target Outperformance',
  focalContext: 'Consultative B2C execution · Zero Game Zone (2021–2023)',
  evidenceRows: [
    {
      index: '01',
      domain: 'Paid Growth & BI',
      proof: 'Full Meta Ads SME lead playbook · BIZTRADE',
    },
    {
      index: '02',
      domain: 'Content Scale',
      proof: '4-channel EdTech publishing & QA · ALOPOTH',
    },
    {
      index: '03',
      domain: 'Analytics & Testing',
      proof: 'Market research & A/B optimization · BIZDATA',
    },
    {
      index: '04',
      domain: 'Academic & Training',
      proof: '4.92/5 HSC · 5-yr IELTS & Business trainer',
    },
  ],
} as const;

export const CV_PROVEN_STRENGTHS: readonly CvProvenStrength[] = [
  {
    id: 'revenue-growth',
    index: '01',
    metric: '+40%',
    metricUnit: 'Above Sales Target',
    title: 'Revenue & Paid Acquisition',
    tagline: 'ROI-disciplined demand capture & consultative conversion',
    provenBy: 'Zero Game Zone · BIZTRADE · GLOBANTA360',
    proofPoints: [
      {
        label: 'Consultative Sales Outperformance',
        detail:
          'Exceeded customer sales targets by 40% (2021–2023) via needs-based recommendations and retention.',
      },
      {
        label: 'Budget-Constrained SME Lead Engine',
        detail:
          'Built BIZTRADE’s full Meta Ads trade-license playbook with audience segmentation and Bangla testimonial creative.',
      },
      {
        label: 'B2B Agency Pipeline Development',
        detail:
          'Identified and pitched prospective corporate clients at GLOBANTA360 to establish qualified partnerships.',
      },
    ],
    capabilities: [
      'Multi-Channel Paid Strategy (Meta & Google)',
      'Campaign Budget & Bid Optimization',
      'Audience Segmentation & End-to-End Lead Generation',
      'Creative & Conversion Testing (A/B)',
      'Go-to-Market Planning & Business Development',
    ],
    organizations: ['Zero Game Zone', 'BIZTRADE', 'GLOBANTA360', 'Hypeskills Certified'],
  },
  {
    id: 'financial-bi',
    index: '02',
    metric: '4.92 / 5',
    metricUnit: 'HSC · 3.31 BBA Acct.',
    title: 'Financial & Business Intelligence',
    tagline: 'Accounting rigor translated into commercial KPI decisions',
    provenBy: 'Southeast University · BIZTRADE · BIZDATA INSIGHTS',
    proofPoints: [
      {
        label: 'Formal Accounting & Academic Track',
        detail:
          'BBA Major in Accounting (CGPA 3.31 / 4.00, 2026) built on 4.92 / 5.00 HSC Business Studies distinction.',
      },
      {
        label: 'BI-Driven Campaign Optimization',
        detail:
          'Translated campaign and business performance datasets at BIZTRADE into targeting and budget reallocation.',
      },
      {
        label: 'Infotech Market Intelligence',
        detail:
          'Supported BIZDATA INSIGHTS campaigns through structured market research, data analytics, and A/B analysis.',
      },
    ],
    capabilities: [
      'Financial Planning & Budget Allocation',
      'Business Logic & Unit-Economics Modeling',
      'KPI Dashboards & Data Visualisation',
      'Market & Competitor Research',
      'Executive & Stakeholder Presentations',
    ],
    organizations: ['Southeast University', 'National Ideal College', 'BIZTRADE', 'BIZDATA INSIGHTS'],
  },
  {
    id: 'content-systems',
    index: '03',
    metric: '4 Channels',
    metricUnit: 'YT · FB · LI · TikTok',
    title: 'Multi-Platform Content Ops',
    tagline: 'Standardized publishing infrastructure at educational scale',
    provenBy: 'ALOPOTH EdTech · ARMEDANGELS Impact App',
    proofPoints: [
      {
        label: 'Cross-Platform EdTech Reach',
        detail:
          'Leads digital content operations at ALOPOTH across YouTube, Facebook, LinkedIn, and TikTok for HSC & SSC audiences.',
      },
      {
        label: 'End-to-End Publishing Infrastructure',
        detail:
          'Owns asset taxonomy, filename conventions, metadata architecture, creative copy formatting, and post-publish QA.',
      },
      {
        label: 'Brand Campaign Audit & Sharpening',
        detail:
          'Audited and restructured the ARMEDANGELS Impact App campaign document to resolve messaging inconsistencies.',
      },
    ],
    capabilities: [
      'Long & Short-Form Video Publishing Systems',
      'Editorial Governance & Cross-Platform QA',
      'Bilingual Copywriting (Bangla & English)',
      'Brand Positioning & Campaign Audits',
      'Educator & Contributor Workflow Coordination',
    ],
    organizations: ['ALOPOTH EdTech', 'ARMEDANGELS Impact App'],
  },
  {
    id: 'ai-leadership',
    index: '04',
    metric: '5 Years',
    metricUnit: 'Trainer & AI Workflows',
    title: 'AI Operations & Leadership',
    tagline: 'Process automation backed by bilingual executive communication',
    provenBy: '2020–2025 Instruction · SEU Ambassador · Alison Certified',
    proofPoints: [
      {
        label: 'Five Years of Business & IELTS Instruction',
        detail:
          'Trained students across IELTS, Accounting, Finance, Management, Marketing, and English (2020–2025).',
      },
      {
        label: 'AI-Assisted Workflow Standardization',
        detail:
          'Integrates prompt engineering, process automation, and modern digital stacks for agile cross-functional delivery.',
      },
      {
        label: 'Institutional Representation & Certifications',
        detail:
          'Southeast University Brand Ambassador (2022–2024); certified in Administrative Ops & Meta Ads Ecommerce.',
      },
    ],
    capabilities: [
      'AI Workflow Integration & Prompt Engineering',
      'Process Automation & SOP Standardization',
      'Digital Tool Stack Mastery & Agile Execution',
      'Trainer-Level English & Native Bangla Fluency',
      'Cross-Departmental Stakeholder Alignment',
    ],
    organizations: ['Southeast University', 'Alison.com Certified', 'Hypeskills Agency'],
  },
] as const;

export const CV_KEY_METRICS: readonly CvMetricItem[] = [
  {
    value: '+40%',
    label: 'Sales Target Outperformance',
    context: 'Consultative B2C execution · Zero Game Zone',
  },
  {
    value: '5 Roles',
    label: 'Cross-Functional Track Record',
    context: 'EdTech · Business Intelligence · Agency · Retail',
  },
  {
    value: '5 Yrs',
    label: 'Academic & IELTS Instruction',
    context: 'Accounting · Finance · Marketing · English (2020–2025)',
  },
  {
    value: '4.92 / 5',
    label: 'HSC Business Studies CGPA',
    context: 'BBA Accounting 3.31 / 4.00 · Southeast University (2026)',
  },
] as const;

export const CV_CORE_SKILLS: readonly CvSkillGroup[] = [
  {
    index: '01',
    title: 'Financial & Business Intelligence',
    shortTitle: 'Business Intelligence',
    focus: 'Analytical rigor & capital clarity',
    items: [
      'Planning & Allocation',
      'Business Logic Understanding',
      'KPI Dashboards & Data Visualisation',
      'Market & Competitor Research',
    ],
  },
  {
    index: '02',
    title: 'Digital Go-to-Market & Acquisition',
    shortTitle: 'Paid Acquisition',
    focus: 'ROI-disciplined demand capture',
    items: [
      'Multi-Channel Paid Strategy (Meta & Google)',
      'Campaign Budget & Bid Optimization',
      'Audience Segmentation',
      'End-to-End Lead Generation',
      'Creative & Conversion Testing (A/B)',
    ],
  },
  {
    index: '03',
    title: 'Systems, AI & Continuous Learning',
    shortTitle: 'Systems & AI Ops',
    focus: 'Modern operational leverage',
    items: [
      'AI Workflow Integration & Prompt Engineering',
      'Process Automation & Standardization',
      'Digital Tool Stack Mastery',
      'Agile Cross-Functional Execution',
    ],
  },
  {
    index: '04',
    title: 'Content Systems & Brand Positioning',
    shortTitle: 'Content Systems',
    focus: 'Structured multi-platform authority',
    items: [
      'Long & Short-Form Video Publishing Workflows',
      'Editorial Governance & QA',
      'Bilingual Copywriting (Bangla / English)',
      'Brand Strategy',
    ],
  },
  {
    index: '05',
    title: 'Commercial Strategy & Stakeholders',
    shortTitle: 'Commercial Strategy',
    focus: 'Client acquisition & executive alignment',
    items: [
      'Go-to-Market Planning',
      'Cross-Departmental Collaboration',
      'Strategic Client & Executive Presentations',
      'Business Development',
    ],
  },
] as const;

export const CV_EXPERIENCE: readonly CvExperienceEntry[] = [
  {
    id: 'alopoth-dms',
    role: 'Digital Marketing Specialist',
    company: 'ALOPOTH',
    division: 'EdTech',
    location: 'Dhania, Jatrabari, Dhaka',
    period: 'Aug 2026 – Present',
    focusArea: 'Multi-Platform Growth & Publishing Infrastructure',
    organization: 'ALOPOTH – EdTech | Dhania, Jatrabari, Dhaka',
    highlights: [
      'Direct content operations across YouTube, Facebook, LinkedIn, and TikTok for HSC & SSC educational reach.',
      'Own publishing infrastructure: asset taxonomy, metadata standards, creative copy formatting, and post-publish QA.',
      'Coordinate subject-matter educators into repeatable, publish-ready lecture series packages.',
    ],
    bullets: [
      'Direct content operations across YouTube, Facebook, LinkedIn, and TikTok for HSC & SSC educational reach.',
      'Own publishing infrastructure: asset taxonomy, metadata standards, creative copy formatting, and post-publish QA.',
      'Coordinate subject-matter educators into repeatable, publish-ready lecture series packages.',
    ],
  },
  {
    id: 'biztrade-bi',
    role: 'BI Analyst & Digital Marketing Executive',
    company: 'BIZTRADE',
    division: 'D Impact Ventures Ltd.',
    location: 'Banani, Dhaka',
    period: 'Jul 2026 – Aug 2026',
    focusArea: 'Campaign Analytics & SME Lead Acquisition',
    organization: 'BIZTRADE - D Impact Ventures Ltd. | Chairman Bari, Banani, Dhaka',
    highlights: [
      'Led end-to-end digital strategy, converting campaign metrics into targeting, budget, and creative adjustments.',
      'Built a full Meta Ads SME lead-generation framework calibrated for tight monthly budgets.',
      'Analyzed acquisition funnels and commercial datasets to elevate lead quality and decision speed.',
    ],
    bullets: [
      'Led end-to-end digital strategy, converting campaign metrics into targeting, budget, and creative adjustments.',
      'Built a full Meta Ads SME lead-generation framework calibrated for tight monthly budgets.',
      'Analyzed acquisition funnels and commercial datasets to elevate lead quality and decision speed.',
    ],
  },
  {
    id: 'globanta-bda',
    role: 'Business Development Associate',
    company: 'GLOBANTA360',
    division: 'GLOBANTA',
    location: 'Gulshan, Dhaka',
    period: 'May 2026 – Aug 2026',
    focusArea: 'Agency Client Pipeline & Pitching',
    organization: 'GLOBANTA360 – GLOBANTA | Nikeon, Gulshan, Dhaka',
    highlights: [
      'Sourced and pitched prospective corporate clients on agency marketing capabilities.',
      'Cultivated qualified commercial pipelines and long-term partner relationships.',
    ],
    bullets: [
      'Sourced and pitched prospective corporate clients on agency marketing capabilities.',
      'Cultivated qualified commercial pipelines and long-term partner relationships.',
    ],
  },
  {
    id: 'bizdata-intern',
    role: 'Digital Marketing Intern',
    company: 'BIZDATA INSIGHTS',
    division: 'D Impact Ventures Ltd.',
    location: 'Banani, Dhaka',
    period: 'Sep 2025 – Dec 2025',
    focusArea: 'Market Research & A/B Experimentation',
    organization: 'BIZDATA INSIGHTS - D Impact Ventures Ltd. | Chairman Bari, Banani, Dhaka',
    highlights: [
      'Supported infotech digital campaigns through structured market research and data analytics.',
      'Executed A/B creative and audience tests to improve engagement and campaign efficiency.',
    ],
    bullets: [
      'Supported infotech digital campaigns through structured market research and data analytics.',
      'Executed A/B creative and audience tests to improve engagement and campaign efficiency.',
    ],
  },
  {
    id: 'zero-game-zone',
    role: 'Sales Executive',
    company: 'Zero Game Zone',
    location: 'Khilgaon, Taltola, Dhaka',
    period: '2021 – 2023',
    focusArea: 'Consultative Sales & Retention',
    organization: 'Zero Game Zone | Khilgaon, Taltola',
    highlights: [
      'Exceeded customer sales targets by 40% via consultative, needs-based recommendations.',
      'Built durable client loyalty that drove consistent repeat revenue and satisfaction.',
    ],
    bullets: [
      'Exceeded customer sales targets by 40% via consultative, needs-based recommendations.',
      'Built durable client loyalty that drove consistent repeat revenue and satisfaction.',
    ],
  },
] as const;

export const CV_CAMPAIGNS: readonly CvCampaignItem[] = [
  {
    index: '01',
    client: 'BIZTRADE Advisory',
    domain: 'Paid Acquisition · Meta Ads',
    title: 'SME Trade-License Lead Generation Playbook',
    objective: 'Acquire & renew trade-license clients on a constrained monthly budget.',
    execution: 'Audience segmentation paired with testimonial-driven Bangla ad creative.',
    deliverable: 'Full-funnel Meta Ads strategy & budget allocation playbook.',
    summary:
      'Meta Ads lead-generation playbook for Bangladeshi SMEs with segmented audiences and Bangla testimonial creative.',
  },
  {
    index: '02',
    client: 'ALOPOTH EdTech',
    domain: 'Content Operations · Multi-Platform',
    title: 'HSC & SSC Multi-Platform Video System',
    objective: 'Standardize large-scale educational video publishing across channels.',
    execution: 'Unified naming conventions, metadata architecture, and cross-platform QA.',
    deliverable: 'Scalable YouTube, Facebook, and short-form publishing SOP.',
    summary:
      'Structured publishing conventions across YouTube, Facebook, and short-form video for HSC and SSC lectures.',
  },
  {
    index: '03',
    client: 'ARMEDANGELS Impact App',
    domain: 'Campaign Audit · Brand Positioning',
    title: 'Campaign Messaging & Document Optimisation',
    objective: 'Eliminate strategic inconsistencies prior to campaign launch.',
    execution: 'Comprehensive copy & positioning audit restructuring core narratives.',
    deliverable: 'Execution-ready campaign architecture with sharpened brand clarity.',
    summary:
      'Audited and restructured a marketing campaign document, resolving inconsistencies and sharpening brand messaging.',
  },
] as const;

export const CV_EDUCATION: readonly CvEducationItem[] = [
  {
    degree: 'Bachelor of Business Administration (BBA)',
    major: 'Major: Accounting',
    institution: 'Southeast University, Dhaka',
    metric: 'CGPA 3.31 / 4.00',
    status: 'Final semester in progress',
    year: '2026',
  },
  {
    degree: 'Higher Secondary Certificate (HSC)',
    major: 'Major: Business Studies',
    institution: 'National Ideal College, Dhaka',
    metric: 'CGPA 4.92 / 5.00',
    year: 'HSC',
  },
] as const;

export const CV_CERTIFICATIONS: readonly CvCertificationItem[] = [
  {
    title: 'Meta Ads Campaign + Ecommerce Bootcamp',
    issuer: 'Hypeskills Agency',
    status: 'Completed',
  },
  {
    title: 'Administrative Assistant Certification',
    issuer: 'Alison.com',
    status: 'Completed',
  },
  {
    title: 'Business Administration (Diploma-Equivalent)',
    issuer: 'Alison.com',
    status: 'In Progress',
  },
] as const;

export const CV_LEADERSHIP: readonly CvLeadershipItem[] = [
  {
    role: 'Business Studies & English Trainer',
    organization: 'Independent Instruction',
    period: '2020 – 2025',
    scope: 'IELTS, Accounting, Finance, Management, Marketing & Academic English.',
  },
  {
    role: 'Brand Ambassador',
    organization: 'Southeast University',
    period: '2022 – 2024',
    scope: 'Academic representation, campus outreach coordination & institutional events.',
  },
] as const;

export const CV_LANGUAGES: readonly CvLanguageItem[] = [
  { label: 'Bangla', proficiency: 'Native' },
  { label: 'English', proficiency: 'Trainer Level Proficiency' },
  { label: 'Multilingual Track', proficiency: 'Active extra-curricular development' },
] as const;

export const CV_REFERENCES: readonly CvReferenceItem[] = [
  {
    name: 'Md. Kohinur Islam',
    role: 'Senior Principal Officer',
    organization: 'National Bank Limited',
    phone: '+880 1778 222 304',
  },
  {
    name: 'S. M. Raihan Uddin',
    role: 'Co-Ordinator',
    organization: 'Southeast University',
    phone: '+880 1622 341 278',
  },
] as const;

export function resolveCvDownloadUrl(cmsCvUrl?: string | null): string {
  const trimmed = (cmsCvUrl || '').trim();
  return trimmed.length > 0 ? trimmed : CV_PDF_ASSET_URL;
}

export function filterPublishedVentures(brands: BrandEntity[]): BrandEntity[] {
  return brands
    .filter((brand) => brand.status === 'published')
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);
}
