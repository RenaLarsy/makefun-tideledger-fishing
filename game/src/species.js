// Tideledger data: spots, times, weather, species, lures, gear and quests.
// Every name here is invented for Glasswater Bay; no real-world fishery is copied.

export const SPOTS = [
  { id: "dock", name: "Lantern Dock", depth: [0.15, 0.55], blurb: "Shallows under the boards. Small, eager, honest fish.", hue: 0 },
  { id: "reeds", name: "Reed Maze", depth: [0.35, 0.8], blurb: "Mid-water lanes where ambush fish wait in the green.", hue: 1 },
  { id: "channel", name: "The Deep Channel", depth: [0.6, 1], blurb: "Cold dark water. Slow bites, heavy shoulders.", hue: 2 },
];

export const TIMES = [
  { id: "dawn", name: "Dawn", sky: ["#2b3a67", "#e8907c", "#ffd9a0"], sun: 0.16, light: 0.75 },
  { id: "morning", name: "Morning", sky: ["#7ec8e3", "#bfe8f2", "#fff3d6"], sun: 0.38, light: 1 },
  { id: "noon", name: "Noon", sky: ["#4aa3df", "#a8dcf0", "#ffffff"], sun: 0.52, light: 1.05 },
  { id: "dusk", name: "Dusk", sky: ["#3a2b5c", "#c65d7b", "#ffb37c"], sun: 0.86, light: 0.8 },
  { id: "night", name: "Lantern Night", sky: ["#0b1026", "#1d2b52", "#35507a"], sun: 0.95, light: 0.55 },
];

// The tide cycle: four phases turning with the clock, one step per cast.
// Each phase favours one spot (faster bites there and +15% on the sale),
// shifts the depth fish feed at, and moves the waterline you can see.
// Low water traps fish in the dock pools and they hold deeper; the flood
// fills the reed lanes; high water opens the Deep Channel and fish rise;
// the ebb drains the reeds and concentrates what is leaving. Reading the
// tide — and moving spots with it — is a decision every few casts.
export const TIDES = [
  { id: "low", name: "Low", icon: "🌊↓", favours: "dock", depthShift: 0.12, bite: 0.92, rare: 0.8, waterOffset: 14,
    note: "Low water: dock pools hold the fish, deeper down." },
  { id: "flood", name: "Flood", icon: "🌊↑", favours: "reeds", depthShift: -0.06, bite: 1.25, rare: 1.2, waterOffset: 2,
    note: "Flooding tide: the reed lanes fill and fish push in." },
  { id: "high", name: "High", icon: "🌊⬆", favours: "channel", depthShift: -0.14, bite: 1.15, rare: 1.45, waterOffset: -12,
    note: "High water: the Deep Channel opens, big fish rise." },
  { id: "ebb", name: "Ebb", icon: "🌊↘", favours: "reeds", depthShift: 0.06, bite: 1.1, rare: 1.1, waterOffset: 6,
    note: "Ebbing tide: draining reeds concentrate the leavers." },
];

export const WEATHERS = [
  { id: "calm", name: "Glass calm", bite: 1, note: "Surface like a mirror; fish see everything." },
  { id: "breeze", name: "Soft breeze", bite: 1.15, note: "A ripple hides your line. Bites come easier." },
  { id: "rain", name: "Warm rain", bite: 1.3, note: "Rain rings everywhere; bold fish rise." },
  { id: "mist", name: "Bay mist", bite: 0.9, note: "Quiet and strange. Rare things move in mist." },
];

