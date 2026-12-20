export const DEFAULT_AI_MODEL_ID = "gemini-4-hydrogen";

/**
 * Single source of truth for selectable AI models in the strategy generator.
 */
export const AI_MODELS = [
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    shortLabel: "G4",
    logo: "/assets/models/gemini.png",
    tileTone: "light",
    available: true,
    comingSoon: false,
  },
  {
    id: "nemotron-3.5-lightning-30b-a3b",
    name: "Nemotron 3.5 Lightning 30B A3B",
    shortLabel: "N3",
    logo: "/assets/models/nvidia.webp",
    tileTone: "light",
    available: true,
    comingSoon: false,
  },
  {
    id: "minimax-m3.1-flash",
    name: "MiniMax M3.1 Flash",
    shortLabel: "MM",
    logo: "/assets/models/minimax.png",
    tileTone: "light",
    available: true,
    comingSoon: false,
  },
  {
    id: "inkling-2-mini",
    name: "Inkling 2 Mini",
    shortLabel: "I2",
    logo: "/assets/models/inkling.png",
    tileTone: "light",
    available: true,
    comingSoon: false,
  },
];
