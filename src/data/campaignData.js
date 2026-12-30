/**
 * Central campaign content module.
 *
 * AUTHORITATIVE SOURCE:
 * Populated directly from the official "Murang'a Transformation Manifesto" PDF.
 * Commitments, numbers, targets, philosophy, handle, and hashtags preserve the
 * original document without inventing promises, achievements, or contact details.
 */

export const siteMeta = {
  canonicalOrigin: 'https://www.mburunjoroge.live',
  canonicalUrl: 'https://www.mburunjoroge.live/',
  siteName: 'Robert Mburu Njoroge — Official Website',
  title: "Robert Mburu Njoroge | Murang'a Senatorial Candidate 2027 — Official Website",
  description:
    "Official website of Robert Mburu Njoroge, Murang'a Senatorial Candidate 2027 (DCP — SKIZA WAKENYA). 20+ years in global development and public health. Explore his profile, priorities, and the Murang'a Transformation Manifesto.",
  volunteerTitle: "Volunteer With Us | Robert Mburu Njoroge — Murang'a Senate 2027",
  volunteerDescription:
    "Be part of the change for Murang'a County. Register your interest in volunteering with the Robert Mburu Njoroge campaign team.",
  adminLoginTitle: 'Admin Sign In | Robert Mburu Njoroge',
  adminDashboardTitle: 'Admin Dashboard | Robert Mburu Njoroge',
};

export const candidate = {
  fullName: 'Robert Mburu Njoroge',
  firstName: 'Robert',
  initials: 'MN',
  role: "Murang'a Senatorial Candidate 2027",
  county: "Murang'a County",
  slogan: "Murang'a Mbere!",
  secondarySlogan: "Utheri wa Murang'a",
  headlineQuote: "Murang'a Deserves Results, Not Excuses!",
  manifestoQuote:
    'A new standard of Senate leadership built on transparency, accountability, and service.',
  tagline: "Accountability. Opportunity. A Stronger Murang'a.",
  personalBio:
    "A global development and public health professional with over 20 years of experience designing, managing, and advising on large-scale programs across food security, health systems, rural livelihoods, and WASH — bringing disciplined, evidence-based leadership to Murang'a County.",
  closingMotto:
    'Together for Agricultural Prosperity, Fiscal Transparency & Universal Healthcare',
  values: ['Our People', 'Our Land', 'Our Future'],
  partyShort: 'DCP',
  partyMotto: 'SKIZA WAKENYA',
  socialHandle: 'senmburunjoroge',
  hashtags: ['#MburuNjorogeForSenator2027'],
  // Official candidate photograph extracted verbatim from page 2 of the manifesto PDF.
  portraitPath: '/images/mburu-njoroge-portrait.jpg',
  iconPath: '/images/mburu-njoroge-icon.jpg',
  portraitAvailable: true,
  portraitAlt: "Official portrait of Robert Mburu Njoroge, Murang'a Senatorial Candidate 2027",
};

export const navigationLinks = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Manifesto', href: '#manifesto' },
  { label: 'Videos', href: '#videos' },
  { label: 'Priorities', href: '#priorities' },
  { label: 'Support', href: '#support' },
  { label: 'Contact', href: '#contact' },
];

export const aboutProfile = {
  eyebrow: 'Candidate Profile',
  heading: '20 Years of Project Management Discipline',
  lead: "Murang'a County possesses immense agricultural, human, and strategic potential, depressed by systemic inefficiencies that depress household incomes.",
  corePhilosophy: {
    label: 'Core Philosophy',
    statement: 'Evidence-Based Legislation, Fiscal Discipline, and Measurable Oversight',
  },
  politicalAffiliation: {
    label: 'Political Affiliation',
    partyName: 'DCP — SKIZA WAKENYA',
    description:
      "Contesting the 2027 Murang'a County Senatorial seat under the DCP / SKIZA WAKENYA banner, uniting listening-based public participation with disciplined, evidence-based oversight.",
  },
  inefficiencies: [
    'Fragmented agricultural value chains',
    'Deteriorating rural road networks',
    'Opaque fiscal management',
  ],
  summaryParagraph:
    'As Senator Candidate, my manifesto outlines a technocratic, metrics-driven framework to optimize county resources, protect farmer earnings, expand youth enterprise, and enforce strict accountability across all constituencies.',
  credentials: [
    {
      id: 'experience',
      label: 'Global Development & Public Health',
      value: '20+ Years',
      detail:
        'Dedicated to designing, managing, and advising on large-scale development programs for international organizations at national and regional levels. Holds a Master degree in Public Health.',
      icon: 'Globe',
    },
    {
      id: 'technical-scope',
      label: 'Technical Scope & Accountability',
      value: 'Metrics-Driven',
      detail:
        'Work spans public health systems, food security, rural livelihoods, water, sanitation, hygiene, and emergency response — grounded in indicators, community participation, and strict financial audits.',
      icon: 'GraduationCap',
    },
    {
      id: 'mandate',
      label: 'Senate Standard',
      value: 'Results, Not Excuses',
      detail:
        'A new standard of Senate leadership built on transparency, accountability, and service across all 8 sub-counties and 35 wards of Murang’a County.',
      icon: 'Landmark',
    },
  ],
};