// depth: preferred lure depth 0..1. spots/times: where and when it feeds.
// strength: how hard it pulls. stamina: how long the fight lasts. value: coins per kg.
// style: how it fights once hooked — see FIGHT_STYLES below. Each style surges
// differently, so the right answer to a surge depends on who is on the line.
export const SPECIES = [
  { id: "sprat", name: "Copper Sprat", rarity: "Common", depth: 0.25, spots: ["dock"], times: ["dawn", "morning", "noon"], kg: [0.2, 0.8], strength: 0.25, stamina: 22, value: 9, body: "#e08a4c", belly: "#ffe3c2", fin: "#b85c2e", pattern: "bands", style: "dasher" },
  { id: "minnow", name: "Moon Minnow", rarity: "Common", depth: 0.35, spots: ["dock", "reeds"], times: ["dusk", "night", "dawn"], kg: [0.1, 0.5], strength: 0.2, stamina: 18, value: 12, body: "#cfd8e6", belly: "#ffffff", fin: "#8fa3bd", pattern: "shine", style: "dasher" },
  { id: "perch", name: "Bramble Perch", rarity: "Common", depth: 0.5, spots: ["reeds", "dock"], times: ["morning", "noon", "dusk"], kg: [0.6, 2.2], strength: 0.45, stamina: 38, value: 14, body: "#7fae56", belly: "#eef3c8", fin: "#4c7038", pattern: "stripes", style: "steady" },
  { id: "goby", name: "Lantern Goby", rarity: "Uncommon", depth: 0.7, spots: ["dock", "channel"], times: ["night", "dusk"], kg: [0.4, 1.4], strength: 0.4, stamina: 34, value: 26, body: "#5b6fb8", belly: "#cdd8ff", fin: "#ffd166", pattern: "dots", style: "diver" },
  { id: "trout", name: "Glasswater Trout", rarity: "Uncommon", depth: 0.45, spots: ["reeds"], times: ["dawn", "morning"], kg: [0.8, 3.4], strength: 0.6, stamina: 52, value: 24, body: "#6fb7a5", belly: "#f4e8c8", fin: "#d97b6c", pattern: "speckle", style: "dasher" },
  { id: "pike", name: "Reed Pike", rarity: "Rare", depth: 0.55, spots: ["reeds"], times: ["dusk", "noon"], kg: [2, 7], strength: 0.85, stamina: 70, value: 30, body: "#4e7a4a", belly: "#dfe8b8", fin: "#33502f", pattern: "long", style: "dasher" },
  { id: "catfish", name: "Mudbell Catfish", rarity: "Rare", depth: 0.9, spots: ["channel", "reeds"], times: ["night", "dusk"], kg: [3, 11], strength: 0.95, stamina: 88, value: 28, body: "#5d5470", belly: "#b8aec4", fin: "#3d3650", pattern: "whiskers", style: "diver" },
  { id: "koi", name: "Ember Koi", rarity: "Rare", depth: 0.4, spots: ["dock"], times: ["dawn", "dusk"], kg: [1.5, 5], strength: 0.65, stamina: 64, value: 55, body: "#f2f0e6", belly: "#ffffff", fin: "#e4572e", pattern: "patches", style: "steady" },
  { id: "sturgeon", name: "Old Channel Sturgeon", rarity: "Epic", depth: 0.95, spots: ["channel"], times: ["morning", "noon", "night"], kg: [8, 26], strength: 1.25, stamina: 120, value: 42, valueNote: "heavy", body: "#93a9ba", belly: "#e6edf2", fin: "#5d7284", pattern: "plates", style: "steady" },
  { id: "eel", name: "Silver Ribbon Eel", rarity: "Epic", depth: 0.8, spots: ["channel", "reeds"], times: ["night"], kg: [1, 4.5], strength: 1.05, stamina: 96, value: 70, body: "#c9d4dc", belly: "#ffffff", fin: "#7e93a3", pattern: "ribbon", style: "dasher" },
  { id: "sunfish", name: "Dawn Sunfish", rarity: "Epic", depth: 0.3, spots: ["dock", "reeds"], times: ["dawn"], kg: [2, 6], strength: 0.9, stamina: 84, value: 64, body: "#f0a832", belly: "#ffe9b0", fin: "#c65d21", pattern: "disc", style: "steady" },
  { id: "levi", name: "The Pale Leviathan", rarity: "Legendary", depth: 1, spots: ["channel"], times: ["night", "mist"], kg: [18, 40], strength: 1.6, stamina: 170, value: 110, body: "#e8e4da", belly: "#ffffff", fin: "#9fb4c0", pattern: "crown", style: "diver" },
];

