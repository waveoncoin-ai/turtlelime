export type ServiceCategoryId = "web-development" | "brand-identity";

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  category: ServiceCategoryId;
  categoryLabel: string;
  shortDesc: string;
  deliverables: string[];
  iconName:
    | "code"
    | "layout"
    | "palette"
    | "shopping-cart"
    | "settings"
    | "rocket"
    | "tag"
    | "layers"
    | "sprout"
    | "box"
    | "pen-tool"
    | "megaphone";
}

export interface ProjectItem {
  slug: string;
  number: string;
  title: string;
  category: string;
  filterGroup: "Branding" | "Web Development" | "Packaging";
  scopeTags: string[];
  image: string;
  tagline?: string;
  summary: string;
  highlights: string[];
  accentColor: string;
}

export interface ProcessStep {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  outputs: string[];
}

export const BRAND = {
  name: "Turtlelime",
  displayName: "Turtlelime",
  headlineTop: "First an",
  headlineAccent: "idea.",
  heroIntro:
    "We are a creative studio specialized in the field of interactive and design. We collaborate with artists and interaction designers.",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
} as const;

export const HERO_PILLARS = [
  {
    number: "01",
    title: "Web Development",
    subtitle: "Custom sites, UI/UX & platforms",
    href: "#expertise",
    tab: "web-development" as ServiceCategoryId,
  },
  {
    number: "02",
    title: "Our Works",
    subtitle: "Ideas turned into real brands",
    href: "#works",
  },
  {
    number: "03",
    title: "Brand Identity",
    subtitle: "Naming, identity & packaging",
    href: "#expertise",
    tab: "brand-identity" as ServiceCategoryId,
  },
];

export const SERVICE_CATEGORIES: Record<
  ServiceCategoryId,
  {
    id: ServiceCategoryId;
    tabLabel: string;
    titleTop: string;
    titleAccent: string;
    description: string;
    mascotImage: string;
    mascotAlt: string;
  }
> = {
  "web-development": {
    id: "web-development",
    tabLabel: "Web Development",
    titleTop: "Web",
    titleAccent: "Development.",
    description:
      "Modern, fast and scalable websites that grow your business online.",
    mascotImage: "/media/mascot/turtle-dev-studio.webp",
    mascotAlt: "Turtlelime mascot coding on a laptop with code window",
  },
  "brand-identity": {
    id: "brand-identity",
    tabLabel: "Brand Identity",
    titleTop: "Brand",
    titleAccent: "Identity.",
    description:
      "Complete branding solutions to build, grow and take your brand ahead.",
    mascotImage: "/media/mascot/turtle-brand-studio.webp",
    mascotAlt: "Turtlelime mascot brainstorming at a studio laptop",
  },
};

