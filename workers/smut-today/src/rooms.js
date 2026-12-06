/**
 * The four rooms of smut.today: each one scene, told to the reader in second
 * person, with its register, somatic gradient profile, cadence, pairing, tags,
 * per-beat somatic arc (phase, sensory channel, craft gloss), margin beats,
 * gradient-ordered word slots, critique lens, edition tease, and linger notes.
 *
 * The building around the rooms lives in building.js; the somatic vocabulary
 * and gradient math live in somatic.js; the reader's clock lives in flux.js.
 */

export const STORIES = [
  {
    slug: "after-hours",
    title: "Closing the press",
    register: "slow",
    audience: "For unhurried readers who want sensory craft, withheld touch, and tension held past the last second.",
    since: "2026-11-17",
    cadence: { baseMs: 2800, jitterMs: 900 },
    gradient: { tempo: 20, pressure: 58, voice: 32, structure: 55, warmth: 35, edge: 78 },
    kicker: "turpentine, rag paper, the last bus already gone",
    summary: "The drying racks are full and your shift ended forty minutes ago. Nadia still has two plates left to wipe.",
    pairing: "Nadia (she/her), master printer · you, the apprentice who stayed",
    tags: ["print studio", "ink on wrists", "held still", "tongue", "slow buildup", "consent asked twice"],
    critique: {
      engine: "Delayed contact plus cool-to-warm contrast: skipping the towel turns an ordinary studio chore into a threshold.",
      risk: "Slow scenes stall into atmosphere when no physical clock keeps moving underneath the waiting.",
      test: "Read paragraph 1 and paragraph 4 side by side—does the cooling press still pace the tension once touch begins?",
      contrast: {
        slug: "dossier",
        note: "Both rooms hold the brink; Closing the press stretches time with objects and gaze, while Clause four inks it into spoken rules.",
      },
    },
    body: [
      {
        phase: "arrive",
        sense: "iron, oil ink, cooling air",
        craft: "The cooling press sets an audible clock so the prose never has to declare that the scene is slow.",
        text: "The Vandercook press clicks as it cools, iron ticking back toward room temperature. Outside, the avenue drains from wet headlights to sodium amber. Nadia wipes black oil ink from a copperplate with the heel of her rag, {slot:speed|unhurried|measured|sure|restless}, forearms corded, sleeves rolled above the elbow where a smudge of Prussian blue sits like a thumbprint nobody washed away.",
      },
      {
        phase: "notice",
        sense: "cool water on dry collarbones",
        craft: "Skipping the towel breaches ordinary distance through temperature before a single line of dialogue lands.",
        text: "You stayed to stack the rag paper because she asked if you wanted a ride home, and neither of you mentioned the rain stopped twenty minutes ago. When she rinses her hands at the deep porcelain sink, she does not reach for a towel. She walks behind your stool instead and sets both cool, damp {slot:touch|fingers|palms|knuckles|mouth} over your collarbones, {slot:pause|pausing a breath|lingering there|waiting there|holding you there} until your breathing shifts under them.",
        beat: {
          kind: "linger",
          label: "Hold this moment",
          alt: "Her thumb finds the hollow at the base of your throat and rests on the pulse there—not pressing, only measuring how long it takes you to tilt your head back into her ribs.",
        },
      },
      {
        phase: "hinge",
        sense: "dry voice, canvas weight",
        craft: "Naming the exit out loud ('allowed to walk out') makes staying an unmistakable physical turn.",
        text: "“You’re allowed to walk out,” she {slot:speech|whispers|murmurs|says|rasps} near your temple, voice dry as cotton rag. You turn in your stool until your knees bracket hers and pull her apron ties loose {slot:paceWord|slowly|easily|cleanly|impatiently} with two fingers. The heavy canvas drops around her ankles. Underneath she wears an unbuttoned work shirt and nothing that pretends she isn’t warm.",
      },
      {
        phase: "build",
        sense: "oak edge, cold air, held pause",
        craft: "Stopping completely after parting clothes lets anticipation do heavier work than motion alone.",
        text: "She keeps your wrists pinned {slot:grip|lightly|loosely|firmly|hard} to the edge of the proofing table—not hard, only enough to establish who gets to set the pace. Her mouth starts at the pulse below your jaw and takes {slot:rhythm|an unholy amount of time|a slow, deliberate minute|steady, hungry breaths|barely ten seconds} crossing your sternum. When she slides your trousers down to mid-thigh and parts you with her thumbs, she {slot:tease|barely pauses|hesitates|stops completely|holds dead still} just to watch your stomach tighten in the cold studio air.",
      },
      {
        phase: "brink",
        sense: "breath, broad tongue, open gaze",
        craft: "Requiring one plain spoken word at the brink pairs verbal agency with slow, countable rhythm.",
        text: "“Ask me properly,” she says, breath brushing the inside of your thigh. When you say {slot:honorific|please|ma’am|don’t stop|right there}, she answers with the flat of her tongue, broad and deliberate, circling until the rag paper rustles behind your elbows. She works two fingers inside you slowly enough that you count every ridge, curling upward against the place that makes your ankles lock around her shoulders while she keeps her eyes {slot:gaze|cool and unblinking|open and steady|dark and hungry|warm and shining} on your face.",
        beat: {
          kind: "sharpen",
          label: "Cut closer",
          alt: "“Don’t look away,” she mutters against your skin, mouth slick, dragging one crooked knuckle deep while her other hand flattens over your hip to keep you from escaping the table.",
        },
      },
      {
        phase: "crest",
        sense: "vibration, oak bench, shared weight",
        craft: "Reciprocity stays inside the room's register: quiet, unhurried, and physically anchored to the low bench.",
        text: "You come {slot:sound|quietly|breathlessly|raggedly|loudly} into the crook of your own forearm, hips lifting off the oak while she stays right where she is, humming against you until the aftershocks thin out to shivers. She stands only when your legs go slack, climbs onto the low bench beside you, and pulls you down across her lap with your chest flush to hers so she can grind {slot:hold|softly|lazily|hard|ruthlessly} against your thigh until she breaks too—a sharp, bitten-off curse straight into your collar.",
      },
      {
        phase: "land",
        sense: "shop rag, lukewarm tea, coat sleeve",
        craft: "Holding the coat sleeve outside carries the scene's restraint past the alley door without sentimentality.",
        text: "Afterward she hands you a clean shop rag and a paper cup of lukewarm {slot:aftertaste|tap water|chamomile|peppermint|ginger tea} from the kettle by the paper cutter. Her knuckles are red from turpentine and warm water. When she finally unlocks the steel alley door, the street is clean and silver, and she walks you to your bike without letting go of your coat sleeve once.",
      },
    ],
    keeps: [
      "ticking back toward room temperature",
      "nobody washed away",
      "flat of her tongue",
      "without letting go",
    ],
    edition: {
      tease: "Cool, damp {slot:touch|palms} on dry collarbones—waiting there without reaching for a towel until your {slot:honorific|please} changes the speed limit of the room.",
      couplePrompt: "Tonight: agree that the slower person keeps both hands still for sixty seconds before naming what they want.",
      circleNote: "Craft lens: physical labor (ink, rag paper, cooling iron) doubles as pacing clock—try writing an encounter timed to an object cooling down.",
    },
    linger: [
      {
        ask: "Where did the balance tip?",
        say: "At the sink, when she skipped the towel. Cool wet hands on dry skin say more than a speech ever does.",
        shift: "cool hands, dry collarbones, no towel reached for",
      },
      {
        ask: "Why keep your eyes open?",
        say: "Because slow is only slow when both people have to witness the speed limit. Hiding makes it quick.",
        shift: "both people watching the speed limit hold",
      },
      {
        ask: "Go back through at half speed.",
        say: "Start right after the apron drops. Stay at the proofing table until you hear the paper rustle twice.",
        shift: "start where the apron drops. let the paper rustle twice",
        again: true,
      },
    ],
  },
  {
    slug: "dispatch",
    title: "Mile marker 47",
    register: "dirty",
    audience: "For readers who want blunt spoken heat, zero preamble, and kinetic rhythm.",
    since: "2026-11-17",
    cadence: { baseMs: 1100, jitterMs: 450 },
    gradient: { tempo: 88, pressure: 86, voice: 90, structure: 18, warmth: 42, edge: 22 },
    kicker: "ice machine humming, neon bleeding under the door",
    summary: "You split the same storm corridor in two cars and took adjacent rooms. Nobody made it past the coat rack.",
    pairing: "Mateo (he/him), courier running the same route · you",
    tags: ["motel stop", "spoken filth", "against the wall", "fast", "hands and mouth", "no preamble"],
    critique: {
      engine: "Ninety miles of off-page buildup discharged the second the deadbolt catches—concrete cheap-motel grit makes speed feel earned.",
      risk: "Fast explicit scenes collapse into blur when hands lose surface resistance or dialogue turns generic.",
      test: "Toggle Voices on: does Mateo's spoken rhythm sound like a courier off a storm route rather than stock dirty talk?",
      contrast: {
        slug: "threshold",
        note: "Both rooms run loud on voice; Mile marker 47 uses blunt spoken urgency while Salt on the counter uses crooked humor and familiarity.",
      },
    },
    body: [
      {
        phase: "arrive",
        sense: "cedar spray, wet wool, linoleum",
        craft: "Opening with the deadbolt and light switch turns ninety miles of off-page tension into immediate kinetic weight.",
        text: "Room 11 smells like cedar air freshener and wet wool. You barely have the deadbolt thrown before Mateo’s boots hit the linoleum and his hands {slot:grip|catch|wrap|clamp|dig into} the waistband of your jeans—not asking about the pass, not shaking off his jacket, just {slot:speed|pulling|backing|hauling|shoving} you backward until the light switch clicks off behind your shoulder blades.",
      },
      {
        phase: "notice",
        sense: "truck-heater heat, rough knuckles",
        craft: "Dialogue names the invisible prelude ('ninety miles') so urgency feels accumulated rather than abrupt.",
        text: "“I stared at your tail-lights for ninety miles,” he {slot:speech|murmurs|says|rasps|growls} against your mouth, {slot:touch|thumb|knuckles|tongue|teeth} catching your lower lip until you groan into him. His palm slides straight down the front of your shirt, rough-knuckled and hot from the truck heater. “Tell me you weren’t driving with one hand between your legs around Baker’s Ridge.”",
        beat: {
          kind: "sharpen",
          label: "Say what he asked",
          alt: "“Only past the tunnel,” you admit, grabbing the hair at his nape to pull his mouth back onto yours. He laughs low in his throat and shoves your jeans down around your calves in one impatient yank.",
        },
      },
      {
        phase: "build",
        sense: "green neon, stubble, thin carpet",
        craft: "Ambient budget-motel light and scratchy texture keep explicit mechanics grounded in a real room.",
        text: "“You’re soaked,” he rasps, thumb parting you through cotton already ruined. No ceremony, no soft lighting—just the green vacancy sign cutting stripes across his collarbone while he drops to his knees on the thin carpet and hooks one of your thighs over his shoulder. His stubble scrapes the inside of your leg and his tongue goes straight to work, {slot:praise|quiet and thorough|hungry and slick|noisy and filthy|shameless and loud}, sucking your clit between his lips while two thick fingers slam home.",
      },
      {
        phase: "hinge",
        sense: "painted cinderblock, damp denim, voice",
        craft: "'Keep talking' turns spoken filth into explicit mutual direction mid-motion instead of pausing the pace.",
        text: "You brace one palm flat against the painted cinderblock to stay upright while he fucks you with his hand, wrist turning in {slot:rhythm|slow, teasing|steady, slick|crisp, filthy|brutal, fast} strokes that splash loud against your skin. “Keep talking,” you pant, fingers digging into his shoulder through damp denim, and he looks up from between your legs with spit shining on his chin. “{slot:honorific|Baby|Good girl|Good boy|Look at yourself},” he says, voice wrecked. “Taking my whole hand in a thirty-dollar room.”",
      },
      {
        phase: "brink",
        sense: "drywall impact, foil wrapper, stiff spread",
        craft: "A practical barrier cue (foil wrapper) folds seamlessly into momentum without breaking physical urgency.",
        text: "You break hard enough to slap the drywall, thighs clamping his ears while he rides it out with {slot:pause|straight-through|rolling|short, ruthless|teasing, held-back} flicks of his tongue. Before your breath comes back, he is up, kicking off his soaked jeans, rolling a foil wrapper open with his teeth, and pressing you face-first into the stiff motel spread with one hand {slot:hold|warm|flat|heavy|pinned} between your shoulder blades.",
        beat: {
          kind: "linger",
          label: "Catch one breath",
          alt: "For two heartbeats he pauses flush over your back, sweating into your neck, giving you time to widen your stance and reach back to guide him home yourself.",
        },
      },
      {
        phase: "crest",
        sense: "headboard thud, coarse sheet, hipbone grip",
        craft: "Wedging the pillow behind the headboard adds comic physical realism right inside peak kinetic rhythm.",
        text: "He pushes in {slot:paceWord|steady|deep|hard|fast} on the first thrust—heavy, hot, zero hesitation—and sets a brutal, knocking rhythm that makes the headboard thud once before you wedge a pillow behind it with your fist. His grip bruises slightly on your hipbone; yours twists in the coarse sheet until he spills against your back with a ragged {slot:sound|whisper|laugh|groan|curse} and drops his forehead straight between your shoulders.",
      },
      {
        phase: "land",
        sense: "highway wind, thermos coffee, radar glow",
        craft: "Silent practical care (coffee, radar, hairline kiss) balances a scene that spent all its speech during the heat.",
        text: "Ten minutes later the highway wind rattles the windowpane and he is pulling fresh coffee out of a battered thermos on the nightstand. He hands you the lid cup without a word, kisses the sweaty hairline behind your ear {slot:closeness|briefly|quietly|softly|tenderly}, and checks the radar while your knees are still shaking.",
      },
    ],
    keeps: [
      "deadbolt thrown",
      "rough-knuckled and hot",
      "green vacancy sign",
      "without a word",
    ],
    edition: {
      tease: "“I stared at your tail-lights for ninety miles,” he says, {slot:touch|teeth} at your lower lip—not even taking off the wet jacket before the deadbolt throws.",
      couplePrompt: "Tonight: skip the warm-up talk; describe the first thirty seconds when one of you walks through the door.",
      circleNote: "Craft lens: ambient budget motel cues (thermos, ice machine, drywall) make fast heat credible—where does speed feel earned rather than rushed?",
    },
    linger: [
      {
        ask: "Why didn’t either of you unpack?",
        say: "Because the whole point of mile marker 47 is not pretending you are staying for breakfast.",
        shift: "nobody unpacked; nobody lied about staying till morning",
      },
      {
        ask: "What ruined you faster—the mouth or the talking?",
        say: "The talking. Cold motel glass and a voice that does not edit itself once the lock catches.",
        shift: "the voice that stopped editing the second the lock caught",
      },
      {
        ask: "Hit it from the deadbolt again.",
        say: "Skip the first line. Go straight to the light switch clicking off behind your shoulder blades.",
        shift: "straight to the light switch clicking behind your shoulders",
        again: true,
      },
    ],
  },
  {
    slug: "threshold",
    title: "Salt on the counter",
    register: "warm",
    audience: "For readers who want domestic affection, unforced humor, shared breath, and greedy closeness.",
    since: "2026-11-17",
    cadence: { baseMs: 1900, jitterMs: 650 },
    gradient: { tempo: 52, pressure: 46, voice: 66, structure: 20, warmth: 92, edge: 48 },
    kicker: "rain on the skylight, wooden spoon, nobody dressed for company",
    summary: "You both meant to cook dinner properly. Instead, Eli steals an olive off your thumb and forgets the burner is off.",
    pairing: "Eli (they/them), years in and still greedy · you",
    tags: ["domestic warmth", "teasing", "laughter mid-kiss", "mouths and hands", "familiar touch", "aftercare baked in"],
    critique: {
      engine: "Established intimacy without loss of appetite: humor lowers armor so the drop into explicit need feels startlingly close.",
      risk: "Warm domestic scenes drift into cute banter if they pull back right when precision and hunger should take over.",
      test: "Watch the pivot from paragraph 3 to 4—how fast does playful teasing turn into an 'absurdly specific education'?",
      contrast: {
        slug: "after-hours",
        note: "Closing the press keeps cool distance and withheld gaze; Salt on the counter shows what happens when heat grows out of laughter and habit.",
      },
    },
    body: [
      {
        phase: "arrive",
        sense: "garlic, cedar soap, borrowed wool",
        craft: "One domestic detail ('where all the drawers stick') establishes years of shared life without a line of backstory.",
        text: "The garlic is already minced and the pot isn’t even warm yet when Eli {slot:grip|leans|crowds|presses|pins} you back against the butcher block, hips settling between yours with the shameless ease of someone who knows where all the drawers stick. They smell like cedar soap, rosemary, and the wool sweater they stole from your closet three winters ago.",
      },
      {
        phase: "notice",
        sense: "brined salt, warm ribs under wool",
        craft: "A playful bait-and-switch with salt turns an everyday gesture into physical laughter and skin-temperature awareness.",
        text: "“Taste,” they say, holding a brined olive between two fingers right at your {slot:touch|chin|throat|lips|mouth}, except when you part for it they nudge it against your bottom lip {slot:speed|slowly|lazily|eagerly|impatiently} and kiss the salt right off instead. You laugh against them, hands slipping up under the hem of their oversized sweater where the skin over their ribs is always {slot:temperature|soft under wool|three degrees warmer|flush with heat|fever-warm} than yours.",
        beat: {
          kind: "linger",
          label: "Stay in the laugh",
          alt: "Eli grins into your cheek, nose cold from stepping onto the porch for herbs, and murmurs, “Dinner was a polite fiction twenty minutes ago,” before lifting you onto the counter next to the cutting board.",
        },
      },
      {
        phase: "hinge",
        sense: "flour canister, pajama waist, hipbone",
        craft: "Kicking the canister sideways signals enthusiastic consent through body geometry rather than solemn ceremony.",
        text: "You kick a flour canister sideways with your heel as they step right up into the V of your knees. Nothing about this is rehearsed or stern—Eli’s thumbs hook your pajama waist down with {slot:hold|a gentle|an easy|a firm|a greedy} tug, kissing the crease of your hipbone like they’re greeting an old friend they missed all Tuesday.",
      },
      {
        phase: "build",
        sense: "warm hum, known angle, noon buildup",
        craft: "Specificity ('two slow passes', 'soft hum') proves long-term knowledge is hotter than improvised guesswork.",
        text: "When their mouth meets you, it isn’t hurried theater; it is an absurdly specific education in everything you like. Two {slot:paceWord|unhurried|slow|steady|urgent} passes flat and warm, a {slot:praise|quiet|soft|low|shameless} hum right over your clit that makes your heels dig into their lower back, and then one finger gliding easily inside because you’ve been winding each other up since noon.",
      },
      {
        phase: "brink",
        sense: "fluttering lashes, lower-belly pressure",
        craft: "Asking to be looked at ('Wait—look at me') shifts the room from comfort into exposed, breathless witness.",
        text: "“Wait—look at me,” you gasp, grabbing the front of their sweater because you want to see their eyelashes flutter when you arch. Eli looks up {slot:pause|right away|after a heartbeat|slowly|only when you beg}, mouth shining, smiling crookedly around the edge of the syllable as they slide a second finger beside the first and press their palm down {slot:weight|lightly|gently|firmly|heavily} against your lower belly so the angle catches everything.",
        beat: {
          kind: "sharpen",
          label: "Turn the heat up",
          alt: "“You’re getting prettier every time you talk back, {slot:honorific|sweetheart|trouble|gorgeous|love},” Eli mutters, rolling their wrist sharper until your knees tremble against their ears and laughter turns straight into a sharp whine.",
        },
      },
      {
        phase: "crest",
        sense: "forehead to temple, sink lip, shared taste",
        craft: "Keeping reciprocity immediate and slightly messy prevents warm erotica from becoming overly polite.",
        text: "You come clinging to their shoulders with your forehead pressed to their temple, half-crying with relief while they keep {slot:speech|murmuring|whispering|talking|pouring} nonsense praise into your hair. Before you catch your breath, you drag them up beside you on the wide lip of the sink, tugging their sweats down until you can wrap your slick hand around them—thumbing the wet tip while you kiss them {slot:rhythm|slow and lazy|warm and deep|hot and messy|fast and breathless}, sharing the taste of you until Eli bucks into your fist with a shaky {slot:sound|sigh|laugh|groan|cry} that turns into a long, shuddering groan against your neck.",
      },
      {
        phase: "land",
        sense: "damp washcloths, skylight rain, unmatched socks",
        craft: "Returning to the stove in unmatched socks closes the domestic circle without flattening the afterglow.",
        text: "Eli fetches two damp washcloths from the utility drawer, wipes your thighs clean with {slot:closeness|quiet care|easy grace|absurd tenderness|shameless devotion}, and drops their forehead against your collarbone while the rain beats silver across the skylight. Five minutes later you turn the stove back on in nothing but two unmatched socks and the same borrowed sweater.",
      },
    ],
    keeps: [
      "where all the drawers stick",
      "polite fiction",
      "specific education",
      "unmatched socks",
    ],
    edition: {
      tease: "“Taste,” Eli says with an olive at your {slot:touch|mouth}, grinning against your skin: dinner was a polite fiction twenty minutes ago.",
      couplePrompt: "Tonight: pause halfway through a mundane chore and refuse to explain why you’re grinning until the other person guesses.",
      circleNote: "Craft lens: laughter mid-climax dissolves stiffness fast—notice how humor raises stakes by making both characters dangerously unguarded.",
    },
    linger: [
      {
        ask: "Why does laughter make it hotter?",
        say: "Because nobody is performing invulnerability. If you can grin mid-sentence and still fall apart thirty seconds later, the room is actually safe.",
        shift: "no performance; just safe enough to laugh and fall apart",
      },
      {
        ask: "Who turns the burner back on?",
        say: "Whichever one remembers first—and even then, dinner is going to be twenty minutes late and nobody cares.",
        shift: "the garlic is still on the board; dinner can wait",
      },
      {
        ask: "Take the kitchen counter again.",
        say: "Go back to the olive at your bottom lip. Don’t rush past the part where they smile against your mouth.",
        shift: "back to the olive. stay inside the grin",
        again: true,
      },
    ],
  },
  {
    slug: "dossier",
    title: "Clause four",
    register: "sharp",
    audience: "For readers who want negotiated authority, crisp protocol, and precise psychological edge.",
    since: "2026-11-17",
    cadence: { baseMs: 3200, jitterMs: 850 },
    gradient: { tempo: 26, pressure: 70, voice: 74, structure: 94, warmth: 24, edge: 92 },
    kicker: "brass desk lamp, fountain pen, three rules spoken before touching",
    summary: "Every Tuesday she drafts the terms on heavy cream cardstock. Tonight you asked her to underline clause four twice.",
    pairing: "Dr. Vale (she/her) · you, who signed the margin",
    tags: ["structured protocol", "praise and edge", "kneeling", "spoken terms", "controlled pace", "clear safeword"],
    critique: {
      engine: "Articulate syntax forced inside peak arousal: every consent rule and edge pause doubles as psychological charge.",
      risk: "Protocol erotica turns brittle or theatrical when rules read like costume instead of genuine mutual negotiation.",
      test: "Check the four climbs in paragraphs 5–6: does each pause raise specificity rather than repeating the same beat?",
      contrast: {
        slug: "dispatch",
        note: "Mile marker 47 strips every rule away for speed; Clause four shows how tight structure can make the floor drop even further.",
      },
    },
    body: [
      {
        phase: "arrive",
        sense: "green banker's lamp, wool rug, cream card",
        craft: "Posture ('hands open palms-up') puts the negotiated frame into the reader's body before a single line is spoken.",
        text: "The study holds one warm cone of light from the green glass banker’s lamp; everything outside it is bookshelves and quiet street noise three floors down. Dr. Vale sits in the leather wingback with a fountain pen capped beside a single index card. You kneel on the folded wool rug to the left of her knee, posture {slot:stance|open|still|composed|straight}, hands open palms-up on your thighs because that was clause one.",
      },
      {
        phase: "hinge",
        sense: "dry knuckles, face-down brass timer",
        craft: "Placing the color check and clause four inside the same breath makes consent the actual engine of the scene.",
        text: "“Color check first,” she says, voice calm and exact. “{slot:checkWord|Ready|Clear|Steady|Green},” you answer without shifting. She sets a brass kitchen timer face-down on the desk blotter so only she sees the dial, then reaches down to tilt your chin up with two dry knuckles. “Clause four,” she reads {slot:rule|quietly|smoothly|coolly|precisely}. “You do not touch yourself, and you do not come without naming the exact sensation that would push you over.”",
        beat: {
          kind: "sharpen",
          label: "Read the fine print",
          alt: "“If you lose words,” she adds, {slot:touch|fingertip|thumb|knuckle|pen} stroking once across your lower lip, “we drop back down to stillness for sixty seconds and start over. Clear?”",
        },
      },
      {
        phase: "notice",
        sense: "unbuttoned collar, cool bare palm",
        craft: "Deliberately avoiding the collarbone while unbuttoning builds charge through withheld proximity.",
        text: "“Yes, {slot:honorific|ma’am|doctor|sir|mistress}.” Your pulse kicks clean into your throat. She leans forward and unbuttons your collar one notch at a time, taking {slot:speed|infuriating|deliberate|measured|brisk} care not to brush your collarbone until the shirt hangs open. Then her bare hand slides down your ribcage—{slot:grip|light|firm|heavy|unyielding}, cool, unhurried—stopping flush over your navel until your stomach flattens under the pressure.",
      },
      {
        phase: "build",
        sense: "leather ottoman, dry fingertips, quiet praise",
        craft: "Contrasting tailored composure with physical wetness sharpens the scene's cool-versus-heat axis.",
        text: "She stands, guides you {slot:order|gently|cleanly|firmly|strictly} onto the low ottoman with your thighs parted over the leather edge, and kneels in front of you in tailored slacks without once breaking composure. Her first touch between your legs is dry fingertips framing you cleanly, testing how wet you already are before she lets out a {slot:praise|quiet|low|candid|blunt}, approving breath. “Good. You kept your head all week.”",
      },
      {
        phase: "brink",
        sense: "hovering breath, inner-thigh hold, named edge",
        craft: "Requiring plain English right at the shelf creates somatic friction between language and reflex.",
        text: "When she puts her mouth on you, the control is terrifyingly precise: flat broad strokes until your hips lift off the leather, then {slot:pause|a brief catch|a sharp beat|an immediate pause|a long, cruel stop}—just her warm breath hovering an inch away while her fingers {slot:hold|rest on|press into|grip|pin} your inner thighs to hold you still. “Name it,” she {slot:speech|whispers|says softly|tells you|orders}. “Your tongue at the top edge,” you manage, voice thin. She rewards the precision immediately: two thick, steady passes right there until your knees shake, followed by two fingers sinking deep and stroking smoothly against the front wall.",
        beat: {
          kind: "linger",
          label: "Hold the edge",
          alt: "Twice more she brings you right up to the shelf—letting heat flood behind your eyelids—and stops dead the instant your heels dig into the rug, making you articulate every millimeter before she resumes.",
        },
      },
      {
        phase: "crest",
        sense: "exact rhythm, steady low praise, white knuckles",
        craft: "Honoring the exact named sensation proves authority is trustworthy—release lands hard because the terms held.",
        text: "On the {slot:climb|second|third|fourth|fifth} climb you barely hold syntax together: “Your thumb circling while your fingers stay still—please, {slot:honorific|ma’am|doctor|sir|mistress}, that’s it.” She doesn’t hesitate. She holds the {slot:paceWord|slow|exact|driving|relentless} rhythm she promised, speaking {slot:gaze|cool, clipped|steady low|warm, close|soft, tender} praise against your hipbone until you break violently, arching off the ottoman with both hands white-knuckled on its sides while she anchors you cleanly through the crest.",
      },
      {
        phase: "land",
        sense: "soft timer ring, cashmere, mineral water, wet ink",
        craft: "Initialing the index card closes the ritual in the exact material grammar that opened it.",
        text: "When the timer rings softly from the blotter three minutes later, you are wrapped in her cashmere cardigan on the rug, sipping {slot:aftertaste|cold mineral water|warm tea|spiced cider|honeyed chamomile} from a heavy tumbler while she initials the index card in wet black ink and drops it into the cedar box between you.",
      },
    ],
    keeps: [
      "hands open palms-up",
      "timer face-down",
      "kept your head all week",
      "in wet black ink",
    ],
    edition: {
      tease: "“You do not come,” she reads from clause four, “without naming the exact sensation that pushes you over.” Answer cleanly—{slot:honorific|ma’am} is listening.",
      couplePrompt: "Tonight: write three short rules on a scrap of paper before undressing, and require plain spoken syntax right at the brink.",
      circleNote: "Craft lens: forcing articulate speech inside peak arousal creates instant dramatic friction—test what happens when consent rules double as dirty talk.",
    },
    linger: [
      {
        ask: "Why write three lines down beforehand?",
        say: "Because ambiguity is sloppy. When the boundary is inked in daylight, nobody has to guess how far the floor can drop.",
        shift: "ambiguity is sloppy; ink in daylight sets the floor free",
      },
      {
        ask: "Was stopping hardest, or naming it?",
        say: "Naming it. Having to use clean English right when your body wants only vowels.",
        shift: "clean English required at the exact moment you only want vowels",
      },
      {
        ask: "Go back to clause one.",
        say: "Sit straight on the wool rug. Wait for the fountain pen cap to click before moving a finger.",
        shift: "back on the rug. wait for the fountain pen cap to click",
        again: true,
      },
    ],
  },
];
