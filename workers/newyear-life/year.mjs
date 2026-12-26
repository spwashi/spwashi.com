// The words on newyear.life, one place to read and change them.
//
// Every wish starts with "May" and names no object, so it fits whoever gets it.
// The parts under it are concrete, and in the same order every month: something
// to notice, to tend, to share, to write, and who else is starting a year. `practice` is the month's habit in a few words, and `look`
// asks after it when the year is over. Gardens here are Chicago gardens.
// carry.mjs prints the pages from this file; after a change, run it.
import { gained, lightOn, sayLight } from './light.mjs';

export const YEAR = 2027;
export const CHECKED = '2026-12-25';
const gain = (month) => Math.abs(gained(YEAR, month));

export const MONTHS = [
  {
    slug: 'january', name: 'January', practice: 'Finish one thing', ground: 'nacre',
    wish: 'May one small thing be finished, and a larger one begin.',
    notice: `The light is already coming back. In Chicago, January 31 has ${gain(1)} more minutes of it than January 1.`,
    tend: 'Test last year’s seeds before you buy more. Roll ten in a damp paper towel, keep it warm, and count what sprouts.',
    sill: 'Stand the white ends of green onions in an inch of water. Change it every day or two. New tops come within a week.',
    share: 'Make a pot of soup that’s too big, and knock on one door.',
    write: 'What are you keeping from last year?',
    look: 'What did you finish?',
    day: { name: 'Yennayer', text: 'The Amazigh new year opens the farming year across North Africa, on January 12 in Algeria and January 14 in Morocco. Many families cook couscous with seven vegetables, for what the ground gave.' },
    sources: [
      ['Yennayer', 'https://www.africanews.com/2025/01/14/yennayer-3000-year-old-amazigh-new-year-celebration/'],
      ['Testing old seed', 'https://site.extension.uga.edu/camdenanr/2022/01/seed-saving-basics/'],
      ['Regrowing scallions', 'https://www.americastestkitchen.com/how-tos/6547-scallions-that-keep-growing'],
    ],
  },
  {
    slug: 'february', name: 'February', practice: 'Wait well', ground: 'soil-threads',
    wish: 'May the waiting do its work.',
    notice: `Chicago gains ${gain(2)} minutes of daylight this month. The buds on the bare trees were made last summer, and they’ve been waiting since.`,
    tend: 'Sow onion seed indoors. It needs ten to twelve weeks before it goes in the ground.',
    sill: 'Cut a forsythia branch and stand it in water. It flowers inside while it’s still winter outside.',
    share: 'Make dumplings with people. Invite them for the folding as much as the eating.',
    write: 'What is growing that nobody can see yet?',
    look: 'What did you wait for?',
    day: { name: 'The lunar new year', text: 'In 2027 the new moon comes at four minutes to midnight in Beijing, so the year turns on February 6 in China and February 7 in Korea. People travel home for it by the hundreds of millions. The biggest trip anyone makes all year is to dinner.' },
    sources: [
      ['The journey home', 'https://focus.cbbc.org/what-is-chunyun-and-why-is-it-the-worlds-largest-annual-human-migration/'],
      ['Seollal dates', 'https://publicholidays.co.kr/seollal/'],
      ['Onions from seed', 'https://blog-fruit-vegetable-ipm.extension.umn.edu/2021/03/2021-considerations-optimizing-onions.html'],
      ['Branches indoors', 'https://extension.illinois.edu/news-releases/start-spring-early-forcing-branches-bloom-indoors'],
    ],
  },
  {
    slug: 'march', name: 'March', practice: 'Open it', ground: 'amber-syrup',
    wish: 'May what you folded away still be warm.',
    notice: 'On March 20 day and night are close to equal everywhere on earth. Nights freeze, days thaw, and sap rises in the maples.',
    tend: 'Start tomato seed indoors, six to eight weeks before your last frost.',
    sill: 'Sprout wheat or lentils in a shallow dish of damp paper, the way they grow for a Nowruz table. They’re for looking at.',
    share: 'It takes about forty gallons of sap to make one gallon of maple syrup. Put some on pancakes for people you like.',
    write: 'What can you open now that you couldn’t in winter?',
    look: 'What opened?',
    day: { name: 'Nowruz', text: 'It begins with the spring equinox. First the house is cleaned from top to bottom, which in Persian is called shaking the house. Then families visit. More than 300 million people keep it.' },
    sources: [
      ['Nowruz', 'https://www.un.org/en/observances/international-nowruz-day'],
      ['How it’s kept', 'https://www.nationalgeographic.com/travel/article/how-different-countries-celebrate-nowruz-persian-new-year'],
      ['Tomatoes from seed', 'https://extension.illinois.edu/blogs/rhonda-ferrees-ilriverhort/2017-01-20-starting-seeds-indoors'],
      ['Maple syrup', 'https://extension.psu.edu/maple-syrup-production'],
    ],
  },
  {
    slug: 'april', name: 'April', practice: 'Make room', ground: 'cell-rain',
    wish: 'May there be room for what is coming.',
    notice: 'The smell of rain on dry ground has a name, petrichor. Two scientists in Australia gave it one in 1964.',
    tend: 'Peas, spinach and radishes go straight into cool soil. A radish is ready in about a month.',
    sill: 'Sow lettuce in a wide bowl. Cut the outer leaves and it keeps growing.',
    share: 'Take your first radishes to somebody, with butter and salt.',
    write: 'What are you making room for?',
    look: 'What did you make room for?',
    day: { name: 'Songkran', text: 'Thailand turns the year from April 13 to 15. Younger people pour water over the hands of their elders, and then over nearly everybody.' },
    sources: [
      ['Songkran', 'https://ich.unesco.org/en/RL/songkran-in-thailand-traditional-thai-new-year-festival-01719'],
      ['Petrichor', 'https://www.csiro.au/en/news/all/articles/2015/march/the-smell-of-rain-how-our-scientists-invented-a-new-word'],
      ['When to plant', 'https://extension.illinois.edu/gardening/when-plant'],
    ],
  },
  {
    slug: 'may', name: 'May', practice: 'Carry one end', ground: 'leaf-skin',
    wish: 'May no weight be yours alone.',
    notice: 'Pick one tree. Its leaves open over about two weeks, and you can watch the whole thing from a window.',
    tend: 'Plant tomatoes, peppers and basil after your last frost. Around Chicago, gardeners count on May 15.',
    sill: 'Stand a stem of basil in water. In two weeks it has roots, and then it’s a second plant to give away.',
    share: 'When someone nearby is moving, bring lunch. They can’t find the plates.',
    write: 'What did a place you left give you?',
    look: 'What did you carry, and who had the other end?',
    day: { kind: 'A day everyone moved', name: 'Moving Day', text: 'Through most of the 1800s, leases in New York ended on May 1 at nine in the morning, and the city changed houses all at once. Chicago did it too. Everybody on the street was carrying something.', link: ['/between/', 'Between places'] },
    sources: [
      ['Moving Day in New York', 'https://en.wikipedia.org/wiki/Moving_Day_(New_York_City)'],
      ['Moving Days in Chicago', 'https://encyclopedia.chicagohistory.org/pages/852.html'],
      ['Last frost', 'https://www.chicagobotanic.org/plantinfo/starting_tomatoes_indoors'],
    ],
  },
  {
    slug: 'june', name: 'June', practice: 'Gather', ground: 'honeycomb',
    wish: 'May the light be long and the company good.',
    notice: `The longest day is June 21: ${sayLight(lightOn(YEAR, 6, 21).minutes)} of light in Chicago. It comes whether or not you finished anything.`,
    tend: 'Once the soil is warm, lay two to four inches of straw or chopped leaves around the tomatoes. The ground stays damp and you weed less.',
    sill: 'Give mint a pot of its own. It takes over any pot it shares.',
    share: 'Carry the table outside on the longest evening. Use every chair, including the bad ones.',
    write: 'What does a good evening have in it?',
    look: 'Who came?',
    day: { name: 'Matariki', text: 'In 2027 Aotearoa New Zealand keeps it on June 25, when a cluster of stars comes back to the dawn sky. The names of people who died that year are called out. Food is cooked so its steam rises to the stars, and then everybody eats.' },
    sources: [
      ['Matariki dates', 'https://www.mbie.govt.nz/assets/matariki-dates-2022-to-2052-matariki-advisory-group.pdf'],
      ['The ceremony', 'https://www.tepapa.govt.nz/discover-collections/read-watch-play/matariki-maori-new-year/what-is-a-hautapu'],
      ['Mulch', 'https://yardandgarden.extension.iastate.edu/faq/what-mulches-work-well-weed-suppression-vegetable-garden'],
    ],
  },
  {
    slug: 'july', name: 'July', practice: 'Knock', ground: 'cicada-wing',
    wish: 'May someone answer.',
    notice: 'The hottest weeks come after the longest day. The ground and the lake take that long to warm.',
    tend: 'Pull garlic when its lower leaves turn brown. Keep the biggest cloves to plant in October.',
    sill: 'Water pots in the morning. If the leaves curl by noon, move them back from the glass.',
    share: 'In the hottest week, take something cold to a neighbor who lives alone, and stay ten minutes.',
    write: 'Who would you like to hear knocking?',
    look: 'Whose door did you knock on?',
    day: { name: 'Green Corn', text: 'The Muscogee new year comes when the first corn is ripe. The old fire is put out, one new fire is lit, and every house takes its flame from that. Nearly every wrong from the year before is forgiven.', link: ['/between/#fire', 'A fire that was carried'] },
    sources: [
      ['The Green Corn Ceremony', 'https://encyclopediaofalabama.org/article/green-corn-ceremony/'],
      ['A Muscogee telling', 'https://www.pbs.org/video/how-the-indigenous-green-corn-ceremony-is-a-matter-of-collec-71g6t8'],
      ['Garlic', 'https://extension.illinois.edu/herbs/garlic'],
    ],
  },
  {
    slug: 'august', name: 'August', practice: 'Give some away', ground: 'corn-husk',
    wish: 'May there be plenty, and may it travel.',
    notice: 'Count a cricket’s chirps for fourteen seconds and add forty. That’s roughly the temperature in Fahrenheit.',
    tend: 'Save seed from your best tomato, unless it’s a hybrid. Keep the seeds in a jar of water and stir twice a day. In about five days they sink. Rinse them and dry them on paper.',
    sill: 'Tie herbs in a small bunch and hang them upside down. They’re dry in a couple of weeks.',
    share: 'August 8 is the day for leaving zucchini on a neighbor’s porch. A man in Pennsylvania made it up, and it works.',
    write: 'What do you have enough of?',
    look: 'What did you give away?',
    day: { name: 'Navroz', text: 'The Parsi year ends with Pateti, a day for looking back and asking forgiveness. Navroz, the new year, comes the next morning: August 15 in 2027.' },
    sources: [
      ['Pateti', 'https://pluralism.org/pateti'],
      ['Saving tomato seed', 'https://extension.umn.edu/planting-and-growing-guides/saving-vegetable-seeds'],
      ['The zucchini holiday', 'https://almanac.com/zucchini-fertility-spawns-annual-holiday'],
      ['Crickets', 'https://www.almanac.com/cricket-chirps-temperature-thermometer'],
    ],
  },
  {
    slug: 'september', name: 'September', practice: 'Welcome', ground: 'wing-scales',
    wish: 'May you be expected when you arrive.',
    notice: 'The monarchs flying over now are going to mountains in Mexico that none of them has seen.',
    tend: 'Leave the asters and goldenrod standing. They feed whatever is passing through.',
    sill: 'Bring basil inside before the nights fall below fifty degrees.',
    share: 'Somebody near you is new this month. Tell them where the good groceries are.',
    write: 'When did a place start to feel like yours?',
    look: 'Who made you welcome?',
    day: { name: 'Enkutatash', text: 'Ethiopia’s new year is September 12 in 2027, as the rains end and yellow adey abeba cover the hills. Girls go door to door with the flowers, singing.' },
    sources: [
      ['Enkutatash', 'https://theculturetrip.com/africa/ethiopia/articles/how-to-celebrate-the-ethiopian-new-year'],
      ['Monarchs', 'https://www.fs.usda.gov/wildflowers/pollinators/Monarch_Butterfly/migration/'],
    ],
  },
  {
    slug: 'october', name: 'October', practice: 'Put some by', ground: 'oak-gall',
    wish: 'May what you keep, keep you.',
    notice: 'The yellow was in the leaf all summer. The green goes first, and then you can see it.',
    tend: 'Plant garlic after the first hard frost, two or three inches down, pointed end up. One clove is a whole bulb by July.',
    sill: 'Push a clove of garlic into a pot of soil. The green shoots are good on eggs.',
    share: 'Leave a light on, and a bowl by the door.',
    write: 'What was there all along?',
    look: 'What did you put by?',
    day: { name: 'Rosh Hashanah', text: 'In 2027 it begins at sunset on October 1. Apples are dipped in honey, for a sweet year. On October 29 the lamps are lit for Diwali, and in Gujarat the new year follows it.' },
    sources: [
      ['Rosh Hashanah', 'https://www.hebcal.com/holidays/rosh-hashana-2027'],
      ['Diwali', 'https://www.drikpanchang.com/hindu-festivals/diwali/diwali.html'],
      ['Garlic', 'https://extension.illinois.edu/herbs/garlic'],
      ['Yellow leaves', 'https://hort.extension.wisc.edu/articles/leaf-color-change-autumn/'],
    ],
  },
  {
    slug: 'november', name: 'November', practice: 'Add a chair', ground: 'mycelium-board',
    wish: 'May there be one more place than you counted.',
    notice: 'The leaves are down and the nests show. Now you know who your neighbors were all summer.',
    tend: 'Leave fallen leaves under the shrubs and dead stems standing. Bees and moths are spending the winter in them.',
    sill: 'Set paperwhite bulbs on pebbles with the water just below them. They flower in four to six weeks.',
    share: 'Set one more place than you have guests, then find the guest.',
    write: 'Who made this year possible, and have you told them?',
    look: 'Who took the extra chair?',
    day: { name: 'Makahiki', text: 'In Hawaiʻi the season begins when the Pleiades rise at sunset. For four months work gave way to games, dancing and feasts, and war was forbidden.' },
    sources: [
      ['Makahiki', 'https://www.nps.gov/hale/learn/historyculture/makahiki.htm'],
      ['Stems for bees', 'https://content.ces.ncsu.edu/garden-cleanup-for-pollinators-trim-perennial-stems-in-their-first-winter'],
      ['Paperwhites', 'https://extension.missouri.edu/news/paperwhites-just-add-water-for-instant-spring'],
    ],
  },
  {
    slug: 'december', name: 'December', practice: 'Let it go', ground: 'living-cells',
    wish: 'May what is over be over, and what is good come with you.',
    notice: 'Chicago’s earliest sunset comes around December 8. By the shortest day, the evenings have been getting longer for two weeks.',
    tend: 'Draw a map of what grew where. Next year the tomatoes go somewhere else.',
    sill: 'Give each houseplant a quarter turn. It has been leaning toward the window all month.',
    share: 'Call one person before the year ends.',
    write: 'What did you finish, and what can you put down?',
    look: 'What did you let go?',
    day: { kind: 'How one year ends', name: 'Toshikoshi soba', text: 'On December 31 people in Japan eat long buckwheat noodles before midnight. The noodles break easily, so the year’s bad luck breaks off with them.' },
    sources: [
      ['Year-crossing noodles', 'https://www.tokyoweekender.com/art_and_culture/japanese-culture/new-years-eve-in-japan-means-toshikoshi-soba/'],
      ['The earliest sunset', 'https://www.nbcchicago.com/weather/winter-solstice-2026-when-is-the-shortest-day-of-the-year-and-when-will-sunsets-get-later/4025749/'],
    ],
  },
];

