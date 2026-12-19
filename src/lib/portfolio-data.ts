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
  {
    id: "08",
    title: "SkySight-XAI",
    category: "Explainable Computer Vision · Python / PyTorch",
    year: "2026",
    description: "Compares a convolutional neural network and a Vision Transformer on aerial scenes, using Grad-CAM and attention rollout to show what each model draws on when classifying an image.",
  },
  {
    id: "09",
    title: "CityMind",
    category: "Multi-Agent Simulation · Python / Pygame",
    year: "2026",
    description: "Configurable city simulation with multi-agent planning, pathfinding, and optimization. Its core algorithms are implemented from scratch, with a visual Pygame demo.",
    repo: "https://github.com/muxby/CITY-MIND",
  },
  {
    id: "10",
    title: "Nuskha Saathi",
    category: "Hackathon Prototype · Python / Computer Vision",
    year: "2026",
    description: "CYE 2026 hackathon prototype that reads handwritten prescriptions, flags uncertain text, and presents extracted instructions in Urdu. It does not diagnose or prescribe.",
    repo: "https://github.com/muxby/nuskha-saathi",
  },
  {
    id: "11",
    title: "Ball Possession Tracking",
    category: "Sports Analytics · Python / Machine Learning",
    year: "2026",
    description: "Team project that estimates which side has possession from automatic football tracking data. It combines a frame-level classifier with sequence decoding to estimate continuous possessions.",
    repo: "https://github.com/muxby/Ball-Possession-Tracking",
  },
  {
    id: "12",
    title: "Pakistan CPI Network Analysis",
    category: "Economic Data Analysis · Python / Network Science",
    year: "2026",
    description: "Uses city-level consumer price data to study how price trends move together across Pakistan, comparing centrality measures to identify hubs across product categories.",
    repo: "https://github.com/muxby/Pakistan-Temporal-Network-Analysis-CPI-",
  },
  {
    id: "13",
    title: "FedVault",
    category: "Federated Learning · Python / NumPy / FastAPI",
    year: "2026",
    description: "Local federated-learning simulator that keeps raw samples out of aggregation and visualizes model accuracy, differences across clients, and privacy trade-offs.",
  },
  {
    id: "14",
    title: "QuorumKV",
    category: "Distributed Systems · Go / Raft",
    year: "2026",
    description: "Distributed key-value database built around Raft consensus, with log replication, snapshots, and a dashboard for observing how the cluster responds to failures.",
  },
  {
    id: "15",
    title: "HELIOS Orbital",
    category: "Interactive 3D Visualization · TypeScript / WebGL",
    year: "2026",
    description: "Browser-based satellite tracker with a 3D globe, orbital paths, and predicted observer passes using public satellite catalogs.",
    repo: "https://github.com/muxby/helios-orbital",
  },
  {
    id: "16",
    title: "AEGIS",
    category: "Defensive Security Research · Python",
    year: "2026",
    description: "Defensive research platform that correlates security telemetry and summarizes evidence for analyst triage. Consequential response actions require human approval.",
  },
  {
    id: "17",
    title: "Optima Enterprise MIS",
    category: "Enterprise Desktop App · JavaFX / Supabase",
    year: "2026",
    description: "Enterprise administration and management information system with role-based screens for employee records, IT assets, and approval workflows.",
    repo: "https://github.com/muxby/Optima-Enterprise-MIS",
  },
  {
    id: "18",
    title: "Chrono Rift",
    category: "Systems Game · C++ / SFML",
    year: "2026",
    description: "Team-built tactical game that demonstrates operating system concepts through process scheduling, synchronization, and inter-process communication.",
    repo: "https://github.com/muxby/Chrono-rift",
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
