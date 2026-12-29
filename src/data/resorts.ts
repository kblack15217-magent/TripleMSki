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
  summitFt: number;
  verticalFt: number;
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
    summitFt: 2875,
    verticalFt: 470,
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
    summitFt: 2994,
    verticalFt: 750,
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
    summitFt: 2766,
    verticalFt: 761,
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

export function getResort(slug: string): Resort | undefined {
  return resorts.find((r) => r.slug === slug);
}