/** New years that begin in 2027, in the order they come. A third part is the month whose page tells it. */
export const NEW_YEARS = [
  ['January 1', 'The year on the wall calendar', ''],
  ['January 12', 'Yennayer, in Amazigh North Africa', 'january'],
  ['February 6', 'The lunar new year', 'february'],
  ['March 20', 'Nowruz, at the spring equinox', 'march'],
  ['April 13', 'Songkran, in Thailand', 'april'],
  ['June 6', 'The Islamic new year, 1449, once the new moon is seen', ''],
  ['June 25', 'Matariki, in Aotearoa New Zealand', 'june'],
  ['First ripe corn', 'Green Corn, among the Muscogee', 'july'],
  ['August 15', 'Navroz, for Parsis', 'august'],
  ['September 12', 'Enkutatash, in Ethiopia', 'september'],
  ['October 1', 'Rosh Hashanah, from sunset', 'october'],
  ['The day after Diwali', 'The Gujarati new year', 'october'],
  ['When the Pleiades rise at sunset', 'Makahiki, in Hawaiʻi', 'november'],
];

export const REASONS = [
  {
    id: 'day', title: 'To notice a day',
    lines: [
      'Eighty springs is a long life.',
      'The equinox can’t be cancelled, and nobody can move you away from it.',
      'You can look forward to anything with a date on it.',
      'A holiday is a day a group agrees to notice. Two people are a group.',
    ],
    door: ['/year/', 'See the year'],
  },
  {
    id: 'thanks', title: 'To say thank you',
    lines: [
      'Researchers asked people to write thank-you letters. The writers expected them to feel awkward to get. The readers were happier than the writers had guessed.',
      'Late thanks still arrive.',
      'Somebody planted the trees on your street.',
      'At the lunar new year, people drop red envelopes into group chats and chance decides who gets the most. In many chats the luckiest one sends the next.',
    ],
    sources: [
      ['The letters: Undervaluing Gratitude, 2018', 'https://pubmed.ncbi.nlm.nih.gov/29949445/'],
      ['The envelopes: Gift Contagion in Online Groups', 'https://arxiv.org/abs/1906.09698'],
    ],
    door: ['/boon/', 'Pass one on'],
  },
  {
    id: 'journal', title: 'To write it down',
    lines: [
      'You’ll want the ordinary days most. When researchers gave people back things they’d written months before, the plain days pleased them more than they had guessed.',
      'Gardeners write down the date because next year they’ll need it.',
      'Nobody interrupts you on paper.',
      'One line is enough. Three hundred and sixty-five of them is a book.',
    ],
    sources: [['The study: A “Present” for the Future, 2014', 'https://www.psychologicalscience.org/news/releases/rediscovering-our-mundane-moments-brings-us-unexpected-pleasure.html']],
    door: ['/summary/', 'Write the year in twelve lines'],
  },
  {
    id: 'share', title: 'To share the time',
    lines: [
      'In 2023, one in four Americans had eaten every meal of the day before alone, up by half since 2003. People who share more meals rate their lives higher.',
      'A shared meal is a receipt for a year of help.',
      '“Sometime” is not a day. Thursday is a day.',
      'The first time, it’s dinner. The second time, it’s a tradition.',
    ],
    sources: [['World Happiness Report 2025, on sharing meals', 'https://files.worldhappiness.report/WHR25.pdf']],
    door: ['/table/', 'Set a table'],
  },
];

