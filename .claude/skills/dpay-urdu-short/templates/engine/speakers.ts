// PER VIDEO: who speaks in subs.json (`who`). The narrator has no tag; characters with dialogue get a coloured name tag
// above their subtitle line, and their card lip-syncs (cast.ts lip) when their Who has the same speaker id.
export type Speaker = { tag: string; color: string; text?: string; voice: string };
export const SPEAKERS: Record<string, Speaker> = {
  narrator: { tag: "", color: "#1b1420", voice: "ElevenLabs Hassan (Friendly Urdu Male)" },
  hero: { tag: "Mehak", color: "#e84a8a", voice: "ElevenLabs female Urdu voice (user picks)" },
  hamza: { tag: "Hamza", color: "#ff6a1a", voice: "ElevenLabs young male Urdu voice (user picks)" },
};
