export interface EducationItem {
  degree: string;
  institution: string;
  location: string;
  period: string;
  startDate: string; // YYYY-MM
  endDate: string; // YYYY-MM
  grade?: string;
  coursework?: string[];
}

export interface ExperienceItem {
  role: string;
  organization: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface CertificationItem {
  title: string;
  issuer: string;
  // TODO(sumit): populate certificateUrl when files are added to content-import/certificates/
  certificateUrl?: string;
}

export interface TimelineEntry {
  year: string;
  title: string;
  description: string;
}

export interface ProfileData {
  identity: {
    name: string;
    shortName: string;
    location: string;
    email: string;
    headline: string;
    summary: string;
    identities: string[];
    links: {
      github: string;
      githubHandle: string;
      linkedin: string;
      product: string;
    };
    sameAs: string[];
  };
  education: EducationItem[];
  experience: ExperienceItem[];
  skillGroups: SkillGroup[];
  certifications: CertificationItem[];
  achievements: string[];
  about: {
    currentlyBuilding: { name: string; desc: string; href?: string }[];
    currently: { label: string; value: string }[];
    obsessions: { label: string; note: string }[];
    timeline: TimelineEntry[];
  };
}

export const PROFILE: ProfileData = {
  identity: {
    name: "Sumit Laxman Kolgire",
    shortName: "Sumit Kolgire",
    location: "Pune, Maharashtra, India",
    email: "sumitkolgire123@gmail.com",
    headline:
      "Final-year B.E. student in AI & ML who builds and ships production software. Seeking an AI / Full-Stack Engineering internship.",
    summary:
      "Independently designed and developed NovelMan, a live two-sided SaaS platform (Next.js 15, NestJS, Supabase), active since July 2025. Experienced across the stack, from LLM orchestration, RAG pipelines and multi-agent architecture to scalable REST APIs and RBAC-secured admin panels.",
    identities: [
      "AI/ML engineer.",
      "full-stack builder.",
      "multi-agent systems researcher.",
    ],
    links: {
      github: "https://github.com/Sumitkolgire23",
      githubHandle: "Sumitkolgire23",
      linkedin: "https://linkedin.com/in/sumit-kolgire",
      product: "https://novelman.in",
    },
    sameAs: [
      "https://github.com/Sumitkolgire23",
      "https://linkedin.com/in/sumit-kolgire",
      "https://novelman.in",
    ],
  },
  education: [
    {
      degree: "B.E., Artificial Intelligence & Machine Learning",
      institution: "Zeal College of Engineering and Research, SPPU",
      location: "Pune, Maharashtra, India",
      period: "Aug 2023 – May 2027",
      startDate: "2023-08",
      endDate: "2027-05",
      grade: "Aggregate CGPA 8.05 · Latest SGPA 9.43",
      coursework: [
        "ML",
        "Deep Learning",
        "AI",
        "DSA",
        "DBMS",
        "OS",
        "Computer Networks",
        "OOP",
      ],
    },
    {
      degree: "HSC (Class XII)",
      institution: "Dayanand Science College",
      location: "Latur, Maharashtra, India",
      period: "Oct 2021 – Feb 2023",
      startDate: "2021-10",
      endDate: "2023-02",
    },
    {
      degree: "SSC (Class X)",
      institution: "Shri Deshikendra Vidhyalay",
      location: "Latur, Maharashtra, India",
      period: "Jun 2020 – Mar 2021",
      startDate: "2020-06",
      endDate: "2021-03",
    },
  ],
  experience: [
    {
      role: "AI Intern",
      organization: "My Job Grow (in collaboration with IIT Bombay)",
      location: "Remote",
      period: "Jan 2025 – Mar 2025",
      highlights: [
        "Built and evaluated 3+ ML models for classification and NLP tasks (Python, scikit-learn, TensorFlow).",
        "Performed data preprocessing, feature engineering, and model evaluation (F1, precision, recall).",
        "Completed a 3-month AI Upskilling certification covering the end-to-end ML pipeline.",
      ],
    },
    {
      role: "Java Programming Intern",
      organization: "CODTECH IT Solutions",
      location: "Hyderabad · Remote",
      period: "Dec 2024 – Feb 2025",
      highlights: [
        "Developed 5+ core Java applications using OOP principles, data structures, file I/O, UI handling, and debugging.",
      ],
    },
    {
      role: "Publicity & Promotions Volunteer",
      organization: "Mood Indigo, IIT Bombay",
      location: "Mumbai / Campus",
      period: "Sep 2024 – Present",
      highlights: [
        "Campus outreach and digital promotion for Asia's largest college cultural festival (150,000+ attendees annually).",
      ],
    },
  ],
  skillGroups: [
    {
      category: "Languages",
      items: ["Python", "Java", "TypeScript", "JavaScript (ES6+)"],
    },
    {
      category: "Frontend",
      items: [
        "React.js",
        "Next.js 15",
        "Tailwind CSS",
        "Framer Motion",
        "Shadcn/UI",
        "TipTap",
      ],
    },
    {
      category: "Backend & APIs",
      items: [
        "Node.js",
        "NestJS",
        "FastAPI",
        "REST API design",
        "JWT / OAuth 2.0",
        "WebSockets",
        "RBAC",
      ],
    },
    {
      category: "AI / ML & LLMs",
      items: [
        "Generative AI",
        "LLM orchestration",
        "RAG",
        "LangChain",
        "Multi-agent systems",
        "Prompt engineering",
        "Vector databases",
        "Deep learning",
        "NLP",
        "TensorFlow/Keras",
        "scikit-learn",
        "OpenAI / Gemini API",
        "MLOps",
        "NumPy",
        "Pandas",
      ],
    },
    {
      category: "Databases",
      items: ["PostgreSQL (Supabase)", "MongoDB", "MySQL", "Redis"],
    },
    {
      category: "DevOps & Cloud",
      items: [
        "Docker",
        "Kubernetes",
        "GitHub Actions",
        "GitLab CI/CD",
        "Nginx",
        "Linux VPS",
        "PM2",
        "Vercel",
        "AWS (EC2, S3, Lambda, RDS, DynamoDB, VPC, IAM, API Gateway, CloudWatch)",
      ],
    },
    {
      category: "Tools",
      items: [
        "Git",
        "GitHub",
        "GitLab",
        "VS Code",
        "Postman",
        "Jupyter",
        "Colab",
        "n8n",
        "Claude Code",
        "Gemini CLI",
        "Notion",
      ],
    },
  ],
  certifications: [
    {
      title: "AI Internship",
      issuer: "My Job Grow",
      // TODO(sumit): link certificate file once added to content-import/certificates/
    },
    {
      title: "AI Upskilling Course",
      issuer: "My Job Grow",
      // TODO(sumit): link certificate file once added to content-import/certificates/
    },
    {
      title: "Java Programming Internship",
      issuer: "CODTECH IT Solutions",
      // TODO(sumit): link certificate file once added to content-import/certificates/
    },
    {
      title: "Fundamentals of ML and AI",
      issuer: "AWS",
      // TODO(sumit): link certificate file once added to content-import/certificates/
    },
    {
      title: "Python for Data Science",
      issuer: "NPTEL",
      // TODO(sumit): link certificate file once added to content-import/certificates/
    },
  ],
  achievements: [
    "NovelMan: 2,000+ monthly unique users, 35,000+ requests, 17-module admin panel, 3-layer architecture",
    "Multi-agent virtual company with 4 autonomous agents",
    "1,029 GitHub contributions in the last year across 18+ repositories",
    "AI Engineering internship with IIT Bombay (My Job Grow)",
    "Published technical content on AI engineering, SaaS architecture and software development",
  ],
  about: {
    currentlyBuilding: [
      {
        name: "NOVELMAN",
        desc: "Live two-sided web novel SaaS — WriterShilp AI studio + reader platform",
        href: "/projects/novelman",
      },
      {
        name: "CapableMe",
        desc: "AI-powered adaptive interview preparation platform & IJCRT research",
        href: "/projects/capableme",
      },
      {
        name: "Ryuu AI OS",
        desc: "Local multi-agent research system",
        href: "/projects/ryu",
      },
      {
        name: "This site",
        desc: "Public lab + private research journal",
        href: "/graph",
      },
    ],
    currently: [
      { label: "Reading", value: "Gödel, Escher, Bach — Hofstadter" },
      { label: "Building", value: "CapableMe & Multi-agent state serialization" },
      { label: "Learning", value: "Japanese · JLPT N5" },
      { label: "Watching", value: "Lex Fridman #400 — Consciousness" },
    ],
    obsessions: [
      {
        label: "Multi-agent systems",
        note: "Does emergent intent exist at scale?",
      },
      {
        label: "RAG & knowledge systems",
        note: "Making LLMs know what they don't know.",
      },
      {
        label: "Product architecture",
        note: "Where systems thinking meets user behaviour.",
      },
      {
        label: "Stoic philosophy",
        note: "Obstacle is the way. Every time.",
      },
      {
        label: "Japanese language",
        note: "JLPT N5 prep — patience as practice.",
      },
    ],
    timeline: [
      {
        year: "Jun 2026 – Present",
        title: "CapableMe & IJCRT Publication",
        description:
          "Serving as Research Lead & Backend Engineer for CapableMe, an adaptive AI interview preparation platform, alongside publishing research on adaptive virtual interview frameworks in IJCRT.",
      },
      {
        year: "Jul 2025 – Mar 2026",
        title: "Started NOVELMAN",
        description:
          "Independently designed and shipped a live two-sided web novel SaaS platform (Next.js 15, NestJS, Supabase) with the WriterShilp AI studio, 17-module admin panel, and 2,000+ monthly unique users.",
      },
      {
        year: "Dec 2024 – Mar 2025",
        title: "AI & Java Engineering Internships",
        description:
          "Completed the Java Programming Internship at CODTECH IT Solutions (Dec 2024–Feb 2025) and the AI Internship with My Job Grow in collaboration with IIT Bombay (Jan–Mar 2025), plus Mood Indigo outreach (Sep 2024–Present).",
      },
      {
        year: "2024",
        title: "Built Ryuu AI OS",
        description:
          "Local-first multi-agent AI system. Research tool, second brain, and my daily coding co-pilot.",
      },
      {
        year: "Aug 2023",
        title: "Started Engineering (B.E. AI & ML)",
        description:
          "Joined Zeal College of Engineering and Research (SPPU, Pune) for B.E. in Artificial Intelligence & Machine Learning (2023–2027; aggregate CGPA 8.05, latest SGPA 9.43).",
      },
      {
        year: "2023",
        title: "Fell into AI/ML",
        description:
          "Read the Transformer paper. Couldn't stop. Started building with models before I fully understood them.",
      },
      {
        year: "2022",
        title: "Set up the first home lab",
        description:
          "Realised I learn by building, not by studying. Set up the first home lab.",
      },
    ],
  },
};

/**
 * Derives the current B.E. year label ("1st" | "2nd" | "3rd" | "Final" | "Graduate")
 * from the primary degree's startDate ("2023-08") and endDate ("2027-05").
 */
export function getStudyYearLabel(now: Date = new Date()): string {
  const primary = PROFILE.education[0];
  if (!primary) return "Final";

  const [startY, startM] = primary.startDate.split("-").map(Number);
  const [endY, endM] = primary.endDate.split("-").map(Number);

  const curMonths = now.getFullYear() * 12 + (now.getMonth() + 1);
  const startMonths = startY * 12 + (startM || 8);
  const endMonths = endY * 12 + (endM || 5);

  if (curMonths > endMonths) return "Graduate";

  // Indian academic year starts around July/August; compute 1-based academic year
  const academicYear = Math.max(1, Math.floor((curMonths - startMonths) / 12) + 1);
  if (academicYear >= 4) return "Final";
  if (academicYear === 3) return "3rd";
  if (academicYear === 2) return "2nd";
  return "1st";
}