export const manifestoPillars = [
  {
    id: 'agriculture',
    number: 'I',
    title: 'Agricultural Value-Chain Optimization, Food Security & Farmer Earnings',
    tagline: 'Leveraging 20 years of food security and livelihood program design.',
    listStyle: 'bullet',
    icon: 'Sprout',
    accent: 'forest',
    commitments: [
      {
        label: 'Statutory Price Floors & Market Protection',
        text: 'Sponsor national legislation to establish Guaranteed Minimum Returns (GMR) and stabilize input costs for Murang’a’s core value chains: tea, coffee, macadamia, mangoes, bananas, avocados, small-scale horticulture, and dairy.',
        parts: [
          {
            text: 'Sponsor national legislation to establish Guaranteed Minimum Returns (GMR) and stabilize input costs for Murang’a’s core value chains: ',
          },
          {
            text: 'tea, coffee, macadamia, mangoes, bananas, avocados, small-scale horticulture, and dairy.',
            bold: true,
          },
        ],
      },
      {
        label: 'Forensic Cooperative Audits',
        text: 'Enforce mandatory digital ledger reporting and independent forensic audits across agricultural cooperatives, SACCOs, and factories to eliminate hidden deductions and middleman cartels.',
      },
      {
        label: 'Localized Agro-Processing & Cold Storage',
        text: 'Ring-fence conditional grants and county development allocations to build ward-level cold-storage hubs and value-addition facilities, reducing post-harvest losses and boosting household nutrition and income.',
      },
    ],
    sourceNote: 'Source: Murang’a Transformation Manifesto, Pillar I (Page 4).',
  },
  {
    id: 'fiscal-transparency',
    number: 'II',
    title: 'County Resource Allocation & Radical Fiscal Transparency',
    tagline: 'Applying international grant-compliance and fiduciary accountability standards.',
    listStyle: 'bullet',
    icon: 'Scale',
    accent: 'navy',
    commitments: [
      {
        label: 'Real-Time Open-Budget Portal',
        text: 'Champion county legislation requiring quarterly, ward-by-ward publication of all procurement awards, pending bills, contractor identities, and project completion status across all 35 wards.',
      },
      {
        label: 'Strict Enforcement of the PFM Act',
        text: 'Utilize the Senate County Public Accounts Committee (CPAC) to enforce the statutory ceiling on recurrent expenditure, ensuring at least 30% of Murang’a’s budget is executed on verifiable capital development.',
        parts: [
          {
            text: 'Utilize the Senate County Public Accounts Committee (CPAC) to enforce the statutory ceiling on recurrent expenditure, ensuring at least ',
          },
          {
            text: '30% of Murang’a’s budget',
            bold: true,
          },
          {
            text: ' is executed on verifiable capital development.',
          },
        ],
      },
      {
        label: 'Pre-Budget Technical Clinics',
        text: 'Operationalize Skiza Wakenya by holding structured, data-backed public participation clinics in every ward where residents audit past expenditure before approving new budgets.',
        parts: [
          { text: 'Operationalize ' },
          { text: 'Skiza Wakenya', italic: true },
          {
            text: ' by holding structured, data-backed public participation clinics in every ward where residents audit past expenditure before approving new budgets.',
          },
        ],
      },
    ],
    sourceNote: 'Source: Murang’a Transformation Manifesto, Pillar II (Page 4).',
  },
  {
    id: 'healthcare',
    number: 'III',
    title: 'Universal Healthcare Access, Nutrition, Water Infrastructure & System Efficiency',
    detailTitle: 'Universal Healthcare Access & System Efficiency',
    tagline:
      'Drawing directly from two decades of national and regional health, nutrition & WASH advisory work.',
    listStyle: 'numbered',
    icon: 'HeartPulse',
    accent: 'forest',
    commitments: [
      {
        prefix: '1.',
        label: 'Level 3 & Level 4 Facility Upgrading',
        text: 'Ring-fence conditional health grants to equip sub-county hospitals and rural dispensaries with reliable diagnostic laboratories, chronic and maternal care units, and auditable pharmaceutical inventory systems to eliminate drug stock-outs.',
      },
      {
        prefix: '2.',
        label: 'Pharmaceutical & Diagnostic Supply Chain Reform',
        text: 'Conduct regular Senate audits of KEMSA and county medical supply chains to eliminate drug stock-outs and equip Level 3 and Level 4 hospitals with functional laboratories and maternal care units.',
      },
      {
        prefix: '3.',
        label: 'Community Health Promoter (CHP) Institutionalization',
        text: 'Legislate timely, standardized stipends, digital diagnostic tools, and clear referral pathways for CHPs delivering preventive healthcare and child nutrition tracking at the household level.',
      },
      {
        prefix: '4.',
        label: 'WASH Services Expansion',
        text: 'Prioritize conditional grants toward piped water extensions and modern sanitation infrastructure in schools, health facilities, and market centers.',
      },
      {
        prefix: '5.',
        label: 'Health Worker Welfare',
        text: 'Enforce timely statutory remittances and predictable career progression for doctors, nurses, and clinical officers to end recurring industrial strikes.',
      },
      {
        prefix: '6.',
        label: 'Emergency Healthcare & Ambulance Services',
        text: "Enforce access to emergency medical services and ambulance services for Murang'a residents, ensuring access within 45 minutes across all 35 Murang'a wards.",
      },
    ],
    sourceNote: 'Source: Murang’a Transformation Manifesto, Pillar III (Pages 3 & 5).',
  },
  {
    id: 'roads',
    number: 'IV',
    title: 'All-Weather Feeder Roads & Rural Connectivity',
    tagline: 'Applying infrastructure project-cycle management to eliminate stalled roadworks.',
    listStyle: 'bullet',
    icon: 'Route',
    accent: 'navy',
    commitments: [
      {
        label: 'GIS-Mapped Road Registry',
        text: 'Mandate a publicly accessible, GPS-tagged inventory of all county feeder roads, linking contractor payments strictly to verified engineering certificates rather than political patronage.',
      },
      {
        label: 'Farm-to-Market Priority Corridors',
        text: 'Direct county road maintenance funds toward grading, drainage, and murraming critical agricultural access roads.',
      },
      {
        label: 'County Machinery Utilization Audits',
        text: 'Require quarterly logs on the deployment, fuel consumption, and maintenance of county-owned graders and excavators to prevent artificial equipment breakdowns and inflated private tenders.',
      },
    ],
    sourceNote: 'Source: Murang’a Transformation Manifesto, Pillar IV (Page 6).',
  },
  {
    id: 'youth',
    number: 'V',
    title: 'Youth Livelihoods, Education & Enterprise Incubation',
    tagline: 'Connecting technical education directly to market demand.',
    listStyle: 'bullet',
    icon: 'Briefcase',
    accent: 'forest',
    commitments: [
      {
        label: 'TVET Curriculum & Industry Alignment',
        text: 'Partner with Murang’a University of Technology and local TVETs to align vocational training with high-growth sectors: precision agriculture, solar installation, ICT, and light manufacturing.',
      },
      {
        label: 'Ward Innovation & AGPO Compliance Hubs',
        text: 'Establish youth enterprise desks in all 8 sub-counties to help youth and women register businesses, access affordable credit, and secure the mandatory 30% Access to County and National Government Procurement Opportunities (AGPO) tenders.',
        parts: [
          {
            text: 'Establish youth enterprise desks in all 8 sub-counties to help youth and women register businesses, access affordable credit, and secure the mandatory ',
          },
          {
            text: '30% Access to County and National Government Procurement Opportunities (AGPO)',
            bold: true,
          },
          {
            text: ' tenders.',
          },
        ],
      },
      {
        label: 'Digital Economy & BPO Connectivity',
        text: 'Lobby for county-wide fiber-optic expansion and county digital workspaces so Murang’a youth can access remote national and global Business Process Outsourcing (BPO) jobs (digital shared space hubs).',
      },
    ],
    sourceNote: 'Source: Murang’a Transformation Manifesto, Pillar V (Page 6).',
  },
  {
    id: 'security',
    number: 'VI',
    title: 'Data-Driven Security & Community Safety',
    tagline:
      'Combining institutional security coordination with public-health approaches to substance abuse.',
    listStyle: 'cards',
    icon: 'ShieldCheck',
    accent: 'navy',
    commitments: [
      {
        prefix: '01',
        label: 'Transit Corridor & Farm Security Multi-Agency Coordination',
        text: 'Use Senate representation to lobby the National Government for rational police deployment, modernized patrol vehicles, and rapid-response posts along high-risk agricultural transit routes, agricultural theft hotspots, and wild animal damage areas.',
      },
      {
        prefix: '02',
        label: 'Solar Street Lighting & Market Safety',
        text: 'Direct urban development funds toward solar-powered street lighting in all trading centers to extend safe business hours for small-scale traders and deter night-time crime.',
      },
      {
        prefix: '03',
        label: 'Public-Health Approach to Substance Abuse',
        text: 'Pair strict regulatory enforcement against unlicensed alcohol and illegal drug networks with county-funded outpatient rehabilitation, mental health counseling, and vocational reintegration for recovering youth.',
      },
    ],
    sourceNote: 'Source: Murang’a Transformation Manifesto, Pillar VI (Page 7).',
  },
];

