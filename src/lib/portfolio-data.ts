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
  repo: string;
  live?: string;
};

export const projects: Project[] = [
  {
    id: "01",
    title: "CITY MIND",
    category: "Artificial Intelligence",
    year: "2026",
    description: "AI driven smart city intelligence that turns urban data into insights and predictions.",
    repo: "https://github.com/muxby/CITY-MIND",
  },
  {
    id: "02",
    title: "Hospital MIS",
    category: "Management Dashboard",
    year: "2025",
    description: "Hospital management information system for patients, staff, and records in one dashboard.",
    repo: "https://github.com/muxby/Hospital-MIS",
  },
  {
    id: "03",
    title: "Retail Asset Tracker",
    category: "Stock Availability",
    year: "2025",
    description: "Tracks retail stock and asset availability in real time to prevent shortages.",
    repo: "https://github.com/muxby/Retail-Asset-Tracker",
  },
  {
    id: "04",
    title: "Chrono Rift",
    category: "Classic Game C++",
    year: "2024",
    description: "A classic arcade style game built from scratch in C++.",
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
