// Camera positions are in shot units. A unit spans one pair of keyframes.
export const chapters = [
  {
    id: 'origin',
    title: 'One curious mind',
    line: 'I’m Mubeen, a software developer based in Islamabad, Pakistan. I build AI agents, computer vision tools and full-stack applications.',
    range: [0, 3],
    at: 0.85,
  },
  {
    id: 'memory',
    title: 'Beyond the usual interface',
    range: [7, 10],
    at: 7.35,
  },
  {
    id: 'refraction',
    title: 'A new frame of intelligence',
    line: 'Research, engineering and design — connected in one frame.',
    range: [13, 17],
    at: 13.35,
  },
  {
    id: 'work',
    title: 'Selected projects',
    line: 'AI research, agents, computer vision and simulation. Reference visuals from the original design:',
    range: [21, 34],
    at: 21.35,
  },
  {
    id: 'threshold',
    title: 'Built to solve',
    line: 'From an idea to a working prototype: software engineering, AI and ways to make complex systems understandable.',
    range: [40, 43],
    at: 40.35,
    stats: [
      ['18', 'Projects in my portfolio'],
      ['60+', 'Students taught AI and digital skills'],
    ],
  },
  {
    id: 'network',
    title: 'What’s next',
    line: 'Exploring how intelligent systems can work together — and what we can build next.',
    range: [47, 49],
    at: 47.35,
    stats: [
      ['FAST-NUCES', 'Computer Science undergraduate'],
      ['Islamabad', 'Pakistan'],
    ],
  },
]

export const disciplines = ['AI agents', 'Computer vision', 'Python', 'Full-stack development', 'ML research']

function image(folder, name, alt) {
  return { type: 'image', src: `/portal/media/work/${folder}/${name}.webp`, alt }
}

function clip(folder, name, alt) {
  const path = `/portal/media/work/${folder}/${name}`
  return { type: 'video', src: path + '.webm', poster: path + '-poster.webp', alt }
}

function film(file, label) {
  const path = `/portal/media/jumper/${file}`
  return {
    type: 'video',
    src: path + '.mp4',
    thumb: path + '-loop.mp4',
    poster: path + '-loop-poster.webp',
    label, alt: label, sound: true,
  }
}

export const projects = [
  {
    id: 'ether-os',
    name: 'Ether OS',
    tag: 'Research · TypeScript · React',
    at: 23,
    color: '#3b7bff',
    desc: 'A research workspace for organizing projects, sources, claims and generated reports with optional Gemini and Supabase integration. The media shown are reference visuals from Yogi Suria’s original design, not screenshots of Ether OS.',
    media: [
      image('1-p2p', 'cover', 'The P2P.org validator dashboard on a tablet'),
      clip('1-p2p', '3', 'Animation of the supported staking networks'),
      image('1-p2p', '2', 'P2P.org staking platform and product interface'),
      image('1-p2p', '4', 'Blue and black campaign graphics for staking and infrastructure'),
    ],
  },
  {
    id: 'wa-ecomagent',
    name: 'WA-EcomAgent',
    tag: 'AI agents · Node.js · React',
    at: 25,
    color: '#3fe0c0',
    desc: 'WhatsApp commerce platform with a React dashboard and Express API for products, orders and conversations, with configurable LLM providers. The media shown are original-design references, not screenshots of WA-EcomAgent.',
    media: [
      image('3-kelp', 'cover', 'Kelp restaking website on a desktop display'),
      clip('3-kelp', '4', 'Kelp home page and ETH rewards animation'),
      image('3-kelp', '2', 'Kelp brand on a large conference screen'),
      image('3-kelp', '3', 'Mint-green and pink Kelp campaign graphics'),
    ],
  },
  {
    id: 'skysight-xai',
    name: 'SkySight-XAI',
    tag: 'Computer vision · PyTorch',
    at: 27,
    color: '#ff2a48',
    desc: 'Compares convolutional networks and Vision Transformers on aerial images using Grad-CAM and attention rollout. The media shown are original-design references, not screenshots of SkySight-XAI.',
    media: [
      clip('2-redstone', 'cover', 'RedStone logo animation'),
      clip('2-redstone', '3', 'Motion graphics introducing the data layer'),
      clip('2-redstone', '4', 'RedStone launch film'),
      image('2-redstone', '2', 'RedStone Stack social media campaign'),
    ],
  },
  {
    id: 'citymind',
    name: 'CityMind',
    tag: 'Multi-agent systems · Python',
    at: 29,
    color: '#b35cff',
    desc: 'Configurable city simulation with multi-agent planning, pathfinding and optimization, implemented from scratch with a visual Pygame demo. The media shown are original-design references, not CityMind footage.',
    media: [film('advanced-v2', 'Jumper Advanced v2'), film('base', 'Base Season')],
  },
].map((project) => {
  const cover = project.media[0]
  return { ...project, cover: cover.thumb ? { ...cover, src: cover.thumb } : cover }
})
