// The tutorial library. Sample content: swap in your real tutorials and video links.

export interface Tutorial {
  id: string;
  title: string;
  summary: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  image: string;
  premium: boolean;
  /** Only sent to people who are allowed to see it. */
  steps: string[];
  videoUrl?: string;
}

export const tutorials: Tutorial[] = [
  {
    id: "beading-toolkit",
    title: "Your beading toolkit",
    summary: "The needles, thread, pliers and beads I reach for on every bag, and what to skip.",
    level: "Beginner",
    duration: "12 min",
    image: "/images/maker-beading.jpg",
    premium: false,
    steps: [
      "Choose a strong, low-stretch beading thread or wire to match the weight of your beads.",
      "Pick beads with holes wide enough for two passes of thread.",
      "Keep flat-nose pliers and sharp snips within reach.",
      "Sort beads by colour into shallow trays so you can see everything at once.",
    ],
  },
  {
    id: "photographing-bags",
    title: "Photographing your bags",
    summary: "How I shoot product photos at home with natural light and a simple stand.",
    level: "Beginner",
    duration: "9 min",
    image: "/images/photographing-bags.jpg",
    premium: false,
    steps: [
      "Shoot near a window in soft daylight, never in direct sun.",
      "Use a plain white wall or board so the beads are the star.",
      "Hang bags on a stand at eye level to show their true shape.",
      "Take one wide shot, one close-up of the beadwork, and one shot of it being carried.",
    ],
  },
  {
    id: "kaleidoscope",
    title: "The Kaleidoscope bag",
    summary: "Build a top-handle bag from square foil beads, one colourful block at a time.",
    level: "Intermediate",
    duration: "48 min",
    image: "/images/kaleidoscope.jpg",
    premium: true,
    steps: [
      "Plan your colour order on paper before you thread a single bead.",
      "Build the base as a flat panel, joining each square bead with small clear seed beads.",
      "Raise the sides by working in rounds from the base edge.",
      "Shape the handle opening and reinforce it with a double pass of thread.",
      "Finish by weaving every tail back through at least three beads.",
    ],
  },
  {
    id: "tortoiseshell-baguette",
    title: "Tortoiseshell baguette",
    summary: "The Coffee baguette: chunky marbled beads, a structured shape and a beaded strap.",
    level: "Intermediate",
    duration: "55 min",
    image: "/images/coffee-baguette.jpg",
    premium: true,
    steps: [
      "Alternate large oval beads with small round spacers to keep the rows even.",
      "Work the body in a long rectangle, then fold and join the short ends.",
      "Add a lining pouch so small items don't slip through.",
      "String the strap with graduated beads so it sits nicely on the shoulder.",
    ],
  },
  {
    id: "metallic-beads",
    title: "Working with metallic beads",
    summary: "Gold and silver editions: protecting the finish and keeping the shape crisp.",
    level: "Advanced",
    duration: "40 min",
    image: "/images/gold.jpg",
    premium: true,
    steps: [
      "Handle metallic beads with clean, dry hands so the coating doesn't dull.",
      "Use a slightly firmer tension: metallic panels show every gap.",
      "Check symmetry every few rounds by looking at the bag from straight on.",
    ],
  },
  {
    id: "madagascar",
    title: "The Madagascar top-handle",
    summary: "A rounded top-handle bag in warm orange and brown tones.",
    level: "Advanced",
    duration: "62 min",
    image: "/images/madagascar.jpg",
    premium: true,
    steps: [
      "Start the handle first so you can size the body to match it.",
      "Use larger beads at the centre of each row and taper towards the edges.",
      "Attach the handle with a hidden figure-of-eight join for strength.",
    ],
  },
  {
    id: "silver-edition",
    title: "Silver edition",
    summary: "The same square-bead technique as the Kaleidoscope, in one shimmering colour.",
    level: "Intermediate",
    duration: "45 min",
    image: "/images/silver.jpg",
    premium: true,
    steps: [
      "With a single colour, the pattern comes from how the beads are angled, so be consistent.",
      "Join with clear seed beads so the joins disappear.",
    ],
  },
  {
    id: "finishing-and-packing",
    title: "Finishing and packing an order",
    summary: "Quality checks, care cards and packaging, from my workbench to your customer's door.",
    level: "Beginner",
    duration: "15 min",
    image: "/images/packing-order.jpg",
    premium: true,
    steps: [
      "Check every join and tail before the bag leaves your hands.",
      "Wrap the bag in a dust bag and tissue so beads can't snag in transit.",
      "Add a handwritten note and a care card.",
    ],
  },
];

/** What everyone can see in the library: no steps for premium tutorials. */
export function publicView(t: Tutorial) {
  const { steps, videoUrl, ...rest } = t;
  return t.premium ? rest : { ...rest, steps, videoUrl };
}
