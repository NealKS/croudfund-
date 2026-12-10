export type Category =
  "Design" | "Technology" | "Art" | "Food" | "Community" | "Music";
export type Reward = {
  id: string;
  title: string;
  amount: number;
  description: string;
  delivery: string;
};
export type Project = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: Category;
  creator: string;
  location: string;
  image: string;
  imageAlt: string;
  tone: "teal" | "pink" | "periwinkle" | "yellow" | "orange";
  raised: number;
  goal: number;
  backers: number;
  daysLeft: number;
  story: string;
  rewards: Reward[];
  updates: { date: string; title: string; body: string }[];
};
const photo = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1100&q=85`;
const rewards: Reward[] = [
  {
    id: "high-five",
    title: "The high five",
    amount: 15,
    description:
      "A big thank you, your name on our supporter wall, and all the behind-the-scenes updates.",
    delivery: "January 2027",
  },
  {
    id: "early-bird",
    title: "The early bird",
    amount: 65,
    description:
      "Be first in line. Get the first edition, a sticker pack, and a personal note from the creator.",
    delivery: "March 2027",
  },
  {
    id: "all-in",
    title: "The all-in crew",
    amount: 120,
    description:
      "Two first editions, the full sticker collection, and an invite to our virtual launch party.",
    delivery: "March 2027",
  },
];
export const projects: Project[] = [
  {
    id: "p1",
    slug: "reloop",
    title: "RELOOP. A second spin.",
    description:
      "A portable record player with a past. Made from recycled plastic, built for your next favorite record.",
    category: "Design",
    creator: "Maya & the Reloop crew",
    location: "Portland, OR",
    image: photo("photo-1461360228754-6e81c478b882"),
    imageAlt:
      "Vintage vinyl records and turntable for the Reloop music project",
    tone: "teal",
    raised: 24860,
    goal: 30000,
    backers: 382,
    daysLeft: 18,
  },
  {
    id: "p2",
    slug: "wild-pages",
    title: "Wild Pages. Stay curious.",
    description:
      "An independent print magazine for the outdoors, the offbeat, and the beautifully unexpected.",
    category: "Art",
    creator: "Jules Parker",
    location: "Brooklyn, NY",
    image: photo("photo-1543002588-bfa74002ed7e"),
    imageAlt: "An open art magazine with colorful printed pages",
    tone: "pink",
    raised: 12750,
    goal: 15000,
    backers: 214,
    daysLeft: 9,
  },
  {
    id: "p3",
    slug: "tiny-greens",
    title: "Tiny Greens. Big growth.",
    description:
      "Your windowsill is the new farm. A playful grow kit that puts fresh food within everyone’s reach.",
    category: "Food",
    creator: "Theo Green",
    location: "Austin, TX",
    image: photo("photo-1416879595882-3373a0480b5b"),
    imageAlt: "Young green plants and gardening tools ready for planting",
    tone: "periwinkle",
    raised: 18400,
    goal: 16000,
    backers: 296,
    daysLeft: 23,
  },
  {
    id: "p4",
    slug: "pocket-synth",
    title: "Pocket noise. Big sound.",
    description:
      "A little synthesizer with a whole lot of personality. Make your next song anywhere.",
    category: "Music",
    creator: "Sam Rivera",
    location: "Los Angeles, CA",
    image: photo("photo-1598488035139-bdbb2231ce04"),
    imageAlt:
      "Music production studio with synthesizer and recording equipment",
    tone: "yellow",
    raised: 32800,
    goal: 40000,
    backers: 410,
    daysLeft: 12,
  },
  {
    id: "p5",
    slug: "common-ground",
    title: "Common ground. For all.",
    description:
      "Help turn a vacant corner into a neighborhood garden, gathering place, and little patch of joy.",
    category: "Community",
    creator: "The Common Ground collective",
    location: "Detroit, MI",
    image: photo("photo-1464226184884-fa280b87c399"),
    imageAlt: "Fresh vegetables growing in a community garden",
    tone: "teal",
    raised: 8600,
    goal: 12000,
    backers: 172,
    daysLeft: 6,
  },
  {
    id: "p6",
    slug: "sunbeam",
    title: "Sunbeam. Unplug a little.",
    description:
      "A friendly solar-powered lamp for late-night stories and adventures beyond the outlet.",
    category: "Technology",
    creator: "Ada Chen",
    location: "Seattle, WA",
    image: photo("photo-1507473885765-e6ed057f782c"),
    imageAlt: "Warm sculptural lighting in a quiet interior",
    tone: "orange",
    raised: 21300,
    goal: 35000,
    backers: 198,
    daysLeft: 31,
  },
  {
    id: "p7",
    slug: "clay-club",
    title: "Clay Club. Make a mess.",
    description:
      "A home pottery kit that makes room for imperfect things. Good clay, simple tools, no rules.",
    category: "Art",
    creator: "Nina Brooks",
    location: "Denver, CO",
    image: photo("photo-1493106641515-6b5631de4bb9"),
    imageAlt: "Handmade ceramic pieces shaped from natural clay",
    tone: "pink",
    raised: 9800,
    goal: 10000,
    backers: 145,
    daysLeft: 4,
  },
  {
    id: "p8",
    slug: "off-grid",
    title: "Off Grid. Take the long way.",
    description:
      "A responsibly made everyday backpack for the commute, the trail, and everything in between.",
    category: "Design",
    creator: "Alex & Robin",
    location: "Boulder, CO",
    image: photo("photo-1553062407-98eeb64c6a62"),
    imageAlt: "Durable everyday backpack designed for outdoor adventures",
    tone: "yellow",
    raised: 42100,
    goal: 50000,
    backers: 521,
    daysLeft: 16,
  },
].map((p) => ({
  ...p,
  story: `We believe the best ideas start small — with a question, a sketch, and a little courage. ${p.description}\n\nWe’ve spent the last year testing prototypes, listening to our community, and figuring out how to do this thoughtfully. Now we’re ready for the next step, and we’d love you to be part of it.\n\nYour support funds our first production run, fairly paid collaborators, and materials we can feel good about. We’ll share progress along the way, including the messy parts. Production timelines can change; we promise to keep our backers informed.`,
  rewards,
  updates: [
    {
      date: "December 8, 2026",
      title: "The first prototype is here!",
      body: "After months of sketches and testing, we finally have something to share. Thank you for making this little idea feel possible.",
    },
    {
      date: "December 1, 2026",
      title: "And we’re live.",
      body: "Our campaign is officially out in the world. Every pledge and every share means a lot. Welcome to the crew.",
    },
  ],
})) as Project[];
export const categories: Category[] = [
  "Design",
  "Technology",
  "Art",
  "Food",
  "Community",
  "Music",
];
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
