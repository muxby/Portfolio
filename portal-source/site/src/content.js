// Camera positions are in shot units. A unit spans one pair of keyframes.
export const chapters = [
  {
    id: 'origin',
    title: 'A city in motion',
    line: 'CityMind simulates a city of independent agents. Each plans its own route, and their decisions shape how traffic moves across the map.',
    link: ['Explore CityMind', 'https://github.com/muxby/CITY-MIND'],
    range: [0, 3],
    at: 0.85,
  },
  {
    id: 'memory',
    title: 'A view from above',
    line: 'SkySight-XAI compares two models of aerial scenes. Heatmaps reveal which parts of the same image each model uses to reach its decision.',
    link: ['Explore SkySight-XAI', '/projects#project-08'],
    range: [7, 10],
    at: 7.35,
  },
  {
    id: 'refraction',
    title: 'Who has the ball?',
    line: 'Our team used football tracking data to estimate possession. A second pass connects individual frames into stretches of play.',
    link: ['Explore the model', 'https://github.com/muxby/Ball-Possession-Tracking'],
    range: [13, 17],
    at: 13.35,
  },
  {
    id: 'work',
    title: 'Selected projects',
    line: 'Explore four projects in medical imaging, prescription reading, research and neuroscience. Select a screen to see the project up close.',
    range: [21, 34],
    at: 21.35,
  },
  {
    id: 'threshold',
    title: 'Inside a code review',
    line: 'Quorum reads the changes in a pull request, runs specialist reviewers and brings their findings together in one dashboard.',
    link: ['Browse all projects', '/projects'],
    range: [40, 43],
    at: 40.35,
  },
  {
    id: 'network',
    title: 'Distributed intelligence',
    line: 'QuorumKV explores distributed consensus: replicated state, leader election, and recovery when nodes or network links fail.',
    link: ['Browse systems projects', '/projects'],
    range: [47, 49],
    at: 47.35,
  },
]

export const disciplines = ['Aerial images', 'Classification', 'Grad-CAM', 'Attention maps', 'Model comparison']

const mediaRoot = '/portal/media/work/selected/'

export const projects = [
  {
    id: 'hepatica',
    name: 'Hepatica',
    tag: 'Medical imaging · MRI',
    at: 23,
    color: '#63e6b5',
    desc: 'Hepatica estimates liver fat from multi-echo MRI scans. Researchers can inspect the fit, compare regions and export a report.',
    cover: {
      type: 'video',
      src: mediaRoot + 'hepatica.mp4',
      poster: mediaRoot + 'hepatica.webp',
      alt: 'Hepatica pitch film, closing four seconds',
    },
  },
  {
    id: 'nuskha-saathi',
    name: 'Nuskha Saathi',
    tag: 'Computer vision · Urdu',
    at: 25,
    color: '#81baff',
    desc: 'Nuskha Saathi reads handwritten prescriptions, flags uncertain words for review and presents the extracted instructions in Urdu.',
    cover: {
      type: 'image',
      src: mediaRoot + 'nuskha-saathi.webp',
      alt: 'Nuskha Saathi’s English landing page with the Scan prescription action',
    },
  },
  {
    id: 'aether-os',
    name: 'Aether OS',
    tag: 'Research · TypeScript',
    at: 27,
    color: '#f3cb90',
    desc: 'Aether OS brings sources, claims and reports into one research workspace. Investigators can follow a claim back to its evidence and find gaps in a topic.',
    cover: {
      type: 'video',
      src: mediaRoot + 'aether-os.mp4',
      poster: mediaRoot + 'aether-os.webp',
      alt: 'Five-second loop of the Aether OS landing page',
    },
  },
  {
    id: 'brain-film-editor',
    name: 'The Brain’s Film Editor',
    tag: 'Neuroscience · Python',
    at: 29,
    color: '#ffc34b',
    desc: 'The Brain’s Film Editor compares the moments viewers mark as scene changes with shifts in brain activity. Explore the two timelines side by side.',
    cover: {
      type: 'image',
      src: mediaRoot + 'brain-film-editor.webp',
      alt: 'The Brain’s Film Editor showing viewer and brain activity timelines for Sherlock',
    },
  },
]