export const keyPriorities = {
  eyebrow: 'Measurable Targets',
  heading: 'Key Priorities & Oversight Benchmarks',
  intro:
    'Concrete, verifiable targets and accountability benchmarks explicitly committed in the official Murang’a Transformation Manifesto.',
  items: [
    {
      id: 'p1',
      pillarRef: 'Pillar II',
      title: 'Capital Development Floor',
      metric: 'At Least 30%',
      description:
        'Enforce the PFM Act recurrent expenditure ceiling via Senate CPAC so at least 30% of Murang’a’s budget goes to verifiable capital development.',
      icon: 'Scale',
    },
    {
      id: 'p2',
      pillarRef: 'Pillar II',
      title: 'Quarterly Open-Budget Reporting',
      metric: 'All 35 Wards',
      description:
        'Publish procurement awards, pending bills, contractor identities, and project completion status quarterly across all 35 wards.',
      icon: 'Landmark',
    },
    {
      id: 'p3',
      pillarRef: 'Pillar III',
      title: 'Emergency & Ambulance Access',
      metric: 'Within 45 Min',
      description:
        'Ensure emergency medical services and ambulance access within 45 minutes across all 35 Murang’a wards.',
      icon: 'HeartPulse',
    },
    {
      id: 'p4',
      pillarRef: 'Pillar V',
      title: 'Youth & Women AGPO Tenders',
      metric: '30% Mandatory',
      description:
        'Help youth and women register businesses, access affordable credit, and secure the mandatory 30% AGPO procurement tenders.',
      icon: 'Briefcase',
    },
    {
      id: 'p5',
      pillarRef: 'Pillar V',
      title: 'Youth Enterprise Desks',
      metric: 'All 8 Sub-Counties',
      description:
        'Establish Ward Innovation & AGPO Compliance Hubs in all 8 sub-counties alongside county-wide fiber-optic digital workspaces.',
      icon: 'Globe',
    },
    {
      id: 'p6',
      pillarRef: 'Pillar IV',
      title: 'Road & Machinery Audits',
      metric: 'Quarterly Logs',
      description:
        'Mandate a public GPS-tagged GIS road registry and quarterly logs on deployment, fuel consumption, and maintenance of county machinery.',
      icon: 'Route',
    },
  ],
};

