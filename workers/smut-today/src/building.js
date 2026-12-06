/**
 * The building around the four rooms. The scenes are in rooms.js; this is
 * where the rooms stand and what passes between them, so a reader who comes
 * back finds the same people living a little further on:
 *
 *   the press      ground floor, Nadia, a print studio with a steel alley door
 *   the kitchen    second floor, Eli, rain on the skylight
 *   the study      third floor, Dr. Vale, a brass lamp and cream cardstock
 *   the route      Mateo, a courier whose last stop is the press's alley door
 *
 * Each room has the hours its door is lit, a line for what shows through the
 * door in each part of the day, three afterwards (what happened once it was
 * over: water, a check-in, a joke kept), and three crossings (a neighbor seen
 * from this room). flux.js picks which afterward and crossing show today, and
 * which hour it is. Everyone is grown, everyone is invented.
 */

export const MURMURS = [
  "Turpentine, neon, kitchen salt, brass ink. Four doors down the same corridor.",
  "You came here for a scene. Stay for the sentence you did not expect to keep.",
  "Slow, dirty, warm, sharp: every reader deserves a door built for how they actually want it.",
  "Nobody on this page is in a rush. Even the fast door waits for your signal first.",
  "Read it once for the heat. Open a margin beat for the edge you almost missed.",
  "The press, the deadbolt, the olive, the timer. Small things carry the weight here.",
  "You do not owe anyone an explanation for the tab you have open.",
  "The press is on the ground floor, the kitchen on the second, the study on the third. The courier knows every door.",
  "Every room here has an hour it belongs to. The others are still there, just darker.",
  "What happens afterward is part of the story. Water first, then the question.",
];

/** How a part of the day is said after "lit": "lit late and in the small hours". */
export const BAND_WHEN = Object.freeze({
  "first light": "at first light",
  daylight: "in daylight",
  evening: "in the evening",
  late: "late",
  "small hours": "in the small hours",
});

/** The corridor itself, one line for each part of the day. */
export const BAND_LINES = Object.freeze({
  "first light": "First light. Radiators knocking, one kettle on, a courier's engine idling at the dock.",
  daylight: "Daylight. Every door is a workplace now; the heat waits for the shifts to end.",
  evening: "Evening. Lamps come on up the stairwell one floor at a time.",
  late: "Late. The press is cooling and somebody is still downstairs who doesn't have to be.",
  "small hours": "Small hours. Out on the storm corridor, a vacancy sign is the brightest thing for miles.",
});