/** For anyone between one home and the next. A wish, and what holds. It names nobody and diagnoses nothing. */
export const BETWEEN = {
  title: 'Between places',
  wish: 'May what you carry be light, and may it be enough.',
  lede: 'For anyone between one home and the next.',
  parts: [
    ['fold', 'The fold', 'A flat sheet of paper falls over. Fold it and it stands.', ['/#card', 'Fold the year']],
    ['carried', 'What comes with you', 'A recipe weighs nothing. Neither does a song, or a day you always kept.', ['/boon/', 'Pass one on']],
    ['meal', 'The first meal', 'A blanket on the floor is a table. May somebody sit down at it with you.', ['/table/', 'Set a table']],
    ['small', 'Something that needs you', 'May something small be glad of the morning. Green onions in a jar of water grow in any room with a window.', null],
    ['date', 'A day to keep', 'Keep one date from before. The equinox comes on March 20 wherever you’re standing.', ['/year/', 'See the year']],
    ['near', 'If someone new lives near you', 'Bring food in a dish they can keep. Say which day you’ll be back, and come back. Let them bring something too.', null],
  ],
  fire: ['A fire that was carried', 'In 1836 the Lochapoka, a Muscogee town forced out of Alabama, reached what is now Tulsa. They had carried ashes from their last fires at home, and they lit a new fire there, under an oak. The oak is still standing. The Muscogee Nation gathers at it every year.'],
  sources: [
    ['The Council Oak', 'https://oksenate.gov/education/senate-artwork/creek-council-oak-tree'],
    ['The yearly ceremony', 'https://www.kosu.org/arts-culture/2016-10-18/were-still-here-creek-nation-council-oak-ceremony'],
  ],
};

export const BOON = {
  title: 'Pass one on',
  lede: 'Something reached you. Wish something onward.',
  note: 'Everything you write is in the link and nowhere else, so anyone who has the link can read it. The rings count the people it has come through, one ring each.',
};
export const TABLE = {
  title: 'Set a table',
  lede: 'Pick a dish, a day and a question. Send the link.',
  note: 'Everything you write is in the link and nowhere else. Send the address separately: anyone with the link can read it.',
};
export const SUMMARY = {
  title: 'The year in twelve lines',
  lede: 'One line for each month. A year is easier to look at when it’s short.',
  note: 'Your lines are kept in this page’s address, after the #, and nowhere else. Bookmark the page to come back to them.',
};
