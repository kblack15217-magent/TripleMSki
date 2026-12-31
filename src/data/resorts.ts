export type Resort = {
  slug: string;
  name: string;
  shortName: string;
  emoji: string;
  /** Tailwind classes for the resort's accent color. */
  accent: { bg: string; text: string; ring: string };
  location: string;
  latitude: number;
  longitude: number;
  /** First day open each season (YYYY-MM-DD), for the Opening Day badge. Add a new date every winter. */
  openingDays: string[];
  summitFt: number;
  verticalFt: number;
  /**
   * The 3 trails with the biggest drop, in feet from top to bottom. A trail split into upper and
   * lower parts counts as one. Worked out in December 2026 from OpenStreetMap trail lines and
   * US Geological Survey ground heights, so these are close estimates, not official numbers.
   */
  topRuns: { name: string; dropFt: number }[];
  links: {
    website: string;
    terrainStatus: string;
    snowReport: string;
    cams: string;
    trailMap: string;
  };
  kidFact: string;
};

export const resorts: Resort[] = [
  {
    slug: "hidden-valley",
    name: "Hidden Valley Resort",
    shortName: "Hidden Valley",
    emoji: "🌲",
    accent: { bg: "bg-emerald-500", text: "text-emerald-700", ring: "ring-emerald-300" },
    location: "Hidden Valley, PA",
    latitude: 40.0590,
    longitude: -79.2529,
    openingDays: ["2026-12-26"],
    summitFt: 2875,
    verticalFt: 470,
    topRuns: [
      { name: "Comet", dropFt: 407 },
      { name: "Continental (Upper + Lower)", dropFt: 355 },
      { name: "Cobra", dropFt: 314 },
    ],
    links: {
      website: "https://www.hiddenvalleyresort.com/",
      terrainStatus:
        "https://www.hiddenvalleyresort.com/the-mountain/mountain-conditions/lift-and-terrain-status.aspx",
      snowReport:
        "https://www.hiddenvalleyresort.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx",
      cams: "https://www.hiddenvalleyresort.com/the-mountain/mountain-conditions/mountain-cams.aspx",
      trailMap: "https://www.hiddenvalleyresort.com/the-mountain/about-the-mountain/trail-map.aspx",
    },
    kidFact: "Lots of gentle, wide trails, a great place to learn!",
  },
  {
    slug: "seven-springs",
    name: "Seven Springs Mountain Resort",
    shortName: "Seven Springs",
    emoji: "⛷️",
    accent: { bg: "bg-sky-500", text: "text-sky-700", ring: "ring-sky-300" },
    location: "Seven Springs, PA",
    latitude: 40.0235,
    longitude: -79.2982,
    openingDays: ["2026-12-26"],
    summitFt: 2994,
    verticalFt: 750,
    topRuns: [
      { name: "Gunnar Chair Line", dropFt: 717 },
      { name: "Giant Steps", dropFt: 715 },
      { name: "Gunnar", dropFt: 704 },
    ],
    links: {
      website: "https://www.7springs.com/",
      terrainStatus:
        "https://www.7springs.com/the-mountain/mountain-conditions/lift-and-terrain-status.aspx",
      snowReport:
        "https://www.7springs.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx",
      cams: "https://www.7springs.com/the-mountain/mountain-conditions/mountain-cams.aspx",
      trailMap: "https://www.7springs.com/the-mountain/about-the-mountain/trail-map.aspx",
    },
    kidFact: "The biggest of the three, with terrain parks and a tubing park!",
  },
  {
    slug: "laurel-mountain",
    name: "Laurel Mountain",
    shortName: "Laurel Mountain",
    emoji: "🏔️",
    accent: { bg: "bg-violet-500", text: "text-violet-700", ring: "ring-violet-300" },
    location: "Ligonier, PA",
    latitude: 40.1641,
    longitude: -79.1665,
    openingDays: ["2026-12-30"],
    summitFt: 2766,
    verticalFt: 761,
    topRuns: [
      { name: "Dream Highway", dropFt: 700 },
      { name: "Wildcat (Upper + Lower)", dropFt: 655 },
      { name: "Liftline", dropFt: 629 },
    ],
    links: {
      website: "https://www.laurelmountainski.com/",
      terrainStatus:
        "https://www.laurelmountainski.com/the-mountain/mountain-conditions/lift-and-terrain-status.aspx",
      snowReport:
        "https://www.laurelmountainski.com/the-mountain/mountain-conditions/snow-and-weather-report.aspx",
      cams: "https://www.laurelmountainski.com/the-mountain/mountain-conditions/mountain-cams.aspx",
      trailMap: "https://www.laurelmountainski.com/the-mountain/about-the-mountain/trail-map.aspx",
    },
    kidFact: "Home of Lower Wildcat, the steepest trail in Pennsylvania!",
  },
];

/** Average drop of a mountain's 3 biggest runs. We count this much for every run skied there. */
export function feetPerRun(resort: Resort): number {
  return Math.round(resort.topRuns.reduce((sum, run) => sum + run.dropFt, 0) / resort.topRuns.length);
}

/** About how many feet down someone skied. */
export function verticalFeet(slug: string, runs: number): number {
  const resort = getResort(slug);
  return resort ? runs * feetPerRun(resort) : 0;
}

export function getResort(slug: string): Resort | undefined {
  return resorts.find((r) => r.slug === slug);
}