export const ROOM_WORLD = Object.freeze({
  "after-hours": {
    where: "the press · ground floor",
    lit: ["late", "small hours"],
    atHour: {
      "first light": "The press is cold and the drying racks hold yesterday. A box of rag paper waits by the steel door where the courier left it.",
      daylight: "Invoices, a radio on low, customers who want it by Friday. Nadia sets type with her back to the door and does not turn when it opens.",
      evening: "The last commission is on the bed of the press. She has started rolling her sleeves above the elbow.",
      late: "Iron ticking as it cools. Two plates left to wipe. Somebody is still stacking paper they were not asked to stack.",
      "small hours": "Prints hang drying in the dark. The kettle by the paper cutter is still a little warm.",
    },
    afterward: [
      "The next morning she sends a photo of the proof the two of you ruined, an elbow print right through the margin. “Keeping this one,” she writes. “Wash your sleeves before Thursday. Or don’t.”",
      "On Thursday her spare apron hangs on the hook by your stool. Neither of you mentions it. At closing she asks if you want the ride, and this time you both mention that it isn’t raining.",
      "She teaches you to clean the rollers properly: slowly, with the whole palm, until the rag comes up clean. “Same patience,” she says, and doesn’t explain what she means, because she doesn’t have to.",
    ],
    crossings: [
      { to: "dispatch", line: "At dawn a courier leaves a box of rag paper at the steel door, rain still steaming off his jacket. He knocks twice and doesn’t wait." },
      { to: "dossier", line: "The cream cardstock on the rack is a standing order from the third floor: deckle edge, wide margin, “for corrections.”" },
      { to: "threshold", line: "Someone on the second floor is cooking with too much garlic and laughing about it. The smell comes down through the ceiling and into the ink." },
    ],
  },
  dispatch: {
    where: "the route · storm corridor",
    lit: ["small hours", "first light"],
    atHour: {
      "first light": "The route ends at an alley door with the sun coming up behind it. He leaves the box, knocks twice, and sleeps an hour in the cab.",
      daylight: "The truck is parked and the phone is face-down. He is asleep somewhere you wouldn’t find on a map.",
      evening: "Engine warming in a lot full of puddles. The radio says the storm is coming down the same corridor you’re about to drive.",
      late: "Ninety miles of tail-lights. The ridge, the tunnel, an exit nobody takes unless they mean it.",
      "small hours": "A green vacancy sign, an ice machine humming, two room keys on two plastic diamonds.",
    },
    afterward: [
      "Checkout is at eleven. He comes back with two gas-station coffees and a bag of ice for your hip where the cinderblock got it. “Next time I’m paying for the forty-dollar room,” he says. “The one with carpet that’s been introduced to a vacuum.”",
      "Three weeks later his truck is two cars ahead of yours on the same storm corridor. At mile marker 47 he flashes his hazards once. You laugh alone in your car for a full minute.",
      "Over the motel’s terrible waffles he asks what you want said out loud next time and what you want left out. He writes nothing down. He remembers all of it.",
    ],
    crossings: [
      { to: "after-hours", line: "The last stop on his route is a print studio with a steel alley door. The printer signs with ink on her wrists and has never once looked surprised." },
      { to: "threshold", line: "There’s a jar of brined olives in his cab, a thank-you for carrying a couch up to a second floor with two people arguing the whole way about which end goes first." },
      { to: "dossier", line: "One parcel on his route is always cream, addressed by hand to the third floor, marked do not bend. He has never asked what it’s for." },
    ],
  },
  threshold: {
    where: "the kitchen · second floor",
    lit: ["first light", "evening"],
    atHour: {
      "first light": "Coffee on, nobody dressed. Eli reads the news aloud in voices until you take the cup out of their hand.",
      daylight: "The kitchen is empty and smells like last night’s garlic. A note on the counter says: back at six, don’t eat the olives.",
      evening: "Rain on the skylight, a wooden spoon, a burner nobody has turned on yet.",
      late: "Dishes in the rack, the radiator knocking, one sweater stretched over two people on the couch.",
      "small hours": "A glass of water on each nightstand. One of you is always cold; the other always says so.",
    },
    afterward: [
      "Dinner happens at ten. Eli eats standing at the counter in your shirt and admits the olive was a bribe. You pay it back in the shower, slowly, until the hot water gives out.",
      "In the morning there’s flour on the floor in the shape of your heel. Eli draws a circle around it with the wooden spoon and calls it a landmark.",
      "Half asleep on the couch, they ask whether tonight was the kind of tired you like. You say yes, and then say exactly which part, because years in is when you get to be specific.",
    ],
    crossings: [
      { to: "after-hours", line: "When the radiators come on, the floor smells faintly of turpentine. Downstairs is a print studio that works later than anyone should." },
      { to: "dispatch", line: "The couch came up the stairs with a courier’s help and a great many opinions. He still gets olives every time his route comes by." },
      { to: "dossier", line: "Upstairs, a woman in tailored slacks gets cream envelopes on Tuesdays. Eli has theories. You’ve asked them to keep the theories in the kitchen." },
    ],
  },
  dossier: {
    where: "the study · third floor",
    lit: ["daylight", "evening"],
    atHour: {
      "first light": "The cardstock is still in its box. Clause one is written; clause two is a question she will ask you first.",
      daylight: "Office hours. She drafts terms between appointments, in a hand so even it looks printed.",
      evening: "The brass lamp is on, the timer face-down, the terms on the blotter waiting to be read aloud.",
      late: "The ottoman is back against the wall. A glass of water and a folded blanket wait where you left them.",
      "small hours": "Nothing is happening here, by agreement. Rest is in the contract too.",
    },
    afterward: [
      "Afterward she reads the terms back with your corrections from the margin and initials each one. The card goes into a drawer with the others. She has never thrown one away.",
      "At the end she turns the timer face-up so you can see how long it really was. It is always less than it felt. Water first, then the blanket, then the question: “What would you change in clause four?”",
      "Wednesday’s message is two lines: “Checking in. Green, amber or red, no reason needed.” You answer green, she answers good, and that is the whole exchange.",
    ],
    crossings: [
      { to: "after-hours", line: "Her cardstock comes from the press downstairs. The printer trims every deckle by hand, which Dr. Vale considers a form of respect." },
      { to: "threshold", line: "The flat below cooks loudly on Tuesdays. She has never once complained, and once, without comment, she was brought soup." },
      { to: "dispatch", line: "The courier who brings her parcels knows to ring once and leave them on the mat. He has never asked a question, which she has noticed." },
    ],
  },
});