export const LURES = [
  { id: "crumb", name: "Crumb & Cork", cost: 0, depthBias: -0.15, attract: 1, note: "Floats high. Dock fish love it." },
  { id: "spoon", name: "Brass Spoon", cost: 60, depthBias: 0.05, attract: 1.2, note: "Flashes mid-water on the sink." },
  { id: "moth", name: "Dusk Moth", cost: 140, depthBias: -0.05, attract: 1.35, note: "Skims the film at dawn and dusk." },
  { id: "sinker", name: "Deep Bell Sinker", cost: 260, depthBias: 0.3, attract: 1.25, note: "Rings softly on the channel floor." },
];

export const UPGRADES = [
  { id: "rod", name: "Rod", tiers: ["Bamboo switch", "Split-cane rod", "Glasswater carbon", "Lantern-master rod"], costs: [0, 90, 240, 520], note: "Longer casts, gentler tension spikes." },
  { id: "reel", name: "Reel", tiers: ["Hand spool", "Brass reel", "Smooth-drag reel", "Tide-winch"], costs: [0, 80, 220, 480], note: "Reel in faster while tension is safe." },
  { id: "line", name: "Line", tiers: ["Twine", "Braided silk", "Ghost filament", "Leviathan braid"], costs: [0, 70, 200, 460], note: "A wider safe-tension zone before it snaps." },
];

export const QUESTS = [
  { id: "first", text: "Land your first fish", target: 1, kind: "catches", reward: 25 },
  { id: "five", text: "Land 5 fish in the day", target: 5, kind: "catches", reward: 60 },
  { id: "heavy", text: "Land a fish over 4 kg", target: 4, kind: "heaviest", reward: 90 },
  { id: "rare", text: "Land a Rare or better fish", target: 1, kind: "rare", reward: 120 },
  { id: "spots", text: "Catch fish at all 3 spots", target: 3, kind: "spots", reward: 100 },
  { id: "rich", text: "Earn 400 coins from catches", target: 400, kind: "earned", reward: 150 },
];

// Fight personalities. surge: seconds a surge lasts; rest: seconds between
// surges; pull: surge pull multiplier; tell: the telegraph shown before a
// surge lands; hint: what the angler should do about it.
export const FIGHT_STYLES = {
  steady: {
    label: "Steady puller", icon: "⇔", surge: [1.5, 2.1], rest: [3.4, 5.2], pull: 0.8,
    tell: "shoulders down — long pull coming",
    hint: "Give line early, win it back slowly.",
  },
  dasher: {
    label: "Dash-and-rest", icon: "➤", surge: [0.55, 0.9], rest: [2.2, 3.6], pull: 1.35,
    tell: "tail coiling — dash coming",
    hint: "Reel hard while it rests after the dash.",
  },
  diver: {
    label: "Deep diver", icon: "⬇", surge: [1.1, 1.7], rest: [2.8, 4.4], pull: 1.05,
    tell: "nose down — sounding deep",
    hint: "Keep it up: it pulls harder deep.",
  },
};

// The Lantern Tournament: one day, one purse. Every coin a catch earns
// fills the tournament bar; crossing a tier pays a bonus purse on the spot
// and lights the next medal. It gives the whole day an arc — dawn casts
// chase Bronze, lantern-night casts chase Gold — instead of open-ended coins.
export const TOURNAMENT = [
  { medal: "Bronze", goal: 250, bonus: 60 },
  { medal: "Silver", goal: 600, bonus: 150 },
  { medal: "Gold", goal: 1200, bonus: 350 },
  { medal: "Lantern Champion", goal: 2200, bonus: 800 },
];

// Spot mastery: landing fish at a spot teaches its water. Each star raises
// what fish caught there sell for, so rotating spots is a real decision:
// stay and deepen a star, or move for a species that only feeds elsewhere.
export const MASTERY = [
  { catches: 2, mult: 1.05 }, { catches: 5, mult: 1.12 }, { catches: 9, mult: 1.22 },
];

export const RARITY_ORDER = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4 };
export const RARITY_COLOR = { Common: "#b8c4ce", Uncommon: "#7fd08a", Rare: "#6db3f2", Epic: "#c792ea", Legendary: "#ffd166" };
