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
    title: "Helios Orbital",
    category: "Web App · TypeScript",
    year: "2026",
    description: "Live orbital simulation web app — visualising planetary motion and celestial mechanics in the browser.",
    repo: "https://github.com/muxby/helios-orbital",
    live: "https://helios-orbital.vercel.app",
  },
  {
    id: "02",
    title: "CITY MIND",
    category: "Artificial Intelligence · Python",
    year: "2026",
    description: "AI-driven smart city intelligence platform that turns urban data into real-time insights and predictions.",
    repo: "https://github.com/muxby/CITY-MIND",
  },
  {
    id: "03",
    title: "Hospital MIS",
    category: "Management Dashboard · PHP",
    year: "2026",
    description: "Full-featured hospital management information system covering patients, staff, records and billing in one dashboard.",
    repo: "https://github.com/muxby/Hospital-MIS",
  },
  {
    id: "04",
    title: "Lumen Piano",
    category: "Creative Web App · TypeScript",
    year: "2026",
    description: "Interactive browser-based piano with dynamic lighting effects — play melodies straight from your keyboard.",
    repo: "https://github.com/muxby/Lumen_piano",
  },
  {
    id: "05",
    title: "Retail Asset Tracker",
    category: "Stock Availability · TypeScript",
    year: "2026",
    description: "Tracks retail stock and asset availability in real time to prevent shortages and optimise inventory.",
    repo: "https://github.com/muxby/Retail-Asset-Tracker",
  },
  {
    id: "06",
    title: "Mobile Trackpad",
    category: "Utility · Python",
    year: "2026",
    description: "Turn your smartphone into a wireless trackpad and controller for your PC over a local network.",
    repo: "https://github.com/muxby/mobile-trackpad",
  },
  {
    id: "07",
    title: "FAST GPA Calculator",
    category: "Academic Tool · Python",
    year: "2026",
    description: "GPA calculator tailored to FAST-NUCES grading scheme — compute semester and cumulative GPA instantly.",
    repo: "https://github.com/muxby/fast_gpa_calculator",
  },
  {
    id: "08",
    title: "Smart City ISB",
    category: "Systems Simulation · C++",
    year: "2026",
    description: "C++ simulation of a smart city infrastructure for Islamabad, modelling traffic, utilities and resource management.",
    repo: "https://github.com/muxby/SMART-CITY-ISB",
  },
  {
    id: "09",
    title: "Chrono Rift",
    category: "Classic Game · C++",
    year: "2026",
    description: "A classic nostalgic arcade game built entirely from scratch in C++ with custom rendering and game logic.",
    repo: "https://github.com/muxby/Chrono-rift",
  },
  {
    id: "10",
    title: "Pakistan CPI Network Analysis",
    category: "Data Analysis · Python",
    year: "2026",
    description: "Temporal network analysis of Pakistan's Consumer Price Index data — uncovering inflation patterns and economic trends.",
    repo: "https://github.com/muxby/Pakistan-Temporal-Network-Analysis-CPI-",
  },
  {
    id: "11",
    title: "MVC ML Project",
    category: "Machine Learning",
    year: "2026",
    description: "Machine learning project structured on the MVC architectural pattern for clean separation of model training and presentation.",
    repo: "https://github.com/muxby/MVC-ML-PROJECT",
  },
  {
    id: "12",
    title: "Lenovo P52 GPU Fan Control",
    category: "Hardware Utility · Python",
    year: "2026",
    description: "Python script to take manual control of the Lenovo ThinkPad P52 GPU fan speed curves and thermal profiles.",
    repo: "https://github.com/muxby/Lenovo-P52-GPU_FAN_CONTROL",
  },
  {
    id: "13",
    title: "Mobile Cursor",
    category: "Web Utility · HTML",
    year: "2026",
    description: "Control your PC mouse cursor remotely from any mobile browser — no app install required.",
    repo: "https://github.com/muxby/Mobile_Cursor",
  },
  {
    id: "14",
    title: "FGR Batch",
    category: "Automation · Python",
    year: "2026",
    description: "Batch processing and automation pipeline for repetitive data tasks, built for speed and reliability.",
    repo: "https://github.com/muxby/FGR-BATCH",
  },
  {
    id: "15",
    title: "DLD Lab Project",
    category: "Digital Logic Design",
    year: "2026",
    description: "Digital logic design lab project implementing combinational and sequential circuits from first principles.",
    repo: "https://github.com/muxby/DLD-LAB-PROJECT",
  },
  {
    id: "16",
    title: "CS50",
    category: "Learning · Python",
    year: "2026",
    description: "Harvard CS50 coursework — problem sets and projects spanning C, Python, SQL, and web development.",
    repo: "https://github.com/muxby/CS50",
  },
  {
    id: "17",
    title: "Buzz Bomber",
    category: "Arcade Game",
    year: "2026",
    description: "Classic arcade-style Buzz Bomber game — dodge, shoot and survive the relentless swarm.",
    repo: "https://github.com/muxby/Buzz-Bomber",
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
