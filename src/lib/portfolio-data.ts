export const profile = {
  name: "Mubeen Khalid",
  role: "Software Developer AI / ML",
  email: "mubeen.khalid173@gmail.com",
  phone: "+923041544173",
  location: "Islamabad, Pakistan",
  github: "https://github.com/muxby",
  linkedin: "https://pk.linkedin.com/in/muxby",
  cv: "https://drive.google.com/file/d/10QZa5guc0VZbTmhI6nMbB8AZb_4mDoZ6/view?usp=sharing",
  bio: "Computer Science undergraduate at FAST-NUCES building multi-agent AI, LLM-powered, and computer-vision applications with Python, TypeScript, and Next.js. Experienced in full-stack development, API integration, and teaching AI skills to 60+ students.",
};

export type Project = {
  id: string;
  title: string;
  category: string;
  year: string;
  description: string;
  repo?: string;
  live?: string;
};

export const projects: Project[] = [
  {
    id: "01",
    title: "Ether OS",
    category: "Research Workspace · TypeScript / React",
    year: "2026",
    description: "TypeScript/React research workspace for organising projects, sources, claims and generated reports. Integrates Google Gemini content generation with optional Google Search grounding and Supabase authentication.",
    live: "https://ether-research-app.vercel.app/",
  },
  {
    id: "02",
    title: "WA-EcomAgent",
    category: "WhatsApp Commerce · Node.js / React",
    year: "2026",
    description: "WhatsApp commerce platform with a React/Vite dashboard and Express 5 API for product, order, customer, and conversation workflows. Integrates Meta Cloud API, Twilio, Drizzle ORM on PostgreSQL, and configurable Groq/Gemini/OpenAI LLM providers.",
  },
  {
    id: "03",
    title: "KhetGap",
    category: "Precision Agriculture · Python / OpenCV",
    year: "2026",
    description: "Streamlit app that analyses RGB field images to detect sugarcane rows and planting gaps using an interpretable computer-vision pipeline built with OpenCV, NumPy, and SciPy for vegetation masking, row-orientation detection, and gap detection.",
    live: "https://khetgap.streamlit.app/",
  },
  {
    id: "04",
    title: "FaceAttend",
    category: "Facial Recognition · Python / Flask",
    year: "2026",
    description: "Local Flask web app for student enrollment, webcam-based facial recognition, attendance recording and export. Uses OpenCV Haar cascades and LBPH recognition, SQLite persistence, and a Jinja/JavaScript browser UI.",
  },
  {
    id: "05",
    title: "Agentic Business Ops Suite",
    category: "Full-Stack SaaS · TypeScript / Next.js",
    year: "2026",
    description: "Full-stack business-operations application covering CRM, sales/orders, inventory, invoicing, tasks, reporting, and agent-assisted workflows. Built with Next.js 15/React 19, Drizzle + PostgreSQL, and packaged for web, Tauri 2 desktop, and Capacitor 7 mobile.",
  },
  {
    id: "06",
    title: "Quorum Agentic System",
    category: "AI Code Review · Python / FastAPI",
    year: "2026",
    description: "Automated pull-request review service that fetches PR metadata/diffs and runs a registry of specialised rule-based reviewers. Integrates GitHub REST API with configurable Gemini, Groq, Ollama, or mock LLM providers, plus a Next.js dashboard and Docker workflow.",
  },
  {
    id: "07",
    title: "Ustaad AI",
    category: "Service Booking App · Flutter / Dart",
    year: "2026",
    description: "Service-booking app with customer and provider roles, real-time chat, and request tracking via Firebase Auth and Firestore. Includes English/Roman Urdu intent parsing, demo provider matching, Supabase avatar storage, and map-based location selection.",
  },
];

export const experience = [
  {
    period: "Aug 2025 – Dec 2025",
    role: "AI Lab Instructor",
    company: "PKS",
    detail: "Designed and delivered structured AI and digital-skills sessions over 8 weeks to 60–80 students, achieving a 95% pass rate.",
  },
];

export const education = [
  {
    period: "Aug 2024 – May 2028",
    degree: "Bachelor of Computer Science",
    school: "National University of Computer and Emerging Sciences (FAST-NUCES), Islamabad",
    detail: "Focus on artificial intelligence, machine learning, computer vision, and full-stack software engineering.",
  },
];

export const skills = {
  languages: ["Python", "TypeScript", "JavaScript", "Dart", "SQL", "Java"],
  frameworks: ["React", "Next.js", "Express.js", "FastAPI", "Flask", "Flutter"],
  aiml: ["PyTorch", "NumPy", "pandas", "OpenCV", "scikit-learn", "Computer Vision", "LLM Tool Integration", "Multi-Agent Systems"],
  databases: ["Supabase", "Firebase", "PostgreSQL"],
  tools: ["Git", "GitHub", "Docker", "Linux", "REST API", "SQL Server"],
};

export const certifications = [
  {
    title: "Machine Learning Specialization",
    issuer: "DeepLearning.AI",
    detail: "Supervised ML, Advanced Learning Algorithms, Unsupervised ML.",
  },
];