export const manifestoDocument = {
  title: "Murang'a Transformation Manifesto",
  subtitle: 'Official 2027 Senatorial Campaign Policy Document',
  filePath: '/documents/muranga-transformation-manifesto.pdf',
  expectedDiskPath: 'public/documents/muranga-transformation-manifesto.pdf',
  downloadFileName: 'muranga-transformation-manifesto.pdf',
};

export const campaignUpdates = {
  eyebrow: 'News & Updates',
  heading: 'Campaign Announcements & Engagements',
  intro:
    'Official statements, ward-level Skiza Wakenya listening clinics, policy briefings, and campaign updates will be published here.',
  items: [
    {
      id: 'update-1',
      category: 'Manifesto',
      date: '2027 Edition',
      title: "Murang'a Transformation Manifesto Published",
      summary:
        'All six pillars — spanning agriculture, radical fiscal transparency, universal healthcare, feeder roads, youth enterprise, and data-driven security — are now live on this page.',
      status: 'Published',
    },
    {
      id: 'update-2',
      category: 'Engagement',
      date: 'Upcoming',
      title: 'Skiza Wakenya Ward Technical Clinics',
      summary:
        'Space reserved for confirmed schedules and venues of structured, data-backed public participation clinics across all 35 wards.',
      status: 'Upcoming',
    },
    {
      id: 'update-3',
      category: 'Press',
      date: 'Upcoming',
      title: 'Official Campaign Statements',
      summary:
        'Space reserved for verified press releases, media appearances, and DCP / SKIZA WAKENYA campaign updates.',
      status: 'Upcoming',
    },
  ],
};

