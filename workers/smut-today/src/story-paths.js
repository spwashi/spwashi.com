/** Authored crossings: each choice changes the next beat and names a door. */
export const PATHS = Object.freeze({
  "after-hours": [
    { key: "near", label: "Stay a little longer", beat: "The cups are still warm. Neither of you needs to hurry the conversation.", to: "threshold" },
    { key: "wonder", label: "Follow the paper", beat: "One sheet is marked for the third floor. Its wide margin leaves room for a question.", to: "dossier" },
    { key: "motion", label: "Follow the delivery", beat: "There is a knock at the steel door. Outside, a courier is shaking rain from his coat.", to: "dispatch" },
  ],
  dispatch: [
    { key: "near", label: "Bring something upstairs", beat: "The jar in the cab is a thank-you waiting to be delivered. There is laughter on the second floor.", to: "threshold" },
    { key: "wonder", label: "Notice the envelope", beat: "The cream parcel says not to bend it. Its careful address leads to the third floor.", to: "dossier" },
    { key: "motion", label: "Take the last delivery", beat: "One stop remains: a print studio with a steel door and a light still on.", to: "after-hours" },
  ],
  threshold: [
    { key: "near", label: "Carry a bowl upstairs", beat: "There is enough soup to share. The person upstairs has never complained about the noise.", to: "dossier" },
    { key: "wonder", label: "Find the source of the scent", beat: "When the radiators warm, a trace of ink rises through the floor. Downstairs, a press is cooling.", to: "after-hours" },
    { key: "motion", label: "Catch the courier", beat: "There are olives in a jar by the door, and a familiar courier on the stairs.", to: "dispatch" },
  ],
  dossier: [
    { key: "near", label: "Answer the kindness", beat: "The empty soup bowl belongs downstairs. Returning it is a good reason to knock.", to: "threshold" },
    { key: "wonder", label: "Ask about the paper", beat: "The deckled edge was trimmed by hand. There is a light on at the press downstairs.", to: "after-hours" },
    { key: "motion", label: "Meet the delivery", beat: "A single ring at the door announces the next parcel, right on time.", to: "dispatch" },
  ],
});

export const PATH_KEY = "smut.today.story-paths/1";

/** Kept self-contained so exactly this model can also run in the browser. */
export function createPathMemory() {
  const keys = new Set(["near", "wonder", "motion"]);
  const rooms = new Set(["after-hours", "dispatch", "threshold", "dossier"]);
  const dayNumber = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const time = Date.parse(`${value}T00:00:00Z`);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time / 86400000 : null;
  };
  const read = (value, today) => {
    const now = dayNumber(today);
    if (!value || value.version !== 1 || value.enabled !== true || now === null || !Array.isArray(value.choices)) return { version: 1, enabled: false, choices: [] };
    const unique = new Map();
    for (const item of value.choices.slice(-112)) {
      if (!item || !rooms.has(item.room) || !keys.has(item.key)) continue;
      const day = dayNumber(item.date);
      if (day === null || day > now || now - day > 6) continue;
      unique.set(`${item.date}:${item.room}`, { date: item.date, room: item.room, key: item.key });
    }
    const choices = [...unique.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-28);
    return { version: 1, enabled: true, choices };
  };
  const remember = (state, today, room, key) => {
    const clean = read(state, today);
    if (!clean.enabled || !rooms.has(room) || !keys.has(key)) return clean;
    clean.choices = clean.choices.filter((item) => item.date !== today || item.room !== room);
    clean.choices.push({ date: today, room, key });
    return clean;
  };
  const preference = (state, today) => {
    const choices = read(state, today).choices;
    if (!choices.length) return null;
    const scores = { near: 0, wonder: 0, motion: 0 };
    for (const item of choices) scores[item.key]++;
    const max = Math.max(...Object.values(scores));
    return [...choices].reverse().find((item) => scores[item.key] === max)?.key ?? null;
  };
  return { read, remember, preference };
}
