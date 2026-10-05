export const profile = {
  name: "Mubeen Khalid",
  role: "Software Developer AI / ML",
  email: "mubeen.khalid173@gmail.com",
  location: "Islamabad, Pakistan",
  github: "https://github.com/muxby",
  linkedin: "https://pk.linkedin.com/in/muxby",
  cv: "https://drive.google.com/file/d/10QZa5guc0VZbTmhI6nMbB8AZb_4mDoZ6/view?usp=sharing",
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
    title: "Helios Orbital",
    category: "Web App · TypeScript",
    year: "2026",
    description: "Live orbital simulation web app — visualising planetary motion and celestial mechanics in the browser.",
    repo: "https://github.com/muxby/helios-orbital",
    live: "https://helios-orbital.vercel.app",
  },
  {
    id: "02",
    title: "Ether Research",
    category: "Research Platform · TypeScript",
    year: "2026",
    description: "A modern research platform for exploring, organising and synthesising information across multiple domains.",
    live: "https://ether-research-app.vercel.app/",
  },
  {
    id: "03",
    title: "CITY MIND",
    category: "Artificial Intelligence · Python",
    year: "2026",
    description: "AI-driven smart city intelligence platform that turns urban data into real-time insights and predictions.",
    repo: "https://github.com/muxby/CITY-MIND",
  },
  {
    id: "04",
    title: "Hospital MIS",
    category: "Management Dashboard · PHP",
    year: "2026",
    description: "Full-featured hospital management information system covering patients, staff, records and billing in one dashboard.",
    repo: "https://github.com/muxby/Hospital-MIS",
  },
  {
    id: "05",
    title: "Lumen Piano",
    category: "Creative Web App · TypeScript",
    year: "2026",
    description: "Interactive browser-based piano with dynamic lighting effects — play melodies straight from your keyboard.",
    repo: "https://github.com/muxby/Lumen_piano",
  },
  {
    id: "06",
    title: "Retail Asset Tracker",
    category: "Stock Availability · TypeScript",
    year: "2026",
    description: "Tracks retail stock and asset availability in real time to prevent shortages and optimise inventory.",
    repo: "https://github.com/muxby/Retail-Asset-Tracker",
  },
  {
    id: "07",
    title: "Chrono Rift",
    category: "Classic Game · C++",
    year: "2026",
    description: "A classic nostalgic arcade game built entirely from scratch in C++ with custom rendering and game logic.",
    repo: "https://github.com/muxby/Chrono-rift",
  },
];

export const experience = [
  {
    period: "2025 to Present",
    role: "AI / ML Developer",
    company: "Freelance",
    detail: "Building machine learning models and full stack products for clients.",
  },
  {
    period: "2024 to 2025",
    role: "Software Developer Intern",
    company: "Company Name",
    detail: "Worked on data pipelines, dashboards, and internal tools.",
  },
];

export const education = [
  {
    period: "2022 to 2026",
    degree: "BS Computer Science",
    school: "University Name, Islamabad",
    detail: "Focus on artificial intelligence, machine learning, and software engineering.",
  },
  {
    period: "2020 to 2022",
    degree: "Intermediate (FSc / ICS)",
    school: "College Name, Islamabad",
    detail: "Pre engineering / computer science.",
  },
];