export const SERVICES: ServiceItem[] = [
  // Web Development (01 - 06)
  {
    id: "custom-web-development",
    number: "01",
    title: "Custom Web Development",
    category: "web-development",
    categoryLabel: "Web Development",
    shortDesc:
      "Bespoke, responsive web applications and product websites engineered for speed, clarity, and interaction.",
    deliverables: [
      "Modern React & Next.js architecture",
      "Responsive desktop-to-mobile layouts",
      "Interactive UI components & motion",
    ],
    iconName: "code",
  },
  {
    id: "cms-development",
    number: "02",
    title: "CMS Development",
    category: "web-development",
    categoryLabel: "Web Development",
    shortDesc:
      "Flexible content management systems structured so your team can publish and update pages effortlessly.",
    deliverables: [
      "Custom content schemas & templates",
      "Editorial workflows & media libraries",
      "WordPress & headless CMS setups",
    ],
    iconName: "layout",
  },
  {
    id: "ui-ux-design",
    number: "03",
    title: "UI/UX Design",
    category: "web-development",
    categoryLabel: "Web Development",
    shortDesc:
      "Human-centered interfaces, wireframes, and interactive prototypes crafted for SaaS platforms and brand sites.",
    deliverables: [
      "User flows & information architecture",
      "Design systems & component kits",
      "Interactive prototypes & handoff",
    ],
    iconName: "palette",
  },
  {
    id: "ecommerce-development",
    number: "04",
    title: "E-commerce Development",
    category: "web-development",
    categoryLabel: "Web Development",
    shortDesc:
      "Conversion-focused digital storefronts tailored for product discovery, smooth checkout, and catalog management.",
    deliverables: [
      "Product catalog & collection architecture",
      "Storefront UI & cart experience",
      "Payment & shipping integrations",
    ],
    iconName: "shopping-cart",
  },
  {
    id: "website-maintenance",
    number: "05",
    title: "Website Maintenance",
    category: "web-development",
    categoryLabel: "Web Development",
    shortDesc:
      "Ongoing technical care, dependency updates, uptime checks, and iterative visual refinements.",
    deliverables: [
      "Scheduled updates & health monitoring",
      "Bug fixes & browser compatibility QA",
      "Content & landing page updates",
    ],
    iconName: "settings",
  },
  {
    id: "website-optimization",
    number: "06",
    title: "Website Optimization",
    category: "web-development",
    categoryLabel: "Web Development",
    shortDesc:
      "Core Web Vitals tuning, asset compression, semantic SEO foundations, and accessibility enhancements.",
    deliverables: [
      "Performance & bundle optimization",
      "Image & media delivery tuning",
      "Technical SEO & accessibility audits",
    ],
    iconName: "rocket",
  },

  // Brand Identity (01 - 06)
  {
    id: "brand-naming",
    number: "01",
    title: "Brand Naming",
    category: "brand-identity",
    categoryLabel: "Brand Identity",
    shortDesc:
      "Memorable, ownable brand names and verbal taglines grounded in positioning and cultural resonance.",
    deliverables: [
      "Naming exploration & territory mapping",
      "Tagline & brand voice direction",
      "Linguistic & category distinctiveness checks",
    ],
    iconName: "tag",
  },
  {
    id: "brand-identity",
    number: "02",
    title: "Brand Identity",
    category: "brand-identity",
    categoryLabel: "Brand Identity",
    shortDesc:
      "Cohesive visual systems uniting logo marks, typography, color palettes, and usage guidelines.",
    deliverables: [
      "Primary & secondary logo lockups",
      "Color, typography & pattern system",
      "Comprehensive brand guidelines",
    ],
    iconName: "layers",
  },
  {
    id: "brand-development",
    number: "03",
    title: "Brand Development",
    category: "brand-identity",
    categoryLabel: "Brand Identity",
    shortDesc:
      "Strategic brand architecture that aligns visual storytelling with product growth and market clarity.",
    deliverables: [
      "Brand positioning & story framework",
      "Sub-brand & product line hierarchy",
      "Launch rollout direction",
    ],
    iconName: "sprout",
  },
  {
    id: "brand-packaging",
    number: "04",
    title: "Brand Packaging",
    category: "brand-identity",
    categoryLabel: "Brand Identity",
    shortDesc:
      "Tactile, shelf-ready packaging design for consumer goods, FMCG products, and retail experiences.",
    deliverables: [
      "Label, box & container design",
      "Print-ready dielines & finish specs",
      "Product-line visual consistency",
    ],
    iconName: "box",
  },
  {
    id: "graphic-design",
    number: "05",
    title: "Graphic Design",
    category: "brand-identity",
    categoryLabel: "Brand Identity",
    shortDesc:
      "Expressive visual assets, emblems, and editorial layouts tailored for print and digital surfaces.",
    deliverables: [
      "Custom emblems & iconography",
      "Campaign key visuals & social graphics",
      "Print & spatial graphics",
    ],
    iconName: "pen-tool",
  },
  {
    id: "marketing-collaterals",
    number: "06",
    title: "Marketing Collateral",
    category: "brand-identity",
    categoryLabel: "Brand Identity",
    shortDesc:
      "Cohesive pitch decks, brochures, store signage, and digital campaign kits ready for real-world launch.",
    deliverables: [
      "Brand decks & sales brochures",
      "Retail & store collateral templates",
      "Digital launch & social asset kits",
    ],
    iconName: "megaphone",
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    slug: "syla-india",
    number: "01",
    title: "Syla India",
    category: "Branding",
    filterGroup: "Branding",
    scopeTags: ["Brand Identity", "Packaging", "Website"],
    image: "/media/projects/syla-india.webp",
    tagline: "Be You, Be Syla",
    summary:
      "Brand identity, tactile packaging, and digital presence crafted around an embossed lotus emblem and refined serif wordmark.",
    highlights: [
      "Lotus emblem and gold-embossed primary wordmark",
      "Packaging system pairing warm textured stock with emerald-and-gold patterns",
      "Cohesive website direction extending the brand identity online",
    ],
    accentColor: "#E8C56B",
  },
  {
    slug: "vatsumi",
    number: "02",
    title: "Vatsumi",
    category: "Branding & Web",
    filterGroup: "Web Development",
    scopeTags: ["Brand Identity", "Website", "Platform UI"],
    image: "/media/projects/vatsumi.webp",
    tagline: "सेवा परमो धर्मः",
    summary:
      "Unified brand identity, website experience, and platform UI anchored in deep forest green and classic gold typography.",
    highlights: [
      "Botanical crest mark paired with bilingual serif and Devanagari typography",
      "Website experience built to communicate heritage and clarity",
      "Platform UI system designed for consistent user workflows",
    ],
    accentColor: "#D9A94E",
  },
  {
    slug: "mishti",
    number: "03",
    title: "Mishti",
    category: "Branding & Packaging",
    filterGroup: "Packaging",
    scopeTags: ["Brand Identity", "Packaging", "FMCG"],
    image: "/media/projects/mishti.webp",
    summary:
      "FMCG brand identity and retail box packaging blending warm artisanal motifs with clear bilingual shelf typography.",
    highlights: [
      "Distinctive wordmark in English and Devanagari with lotus crest",
      "Ornamental border detailing tailored for FMCG retail packaging",
      "Warm, appetizing visual hierarchy for shelf standout",
    ],
    accentColor: "#F2A93B",
  },
  {
    slug: "aashirwad-by-bindukshi",
    number: "04",
    title: "Aashirwad by Bindukshi",
    category: "Branding",
    filterGroup: "Branding",
    scopeTags: ["Brand Identity", "Store Design", "Packaging"],
    image: "/media/projects/aashirwad.webp",
    summary:
      "Complete brand identity, store design language, and packaging crafted with timeless embossed warmth and heritage balance.",
    highlights: [
      "Signature emblem and serif lockup with sub-brand attribution",
      "Storefront and environmental branding direction",
      "Coordinated packaging material and print finish system",
    ],
    accentColor: "#D8B37C",
  },
  {
    slug: "second-eye",
    number: "05",
    title: "Second Eye",
    category: "Web Development",
    filterGroup: "Web Development",
    scopeTags: ["Product Website", "UI/UX", "SaaS Platform"],
    image: "/media/projects/second-eye.webp",
    tagline: "AI-Powered CCTV Monitoring Platform",
    summary:
      "Dark-mode product website and SaaS platform UI/UX built for an AI-powered CCTV monitoring solution.",
    highlights: [
      "High-contrast dark interface with luminous neon-green eye emblem",
      "Product website structured around clear monitoring capabilities",
      "SaaS platform UI/UX focused on real-time visibility and clarity",
    ],
    accentColor: "#39FF7A",
  },
  {
    slug: "jal-suvidha",
    number: "06",
    title: "Jal Suvidha",
    category: "Branding & Packaging",
    filterGroup: "Packaging",
    scopeTags: ["Brand Identity", "Packaging", "Product Design"],
    image: "/media/projects/jal-suvidha.webp",
    tagline: "Purity in Every Drop",
    summary:
      "Fresh brand identity, bottle packaging, and product design built around a clean dual-tone water droplet mark.",
    highlights: [
      "Droplet emblem and crisp typographic hierarchy for instant recognition",
      "Bottle label and packaging architecture across product sizes",
      "Clean, refreshing visual language centered on purity",
    ],
    accentColor: "#2EC5FF",
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    number: "01",
    title: "Idea & Discovery",
    subtitle: "Strategy & Alignment",
    description:
      "Every engagement begins with the core idea — aligning on your audience, positioning, and creative direction before a single pixel or line of code is produced.",
    outputs: ["Creative brief & scope", "Brand & UX positioning", "Project roadmap"],
  },
  {
    number: "02",
    title: "Identity & Design",
    subtitle: "Visual Craft & UI/UX",
    description:
      "We collaborate across artists and interaction designers to shape distinctive brand identities, packaging systems, and high-craft interactive interfaces.",
    outputs: ["Brand marks & visual language", "UI/UX wireframes & prototypes", "Packaging & collateral art"],
  },
  {
    number: "03",
    title: "Web Engineering",
    subtitle: "Build & Integration",
    description:
      "Designs come alive with clean, responsive frontend architecture, CMS flexibility, e-commerce flows, and smooth motion tuned for real-world devices.",
    outputs: ["Custom web & CMS build", "Responsive mobile adaptation", "Interactive micro-animations"],
  },
  {
    number: "04",
    title: "Launch & Care",
    subtitle: "Optimization & Growth",
    description:
      "We verify speed, accessibility, and SEO readiness before launch, then support your team with ongoing maintenance and website optimization.",
    outputs: ["Performance & SEO QA", "Launch asset kit", "Continuous maintenance"],
  },
];