const OFFICIAL_EMAIL = 'senmburunjoroge@gmail.com';

export const contactInfo = {
  eyebrow: 'Get in Touch',
  heading: 'Connect & Share With the Campaign',
  intro:
    'Follow and share the official campaign handle and hashtag listed in the Murang’a Transformation Manifesto. Official phone and office details will be added once confirmed.',
  email: OFFICIAL_EMAIL,
  channels: [
    {
      id: 'handle',
      label: 'Official Social Handle',
      value: 'senmburunjoroge',
      href: null,
      icon: 'Globe',
      isVerified: true,
    },
    {
      id: 'phone',
      label: 'Official Phone',
      value: 'Official phone number to be announced',
      href: null,
      icon: 'Phone',
      isVerified: false,
    },
    {
      id: 'email',
      label: 'Official Email',
      value: OFFICIAL_EMAIL,
      href: `mailto:${OFFICIAL_EMAIL}`,
      icon: 'Mail',
      isVerified: true,
    },
    {
      id: 'office',
      label: 'Campaign Office',
      value: "Murang'a County — official address to be announced",
      href: null,
      icon: 'MapPin',
      isVerified: false,
    },
  ],
  socials: [
    {
      id: 'facebook',
      label: 'Facebook',
      handle: 'Official Facebook Page',
      href: 'https://www.facebook.com/share/1JeUtuLa2o/',
    },
    {
      id: 'x',
      label: 'X (Twitter)',
      handle: '@SenatorMburu',
      href: 'https://x.com/SenatorMburu',
    },
    {
      id: 'tiktok',
      label: 'TikTok',
      handle: 'Official TikTok',
      href: 'https://vt.tiktok.com/ZStFUM12R/',
    },
  ],
};

export const faqItems = [
  {
    id: 'who-is-mburu-njoroge',
    question: 'Who is Robert Mburu Njoroge?',
    answer:
      "Robert Mburu Njoroge is a global development and public health professional and the Murang'a Senatorial Candidate 2027, contesting under the DCP — SKIZA WAKENYA banner. He holds a Master degree in Public Health and brings over 20 years of experience designing, managing, and advising on large-scale development programs.",
  },
  {
    id: 'leadership-background',
    question: "What is Mburu Njoroge's leadership background?",
    answer:
      'He has over 20 years of experience in global development and public health, working for international organizations at national and regional levels. His technical work spans public health systems, food security, rural livelihoods, water, sanitation, hygiene (WASH), and emergency response — grounded in indicators, community participation, and strict financial audits.',
  },
  {
    id: 'vision-for-muranga',
    question: "What is Mburu Njoroge's vision for Murang'a County?",
    answer:
      "Guided by the rallying call \"Murang'a Mbere!\" and the core philosophy of Evidence-Based Legislation, Fiscal Discipline, and Measurable Oversight, his vision addresses fragmented agricultural value chains, deteriorating rural road networks, and opaque fiscal management through a technocratic, metrics-driven Senate framework focused on protecting farmer earnings, optimizing county resources, expanding youth enterprise, and enforcing accountability across all constituencies.",
  },
  {
    id: 'manifesto-priorities',
    question: 'What are the key priorities in the Murang’a Transformation Manifesto?',
    answer:
      "The manifesto covers six pillars: (I) Agricultural Value-Chain Optimization, Food Security & Farmer Earnings, including Guaranteed Minimum Returns (GMR) and forensic cooperative audits; (II) County Resource Allocation & Radical Fiscal Transparency, enforcing at least 30% capital development and quarterly open-budget reporting across all 35 wards; (III) Universal Healthcare Access, Nutrition, Water Infrastructure & System Efficiency, including ambulance access within 45 minutes across all 35 wards; (IV) All-Weather Feeder Roads & Rural Connectivity with a GIS-mapped road registry; (V) Youth Livelihoods, Education & Enterprise Incubation with desks in all 8 sub-counties and mandatory 30% AGPO tenders; and (VI) Data-Driven Security & Community Safety.",
  },
  {
    id: 'official-website',
    question: "Where can people find Mburu Njoroge's official website and manifesto?",
    answer:
      'His official website is https://www.mburunjoroge.live/, where the full Murang’a Transformation Manifesto PDF is available to view and download. Official verified channels include email (senmburunjoroge@gmail.com), Facebook, X (@SenatorMburu), TikTok, and WhatsApp (@senatormburunjoroge).',
  },
];
