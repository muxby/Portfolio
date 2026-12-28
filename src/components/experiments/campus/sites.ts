// A designed street plan, not geographic coordinates. Co-located institutes
// can have separate buildings in the atlas.
export const universities = {
  FAST: "National University of Computer and Emerging Sciences",
  NUST: "National University of Sciences and Technology",
  GIKI: "Ghulam Ishaq Khan Institute of Engineering Sciences and Technology",
  Air: "Air University",
  Bahria: "Bahria University",
  LUMS: "Lahore University of Management Sciences",
  PU: "University of the Punjab",
  GCU: "Government College University",
  AKU: "Aga Khan University",
  ICP: "Islamia College Peshawar",
};

export type Campus = {
  id: string;
  school: keyof typeof universities;
  city: string;
  title: string;
  name: string;
  x: number;
  z: number;
  yaw: number;
};

function stop(id: string, school: Campus["school"], city: string, name: string, x: number, z: number, yaw: number): Campus {
  return { id, school, city, name, x, z, yaw, title: school + " " + city };
}

export const campuses = [
  stop("fast-isb", "FAST", "Islamabad", "H-11/4 · Main campus", 0, 0, -17),
  stop("nust", "NUST", "Islamabad", "H-12 · University Main Office", -32, -23, 31),
  stop("giki", "GIKI", "Topi", "Swabi · Clock tower", -35, 13, -23),
  stop("air", "Air", "Islamabad", "E-9 · Library & auditorium", 33, -21, -32),
  stop("bahria", "Bahria", "Islamabad", "E-8 · Main campus", 35, 14, 32),
  stop("lums", "LUMS", "Lahore", "DHA · Main campus", 1, 36, 24),
  stop("punjab", "PU", "Lahore", "Quaid-e-Azam Campus", -66, -35, -32),
  stop("gcu", "GCU", "Lahore", "Katchery Road · Clock tower", -67, 0, 18),
  stop("aku", "AKU", "Karachi", "Stadium Road", 66, -1, -33),
  stop("islamia", "ICP", "Peshawar", "University Road", -34, 48, 26),
  stop("fast-lhr", "FAST", "Lahore", "Faisal Town", 105, 83, -31),
  stop("fast-khi", "FAST", "Karachi", "Main · National Highway", 32, 48, -37),
  stop("fast-city", "FAST", "Karachi", "City · PECHS", 64, 34, 19),
  stop("fast-fsd", "FAST", "Chiniot–Faisalabad", "Faisalabad–Chiniot Road", 96, 48, 22),
  stop("fast-psh", "FAST", "Peshawar", "Hayatabad", -70, 35, -26),
  stop("fast-mux", "FAST", "Multan", "Multan campus", -100, 18, 35),
  stop("ceme", "NUST", "Rawalpindi", "College of Electrical & Mechanical Engineering", -100, -17, -29),
  stop("mcs", "NUST", "Rawalpindi", "Military College of Signals", -98, -53, 32),
  stop("mce", "NUST", "Risalpur", "Military College of Engineering", -64, -74, -18),
  stop("cae", "NUST", "Risalpur", "College of Aeronautical Engineering", -32, -61, 15),
  stop("pnec", "NUST", "Karachi", "Pakistan Navy Engineering College", -66, -109, 28),
  stop("nbc", "NUST", "Quetta", "NUST Balochistan Campus", 33, -56, -29),
  stop("air-h11", "Air", "Islamabad", "H-11 campus", 64, -34, 33),
  stop("kamra", "Air", "Kamra", "Aerospace & Aviation Campus", 96, 13, -25),
  stop("air-mux", "Air", "Multan", "Multan campus", 70, 72, -14),
  stop("kharian", "Air", "Kharian", "Kharian campus", 36, 85, 27),
  stop("air-khi", "Air", "Karachi", "Karachi campus", 2, 74, -28),
  stop("bahu", "Air", "Shorkot", "Bahu · Shorkot Cantt", -32, 85, 37),
  stop("bahria-h11", "Bahria", "Islamabad", "H-11 campus", -65, 73, 14),
  stop("bahria-hs", "Bahria", "Islamabad", "Health Sciences · Naval Anchorage", -101, 57, -30),
  stop("bahria-khi", "Bahria", "Karachi", "Karachi campus", -132, 37, 18),
  stop("ipp", "Bahria", "Karachi", "Institute of Professional Psychology", -132, 1, -37),
  stop("bahria-khs", "Bahria", "Karachi", "Health Sciences", -131, -35, 34),
  stop("bahria-lhr", "Bahria", "Lahore", "Lahore campus", -128, -72, -32),
  stop("nipcons", "NUST", "Rawalpindi", "NUST Institute of Peace & Conflict Studies", -99, -90, 27),
  stop("nit", "NUST", "Risalpur", "NUST Institute of Transportation", -33, -97, -25),
];
export const origin = campuses[0]!;
export const coast = (z: number) => 121 + z * 0.81 + 5 * Math.sin(z * 0.069) + 3 * Math.sin(z * 0.13);
export function filterSites(query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return campuses.filter(site => {
    const text = [site.id, site.title, site.name, universities[site.school]].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
}

export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
