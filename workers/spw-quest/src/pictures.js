// Pictures to read: a picture, a line about it, and the parts of the line to be
// found in it. Each picture is read twice, by two who stand somewhere else, so
// the two lines can be compared where they part.
//
// A line is written here in rows, one to a brace, the way it breaks on the
// page. A word in backticks can be pressed: it names its place in the picture,
// or carries it after a colon (`until_dry:wet`), or several (`one_table:left+right`).
// A word that opens with ? has no place, because it is not in the picture yet:
// everything dims, and the picture says so.
//
// Places are polygons in hundredths of the picture's width and height. They are
// plain shapes on purpose: a place is pointed at, not traced.
//
// It works before any script does. Every part is a radio button, so arrows walk
// the line, and :has() lights the place. Only the picture in hand is fetched.
// The script keeps the address in step (?picture=heron), so one can be linked.
import { PEER_BRACES, PEER_SIGILS } from "../../lib/peer-kit.js";

/** A round place, as a polygon with `n` corners, the first at the top. */
const ring = (cx, cy, rx, ry, n = 12) => Array.from({ length: n }, (_, i) => {
  const turn = (i / n) * Math.PI * 2;
  return `${(cx + Math.sin(turn) * rx).toFixed(1)} ${(cy - Math.cos(turn) * ry).toFixed(1)}`;
}).join(" ");
const okra = (cx, cy, rx, ry) => ring(cx, cy, rx * 1.12, ry * 1.12, 5);

export const PICTURES = Object.freeze([
  {
    id: "dragon", size: [1320, 740],
    shows: "A green dragon leans its nose and one arm on a wall while the plaster dries, and reads a newspaper. On the scaffold two squirrels spread more plaster with spoons.",
    places: {
      wall: ["0 0 38.8 0 38.8 100 0 100"],
      dragon: ["38.7 29.5 40 24 42.5 20.3 45 20.5 50 22 55.5 23 57 21 60 21 64 23.5 67 28.5 73.2 31.5 73.2 41 69 42 72.7 51 73.5 58 76 72 75 56 76.5 50.8 79 52 85 62 90 73 94.3 90 95.5 100 48 100 50 89 45 86 46.5 72.5 43 58.5 40.5 46 37 38 39.5 36"],
      arm: ["36.8 36.8 39 30 40.3 31.5 44 44 48 57.3 43 58 40.8 48 39 40 37 38.5"],
      newspaper: ["43 58 45.5 57.2 53 62.3 65 54.5 63.5 85.3 54.3 90.6 44.9 86 46.6 72.5"],
      glasses: ["50.2 21 51.5 19 54 20 55.5 23.5 58 30 56.5 30.8 52.5 28.8 51.3 24.5"],
      eye: [ring(61.5, 30.7, 2.7, 4.6, 10)],
      wet: ["12.6 22 16 14 27 9 38.7 6 38.7 77 33 77 30 72 29 58 24 57 12.6 50"],
      squirrels: ["4.4 37 7.5 35.8 11 36.6 13.5 37 17 33 18.9 32.3 18.7 36.7 14 42.6 12 48.8 5.8 48.8 4.5 44", "17.3 40.4 20 39.8 21.8 34.3 24.6 34.2 25.6 29.5 26 27.8 27.5 28 27.4 33.5 26 41 25.2 48.7 19.4 48.8 17.6 45"],
      faces: [ring(11.7, 38.6, 2, 3.2, 8), ring(23.6, 36.6, 2, 3.2, 8)],
      spoons: ["12.2 41.5 15.6 35 16.3 32.6 18.8 32.4 18.6 36 16.6 38 13 43", "25 40.6 25.5 35 25.6 29 26.8 27.7 27.7 29.5 27.1 34 26.1 41"],
      pail: ["6.1 43.4 9.5 43.4 9 49.2 6.7 49.2"],
      ladder: ["20.7 78.6 23.1 49.7 26.3 49.7 23.3 78.6", "38.9 69 41.5 69 45 100 42 100"],
    },
    readings: [
      { by: "the dragon", rows: ["`dragon`@`wall`", "[`patient:eye`]", "{`arm`, `newspaper`, `glasses`}", "(`until_dry:wet`)"] },
      { by: "the squirrels", rows: ["`squirrels`@`wall`", "[`busy:faces`]", "{`spoons`, `pail`, `ladder`}", "(`until_dry:wet`)"] },
    ],
  },
  {
    id: "raven", size: [1320, 880],
    shows: "A raven at a street stall considers one blue button. On the cloth: a red mitten, a magnifying lens, a bottle cap, a bowl of buttons, half an eggshell and an iron key.",
    places: {
      table: ["13 46 24.5 41.5 50 56 85.5 73 73 82 70 100 13 100"],
      street: ["25 0 64 0 66 13 58 15 54 20.5 46 27 43 35.5 58.5 34.5 62 46.5 60 51 64 58 73 65 50 54 40 47.5 25 40.5"],
      mitten: ["13.3 76.5 16 71.5 20 64.5 24.5 60.8 30 60.5 33.7 65 33.4 71 28.3 75.5 28 81.5 21.5 86.4 14 80.5"],
      lens: [ring(38.8, 58.5, 6.1, 7.4)],
      cap: [ring(43.9, 68.5, 3.2, 4.2, 8)],
      buttons: ["28 83 29.8 77 35.5 73.6 41.5 75.6 44.9 82 44.1 90 41 97 36 98.9 31 97 28.2 90"],
      eggshell: ["50.2 73 52.5 66.8 57.5 64.8 61.6 67.5 62.8 74 60.6 81.5 55.5 84.4 51.6 80.5"],
      key: ["58.7 94.5 62.4 87.5 65.6 81 65.7 76.8 68 74.5 71.1 76.4 70.4 80.2 67.4 81.4 64.1 88.5 64.7 93.6 61 96.8"],
      tags: ["33.2 50.9 34.9 48.3 37.7 49.6 36.9 52.2 34.2 52.8", "48.8 59.7 49.9 57.3 54.9 58.6 53.4 63.3 48.8 61.5", "65.8 70.2 67.2 65.7 72.7 68.3 71.5 73.1"],
      raven: ["43.3 35 45.5 27.5 50 22.5 55.5 20.5 58.5 15.5 64 13.8 71.5 17 78 23 85.6 29.5 85.6 72.5 80 75 75 71 74 66 66 60 62 54 60 48.5 64.5 48 61.5 37.5 58.5 34 52 33.4"],
      button: [ring(62, 50.3, 2.1, 3.3, 8)],
      eye: [ring(60.8, 24, 2.1, 3.2, 8)],
    },
    readings: [
      { by: "the stall", rows: ["`stall:table`", "(`market_day:street`)", "{`mitten`, `lens`, `cap`, `buttons`, `eggshell`, `key`}", "<`fair_trade:tags`>"] },
      { by: "the raven", rows: ["`raven`@`button`", "[`considering:eye`]", "(`market_day:street`)"] },
    ],
  },
  {
    id: "machine", size: [1320, 880],
    shows: "A shed window, and a machine that goes round in one loop: an iron wheel turns a snail shell, a spoon tips white powder into a glowing jar, a red lily opens, and its string runs back. By the flowerpot a small live snail has stopped to look.",
    places: {
      machine: ["45 6.4 52.7 9 59 17 62.7 29 63 37.5 65.7 37.5 66.7 52 69.3 56 74 60 78.7 58.5 81.3 63.5 81 69 82.5 74.5 82.4 90.8 80.5 93.4 73.6 93.4 71.9 90.5 71.9 74.5 73.3 69 76 66.5 70 64 69.7 87 58.7 87 58.7 80 53 80 48.7 87 42.7 87 35 79 34.7 64 29.7 54.8 25.9 43 24.3 30 29.3 17.5 36.3 9"],
      wheel: [ring(44.2, 36, 18.8, 29.8, 14)],
      shell: ["41 64 42.5 56.5 46 52.6 51 51 56 53.3 60 58.3 62.6 66 61 72.7 57.5 77.7 53 79.7 47 78.5 42.8 73.5"],
      spoon: ["64.7 54 67 52 68.8 54 70 57 74 60.2 76.2 58.4 78.3 58.8 81.3 63.4 79 66.4 76 66.8 72 64.2 69 61 65.2 60.8"],
      jar: ["73.2 70 73.5 68.3 80.9 68.3 81.1 71.5 82.4 75 82.3 90.5 80.5 93.3 73.5 93.3 71.9 90.5 71.9 75"],
      lily: ["71.6 27 74.4 23.5 74.9 15.3 77.5 21.8 80 17.4 81.4 21.8 85 21.7 88.8 23.4 88.4 28.3 86.7 29.5 88 36.5 86 39.3 82.4 37 79.8 44.9 77 42 76 38.3 73 42.4 71.4 38.5 73.3 33.5"],
      string: ["56.2 52.6 66 46.2 76 36.2 77 38 66.8 48.7 57 54.8", "35.4 45 36.9 45 42.8 57 41.7 58.8"],
      window: ["30.5 0 100 0 100 70 63 70 62.9 28 57 12 45 6.5 34 12 30.5 20"],
      snail: ["84.8 88 86.8 84.3 92 83.7 94.5 86.2 97 81 98.4 82.3 96.7 88 94.6 91.7 88 94 85.3 93.2"],
      stripes: ["52 51 56 53.3 60 58.3 62.6 66 61 72.7 57.5 77.7 53 79.7 55.7 72 55.9 66 54 58.5"],
      spiral: [ring(49.8, 67.4, 4.7, 8.2, 12)],
    },
    readings: [
      { by: "the machine", rows: ["`machine`", "(`shed:window`)", "{`wheel` ~> `shell` ~> `spoon` ~> `jar` ~> `lily` ~> `string`}", "<`wheel`>"] },
      { by: "the snail", rows: ["`snail`@`shell`", "(`shed:window`)", "[`?cousin`]", "{`stripes`, `spiral`}"] },
    ],
  },
  {
    id: "okra", size: [1320, 566],
    shows: "Two bowls from above. On the left dark gumbo with rice, shrimp and okra cut into stars. On the right clear sour soup with tomato, pineapple, herbs and the same okra stars.",
    places: {
      stars: [okra(25.4, 24.3, 2.3, 4.7), okra(31, 22.8, 3.1, 7.1), okra(28.5, 33.5, 2.7, 5), okra(39.7, 45, 3, 7.1), okra(39.3, 60.5, 3.3, 7.4), okra(16.7, 53, 2.8, 6.5), okra(27.3, 77.8, 3.3, 6.8), okra(64.6, 30, 2.1, 5.1), okra(72.4, 48, 2.7, 5.9), okra(81, 66.2, 2.8, 6.2)],
      left: [ring(28.3, 49.7, 19.4, 45.2, 20)],
      right: [ring(72.7, 49.4, 19.6, 45.7, 20)],
      rice: [ring(28.3, 50.2, 5.3, 11.6)],
      shrimp: ["16.7 29 18.5 25 21 24.2 23 27 25 33 24.4 41 22.4 39 21.5 34 21 38.8 18.4 38.4 16.9 34.5", "33 33 34 27.8 37 27.2 38.9 32 38.6 38 36 42 32.4 41.3 33.5 38 35.5 36.5", "17.2 65 18.4 60 22.4 55 23 58 20 64 24 66.3 24 71 21.5 76.5 18.4 74.5 17.3 70", "28 67 31 72 32.5 70.5 32 64.3 35 62.5 37.5 68 36.6 75 34.5 79.8 30.5 78.4"],
      roux: [ring(28.3, 49.5, 16, 36.6, 18)],
      tomato: ["72.3 42 73.4 35.5 77 27.3 80 24.8 81.1 30 79.6 37 76 42.8", "61.4 69.8 62.2 62 65.5 54.7 69.5 53.7 71.6 60.5 68.6 66.7 64.5 70.3"],
      pineapple: ["66.5 38.5 68.8 32.2 71 36 71 41.8 68.5 41.3", "79 47 82.3 42.8 83.6 52 82 55.4 79.1 52.8", "60 53 61.5 50.4 63.4 55 60.7 59.4", "74 77.5 75.5 75 77.2 77.5 76.9 82.2 74.3 81.3", "83.9 50.8 86.7 51.8 86.4 57.4 83.9 57.3"],
      herbs: ["68 30 69.5 25.2 72.2 24.2 71.7 31 71.7 36.3 69.2 34.2", "62.8 36 66 34.2 68.2 42 68.5 48.4 63.3 46.8", "71.9 60 75 56.7 78.7 62 78.2 66.3 73.3 65.8", "63.6 78 67.5 68.7 70.6 74 72.6 78 70 83.4 63.8 82.4", "69.6 18 74.8 17 75.2 28.8 72.9 28.8 72.4 23.6 69.8 23.4"],
    },
    readings: [
      { by: "one bowl", rows: ["`okra:stars`", "[`gumbo:left`]", "{`rice`, `shrimp`, `dark_roux:roux`}", "<`one_table:left+right`>"] },
      { by: "the other", rows: ["`okra:stars`", "[`sour_soup:right`]", "{`tomato`, `pineapple`, `herbs`}", "<`one_table:left+right`>"] },
    ],
  },
  {
    id: "tower", size: [1320, 880],
    shows: "A building committee at a garden table: a bee, a termite, a worm in a straw hat and a hummingbird in a larger one, politely disagreeing over a clay model of a tower.",
    places: {
      tower: ["41.7 39.2 43.5 38.8 43.6 33.2 46 32.8 46.3 26.3 49.6 29.8 50.3 47.2 52.8 47.3 53 66.8 41.7 66.8"],
      bee: ["2.8 43.3 12 41.2 19.5 45.5 21 36 23 32.3 28 30.6 34.3 33 35.1 37 33.6 42 32 54 30 66 27.7 73.7 14.2 74 9 81.8 10.4 68 14 55.7 5 54.2"],
      termite: ["34.8 55.8 38.6 55.1 40 60.5 39.1 66.9 35.4 67.9 35.1 61"],
      worm: ["56.5 48.8 59.5 47.1 61.4 50.5 59.8 54.5 59.2 62.1 63 62.8 63.4 66.5 57 67 55 62.5 56.1 55"],
      bird: ["55.2 40.2 62 34.8 72 30.8 77 31.2 85.8 41 80.2 42.5 82.2 50 85.7 62 91.4 79 84 75.3 75.5 74.3 71 60 68.3 47 67.8 41.5"],
      windows: ["42.1 40.6 50 35 50.2 47.8 52.6 48.6 52.7 66 42 66"],
      steps: ["43.4 32.6 50.3 32.6 50.3 36.6 43.4 36.6", "41.4 38.6 43.8 38.6 43.8 42.6 41.4 42.6", "49.9 46.8 53.1 46.8 53.1 51 49.9 51"],
      garden: ["0 78 9 82 28 74 56 77 75 75 100 75 100 100 0 100", "86 11.5 100 11.5 100 52 90 53", "0 18 14 18 12 42 0 46"],
    },
    readings: [
      { by: "the committee", rows: ["`bee`@`tower`", " & `termite`@`tower`", " & `worm`@`tower`", " & `bird`@`tower`"] },
      { by: "the model", rows: ["`tower`", "(`garden`)", "[`still_clay:tower`]", "{`windows`, `steps`, `?doors`}"] },
    ],
  },
  {
    id: "heron", size: [1320, 880],
    shows: "A heron in a brick basement presses a stethoscope to the workbench. Every pipe on the wall hums in its own color, and a red lamp leans in.",
    places: {
      pipes: ["64.5 3.5 68 0 100 0 100 94 96 94 94.8 78 85.5 81 83 60 77 55 70 60 70 47 66 38 68.5 28 64 14", "30 31 35.8 31 35.2 95 29.6 95", "0 3.5 47 0 49 7 47 17 40 20 22 19 0 10"],
      heron: ["30.7 26.6 40 21.3 47.5 18.3 51 15 55.5 15.2 59.2 20 58.9 28 56.2 35.5 54.2 39 55.4 46.5 58.5 43.2 62 44.2 66.2 52 69.5 62 69.9 74 68.7 88 67.6 93.6 61.4 93.6 60 86 57.5 84.5 56.9 93.3 54.9 93.3 53.9 82 51 72 48 60 47 45 47.8 33 52 29.5 47 26 40 26.2"],
      head: ["46 22.5 47.5 18.3 51 15 55.5 15.2 59.2 20 58.9 28 55.5 31.5 51.5 28.6 46.2 25.8"],
      steth: ["54 18.4 56.2 19.4 56 27 52.7 38.5 49.6 45.6 47.9 49 47.2 62 45.2 76 41.7 88 40 92 40.2 95 37 97.3 34.5 95.6 35 92.3 38.4 90.8 43 78 45.1 62 45.8 49 45.4 36 46.2 25.6 48.1 25.6 47.5 38 49.4 41.2 51.3 37.5 53.8 29"],
      lamp: ["9.6 11 13.5 5.7 19 9.8 23.7 17 24.8 22 22.6 27.7 16 32.8 12.6 33.3 10.7 27 10.9 19"],
      beam: ["12.6 33.3 22.6 27.7 24.8 22 44 45 34 50 15.5 72"],
      hum: ["8.7 35 11.9 35 11.9 68 9.2 68", "15.6 42 17.6 42 17.6 51 15.6 51", "23.5 36.2 30.1 36.2 30.1 40.6 23.5 40.6", "31.1 56 33.5 56 33.5 80.7 31.1 80.7", "36.9 66 39.5 66 39.5 82 36.9 82", "72.7 26.7 91.6 26.7 91.6 31.2 72.7 31.2", "93.7 35 96.1 35 96.1 53.7 93.7 53.7", "89.1 51 91.4 51 91.4 65 89.1 65", "69.1 41.5 71.9 41.5 71.9 52.7 69.1 52.7", "80.9 41.5 87.1 41.5 87.1 45 80.9 45", "67.9 12.3 70.7 12.3 70.7 23.7 67.9 23.7", "82.9 59.5 85 59.5 85 67.7 82.9 67.7", "63.7 13 65.8 13 65.8 23.5 63.7 23.5"],
    },
    readings: [
      { by: "the question", rows: ["?[`\"which pipe?\":pipes`]", "{ !`listen:head`{`lamp`, `stethoscope:steth`} }"] },
      { by: "the heron", rows: ["`heron`@`pipes`", "[`listening:head`]", "{`hum`, `?leak`}", "(`lamplight:beam`)"] },
    ],
  },
  {
    id: "crabs", size: [1320, 566],
    shows: "Five hermit crabs line up by size on a pier to trade shells, each stepping up into the next one. At a desk by a brass lamp an otter keeps the ledger, and a second one in knots.",
    places: {
      largest: ["3.3 57 6 44.8 11 37.6 17.5 37 19.5 33.9 21.4 36.8 22.2 47 24.9 53 26 62 26.6 72 26.9 78 24 84 10.8 84 5.7 75 3.9 66"],
      second: ["26 62 28.5 52.7 34 47 39.7 50.2 42.2 62 43.5 66 43.9 73 43.7 83.8 31.4 83.8 29.4 77 26.6 72"],
      middle: ["43.5 66 45.4 55.7 50 50 55.7 56.3 58.7 65 60.1 68.5 61.4 75 61.2 83.8 48.8 83.8 46.4 79 43.9 73"],
      fourth: ["59.9 62 62 50.7 65 48.2 67.2 54.3 71 60 73 74 72.2 83.8 61.9 83.8 61.4 75 60.1 68.5"],
      smallest: ["73 70 75 64.2 78.7 67.3 80 76 79.7 83.8 73.3 83.8 73.3 76"],
      pier: ["0 83.8 100 83.8 100 95.2 0 95.2"],
      otter: ["85.3 44 88 41.7 91.5 43.3 93.7 60 94.5 76 97.7 83.8 88.4 83.8 89.8 66 85.9 63 84.8 52"],
      lamp: ["73.4 36 76.4 24.3 80 22.3 82.1 32 85.4 36.6 81.2 40.2 81.2 50 78.1 52.2 77.7 62.8 75 62.8 75.9 50 75.3 38"],
      ledger: ["80.9 51.8 84.6 50.2 86.8 62.8 83.4 63.3"],
      knots: ["83.3 71 85.5 69.2 87.2 72 87.4 82 85 84.2 83.1 80"],
    },
    readings: [
      { by: "the line", rows: ["%`crabs:largest+second+middle+fourth+smallest`", "(`pier`)", "{`smallest` ~> `middle` ~> `largest`}"] },
      { by: "the otter", rows: ["`otter`@`crabs:largest+second+middle+fourth+smallest`", "[`taking_names:ledger`]", "{`lamp`, `ledger`, `knots`}"] },
    ],
  },
  {
    id: "lake", size: [900, 1125],
    shows: "A bare winter tree on the edge of a lake at dusk. In the water the same tree stands upside down, covered in gold blossom.",
    places: {
      sky: ["0 0 100 0 100 48.6 0 48.6"],
      water: ["0 48.8 100 48.8 100 100 0 100"],
      above: ["48.9 49 48.7 38 40 38 34 34 32.2 28 36 19.7 42 15.2 48.5 13 55 16.7 63 20.7 68 28 66 34 57 37 50.8 37.8 51.2 49"],
      crown: ["48.5 38 40 38 34 34 32.2 28 36 19.7 42 15.2 48.5 13 55 16.7 63 20.7 68 28 66 34 57 37"],
      below: ["49 49.2 51.2 49.2 51.4 60 57 59.2 65 62.7 69.4 71 66.3 77.7 58 82.8 51.6 86.8 46 85.3 38 84.3 35.7 77 31.7 71 32.7 65 39 58.2 45 60.3 49.4 59.8"],
      blossom: ["45 60.3 39 58.2 32.7 65 31.7 71 35.7 77 38 84.3 46 85.3 51.6 86.8 58 82.8 66.3 77.7 69.4 71 65 62.7 57 59.2 51.6 66"],
      ripple: [ring(49.6, 54, 14.2, 2.4, 16)],
    },
    readings: [
      { by: "the tree", rows: ["`tree:above`", "[`bare:crown`]", "(`winter:sky`)", " ~ `tree:below`", "[`gold:blossom`]", "(`spring:water`)"] },
      { by: "the lake", rows: ["`lake:water`@`tree:above`", "[`early:blossom`]", "{`ripple`, `blossom`}"] },
    ],
  },
  {
    id: "bundle", size: [1320, 566],
    shows: "One steaming bundle, opened in four stages from left to right: the string untied, the corn husk, the green leaf, and the leaf folded back from a golden filling.",
    places: {
      string: ["4.6 58.5 8.5 48.2 14 45.7 17 47.2 21.9 56 22.6 66 24.6 74 23.8 86 19 93.8 13 91 1 92.5 .6 90 4 80 5.9 76"],
      husk: ["28.5 57.5 34 53.7 36 47.4 40.5 51.2 44.9 57 44.7 68 45.6 88 43.5 91 28.9 90 28.9 75"],
      leaf: ["51.3 54.5 55.8 49.9 60 51.3 67.6 51.7 69.4 60 69.7 89 67 92.5 51.9 90 51.5 72"],
      open: ["69.8 32 72 38 74 46 79 50.8 92 51.3 91 43 94.7 30.6 95.2 41 98.4 37.6 95.6 50 93.7 62 94.7 90 78 89.8 75.8 85 76.9 69.7 73.5 62.2"],
      gold: ["79 51.7 92.5 52 90.1 63 86.5 72 82.8 65"],
      steam: ["12.8 47 13.4 35 15 19.7 21 18.7 21.7 26 19 45.7", "35.8 48 36.4 30 39 7.7 41.2 10 40.2 33 37.8 48", "84 50 84 35 88 7.7 91.7 7.7 92.2 32 86 50"],
    },
    readings: [
      { by: "in order", rows: ["`bundle:string+husk+leaf+open`", "(`steaming:steam`)", "{`string`; `husk`; `leaf`; `gold`}"] },
      { by: "from outside in", rows: ["`bundle:string+husk+leaf+open`", "(`steaming:steam`)", "{`husk`{`leaf`{`gold`}}}"] },
    ],
  },
  {
    id: "street", size: [1320, 740],
    shows: "A city street in the sun, cut open. Above: trees, parked cars, front doors. Below: roots, worm tunnels, ant gardens and white threads, holding all of it up.",
    places: {
      above: ["0 0 100 0 100 59 0 59"],
      below: ["0 60 100 60 100 100 0 100"],
      trees: ["15 0 52 0 45.5 9 40 16 35 25 34.5 47 38 54 42 58 22 58 26 48 28 22 20 8", "46 10 52 0 72 5 75 22 65 27 60.5 28 61 53 56 53 57.5 28 48 26", "70 0 95 0 93 10 87 25 87 53.5 83 53.5 84 28 76 12"],
      cars: ["70.3 53.5 73 49.8 76 46 80 46.2 83.7 52 82.6 56.7 72 56.7", "36.8 51 40 45.8 46 45.2 48 50 47.7 54.2 38 54.2", "0 52 5 46.2 12 46.7 14.7 54 2 56.2", "19.5 54.6 20.4 50.6 23 47.2 26 46.9 25.8 51.6 24.6 55.3", "88.8 51.5 94 47.8 99 48.7 100 54.7 90.5 55.2"],
      doors: ["11 36.7 14.2 36.7 14.2 47 11 47", "35 41.7 38 41.7 38 51 35 51", "39.9 36.2 43.1 36.2 43.1 46 39.9 46", "48.8 35.7 52.1 35.7 52.1 47.2 48.8 47.2", "70.4 36.6 73.2 36.6 73.2 46.2 70.4 46.2"],
      roots: ["8 62 22 58 45 58 52 62 48 72 40 72 30 68 20 72 14 66", "79 61.5 88.5 61.5 88.5 73.5 80 73.5"],
      tunnels: ["21.3 74 25 74 27 84 33 87.5 36 77.5 42 75.7 46.5 80 49.3 95 46 95.3 43 82 38.5 82 34 90.3 28 90.3 23 82", "15 92.7 24 89.2 28 90.5 34 90.5 37 91.3 40.5 96 45 100 38 100 33 94.3 27 92.8 16 97.3", "0 76.7 8 77.7 12.2 94.3 9 93.3 5 82.3 0 80.3", "52 60 55 60 56.2 68 62 80 61 85 58 84 54 72"],
      gardens: ["11.3 80 14 73 21 71.8 22.4 78 24.4 85.3 20 89.2 12.4 88.8", "22 71 25.2 69.6 30 69.2 33.6 75 34.6 79 33 85.6 28 83.6 25.6 73.2"],
      threads: ["36 61.7 39 61.7 40.2 70 48 75.7 54 71.7 55 60 68 61.7 65 73.3 58.4 79 58.4 88.3 56.8 88.3 56.8 80.3 48 82.3 40 77.3"],
    },
    readings: [
      { by: "from above", rows: ["`street:above`", "{`trees`, `cars`, `doors`}", "<`?held_up_by`>"] },
      { by: "from below", rows: ["$`soil:below`", "{`roots`, `tunnels`, `gardens`, `threads`}", "<`street:above`>"] },
    ],
  },
]);

/** What each brace or mark asks of a picture: the same few words every time. */
export function asks(row) {
  const text = plainRow(row).trim();
  if (text.startsWith("&")) return "held together";
  if (text.startsWith("?")) return "what is asked";
  if (text.includes("!")) return "what would settle it";
  if (text.startsWith("%")) return "what is measured";
  if (text.startsWith("$")) return "what carries it";
  if (text.startsWith("~")) return "reaching to";
  if (text.startsWith("[")) return "how";
  if (text.startsWith("(")) return "where or when";
  if (text.startsWith("<")) return "where it leads";
  if (text.startsWith("{")) return text.includes("~>") ? "what leads to what" : text.includes(";") ? "what comes first" : /\{.*\{/.test(text) ? "what is inside what" : "what is in it";
  return text.includes("@") ? "who looks at what" : "what it is about";
}

const WORD = /`([^`]+)`/g;
/** A pressable word and the places it names: `until_dry:wet` is until_dry, at wet; ?leak is nowhere yet. */
const readWord = (word) => {
  const cut = word.lastIndexOf(":");
  const text = cut < 0 ? word : word.slice(0, cut);
  return { text, places: text.startsWith("?") ? [] : (cut < 0 ? word : word.slice(cut + 1)).split("+") };
};
const plainRow = (row) => row.replace(WORD, (_, word) => readWord(word).text);
/** The line itself, as it is written, copied and read by a tool. */
export const lineOf = (reading) => reading.rows.map(plainRow).join("");
/** Every pressable word of a reading, in the order of its line. */
export const wordsOf = (reading) => reading.rows.flatMap((row) => [...row.matchAll(WORD)].map((match) => readWord(match[1])));

const TYPES = [...PEER_SIGILS.map(({ sigil, type }) => [sigil, type]), ["~>", "stream"],
  ...PEER_BRACES.flatMap(({ open, type }) => [[open, `b-${type}`], [{ "<": ">", "(": ")", "[": "]", "{": "}" }[open], `b-${type}`]])]
  .sort((a, b) => b[0].length - a[0].length);
/** The marks and braces between the words, each in its own ink. */
function inkMarks(text, escapeHtml) {
  let out = "";
  for (let at = 0; at < text.length;) {
    const hit = TYPES.find(([mark]) => text.startsWith(mark, at));
    out += hit ? `<b data-t="${hit[1]}">${escapeHtml(hit[0])}</b>` : escapeHtml(text[at]);
    at += hit ? hit[0].length : 1;
  }
  return out;
}

const points = (polygon) => polygon.split(" ").map(Number);
const area = (polygon) => {
  const p = points(polygon);
  let sum = 0;
  for (let i = 0; i < p.length; i += 2) sum += p[i] * p[(i + 3) % p.length] - p[(i + 2) % p.length] * p[i + 1];
  return Math.abs(sum / 2);
};
/** Everything but the places: drawn dark, so what is left is what the word means. */
const around = (polygons) => `M-9-9H109V109H-9Z${polygons.map((polygon) => `M${polygon}Z`).join("")}`;
const clip = (polygon) => `polygon(${polygon.split(" ").reduce((out, n, i) => out + (i % 2 ? ` ${n}%` : `${i ? "," : ""}${n}%`), "")})`;

const MOST_WORDS = Math.max(...PICTURES.flatMap((picture) => picture.readings.map((reading) => wordsOf(reading).length)));

function scene(picture, escapeHtml, { editHref, canvasHref }) {
  const [w, h] = picture.size;
  const parts = picture.readings.map((reading, r) => {
    const rows = picture.readings[1 - r].rows.map(plainRow);
    const group = `part-${picture.id}-${r}`;
    let n = 0;
    const lines = reading.rows.map((row) => {
      const pieces = row.split("`").map((piece, i) => {
        if (i % 2 === 0) return inkMarks(piece, escapeHtml);
        const { text } = readWord(piece);
        n += 1;
        return `<label class="part"><input type="radio" name="${group}" id="${group}-${n}" data-n="${n}"${text.startsWith("?") ? ` data-open aria-label="${escapeHtml(text.slice(1))}, not in the picture yet"` : ""}><span>${inkMarks(text.match(/^\?/)?.[0] || "", escapeHtml)}${escapeHtml(text.replace(/^\?/, ""))}</span></label>`;
      }).join("");
      return `<p><code>${pieces.replace(/^ /, "")}</code> <small>${asks(row)}${rows.includes(plainRow(row)) ? ", in both" : ""}</small></p>`;
    }).join("");
    const words = wordsOf(reading).map(({ places }) => places.flatMap((place) => picture.places[place]));
    const touches = words.flatMap((polygons, i) => polygons.map((polygon) => ({ i: i + 1, polygon, size: area(polygon) })))
      .sort((a, b) => b.size - a.size).map(({ i, polygon }) => `<label for="${group}-${i}" style="clip-path:${clip(polygon)}"></label>`).join("");
    return {
      dim: `<g data-by="${r}">${words.map((polygons) => `<path d="${around(polygons)}"/>`).join("")}</g>`,
      touch: `<div class="touch" data-by="${r}" aria-hidden="true"><label for="${group}-0"></label>${touches}</div>`,
      line: `<div class="line" data-by="${r}" role="radiogroup" aria-label="Parts of the line, ${escapeHtml(reading.by)}">
          <label class="sr-only"><input type="radio" name="${group}" id="${group}-0" checked> the whole picture</label>
          ${lines}
          <p class="ways"><a href="${escapeHtml(editHref(lineOf(reading)))}">Take it apart</a> <a href="${escapeHtml(canvasHref(lineOf(reading)))}" target="_blank" rel="noopener">On the canvas</a> <button type="button" class="copy-expr" data-copy-line="${escapeHtml(lineOf(reading))}">Copy</button></p>
        </div>`,
    };
  });
  return `<div class="view" data-picture="${picture.id}">
      <div class="lay"><div class="print" style="--r:${(w / h).toFixed(4)}">
        <img src="/pictures/read/${picture.id}.webp" width="${w}" height="${h}" alt="${escapeHtml(picture.shows)}" loading="lazy" decoding="async">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${parts.map((part) => part.dim).join("")}</svg>
        ${parts.map((part) => part.touch).join("")}
        <span class="open-still" aria-hidden="true">not in the picture yet</span>
      </div></div>
      <div class="lines">
        <div class="by" role="radiogroup" aria-label="Two readings of this picture">${picture.readings.map((reading, r) => `<label><input type="radio" name="by-${picture.id}" value="${r}"${r ? "" : " checked"}><span>${escapeHtml(reading.by)}</span></label>`).join("")}</div>
        ${parts.map((part) => part.line).join("\n        ")}
      </div>
    </div>`;
}

export function pictureStage(escapeHtml, links) {
  return `<section id="pictures" class="band pictures" aria-labelledby="pictures-title">
  <h2 id="pictures-title">Read a picture</h2>
  <p>Press a word in the line to find it in the picture. Then see how someone else would write it.</p>
  <div class="gallery">
    <div class="reel" role="radiogroup" aria-label="Pictures">${PICTURES.map((picture, i) => `<label><input type="radio" name="picture" value="${picture.id}" autocomplete="off"${i ? "" : " checked"}><span class="thumb" style="--at:${i}"></span><small>${picture.id}</small></label>`).join("")}</div>
    ${PICTURES.map((picture) => scene(picture, escapeHtml, links)).join("\n    ")}
  </div>
</section>`;
}

/** Keeps the address in step with the picture in hand, so a copied one lands here, and opens on the one it names. */
export function pictureAddress() {
  const keys = [...document.querySelectorAll('.reel input[name="picture"]')];
  const press = () => {
    const asked = new URLSearchParams(location.search).get("picture");
    const key = keys.find((one) => one.value === asked);
    if (key) key.checked = true;
  };
  press();
  addEventListener("popstate", press);
  document.querySelector(".reel")?.addEventListener("change", (event) => {
    const url = new URL(location.href);
    url.searchParams.set("picture", event.target.value);
    url.hash = "pictures";
    history.replaceState(history.state, "", url);
  });
}

const counts = Array.from({ length: MOST_WORDS }, (_, i) => i + 1);

export const PICTURES_CSS = `.band.pictures { margin-top: clamp(2.6rem, 6vw, 4rem); }
    .gallery { margin: 1.2rem 0 0; }
    .gallery .view { display: none; grid-template-columns: minmax(0, 1fr) minmax(17rem, 23rem); gap: 1.2rem 2.2rem; align-items: start; }
    ${PICTURES.map(({ id }) => `.gallery:has(.reel [value="${id}"]:checked) .view[data-picture="${id}"]`).join(",\n    ")} { display: grid; }
    /* Without :has() nothing can be pressed, so the first picture stands with its line. */
    @supports not selector(:has(*)) { .gallery .reel + .view { display: grid; } .reel, .gallery .by { display: none; } }
    /* The keys come first and a print of any shape lies in the same room, so choosing a picture moves nothing under your hand. */
    .lay { display: grid; place-items: start center; container-type: inline-size; aspect-ratio: 3 / 2; }
    .print { position: relative; width: min(100cqw, calc(66.6cqw * var(--r))); aspect-ratio: var(--r); overflow: hidden; border-radius: .2rem; background: #18211f; box-shadow: 0 0 0 .4rem var(--surface), 0 0 0 calc(.4rem + 1px) var(--line), .3rem .8rem 1.4rem -.3rem rgba(40, 30, 14, .45); }
    .print img { display: block; width: 100%; height: 100%; }
    .print svg, .print .touch, .print .touch label { position: absolute; inset: 0; width: 100%; height: 100%; }
    .print path { opacity: 0; fill: rgba(9, 17, 16, .72); fill-rule: evenodd; stroke: #fff6de; stroke-width: 2; stroke-linejoin: round; vector-effect: non-scaling-stroke; transition: opacity .16s; }
    .print .touch label { cursor: pointer; }
    @media (hover: hover) { .print .touch label:not(:first-child):hover { background: rgba(255, 246, 222, .2); } }
    .open-still { position: absolute; inset: .7rem; display: grid; place-items: center; border: 2px dashed #fff6de; border-radius: .2rem; color: #fff6de; font: 500 clamp(1.05rem, 2.4vw, 1.5rem)/1.2 var(--manuscript); opacity: 0; pointer-events: none; transition: opacity .16s; }
    ${counts.map((n) => [0, 1].map((r) => `.view:has(.line[data-by="${r}"] [data-n="${n}"]:checked) g[data-by="${r}"] path:nth-child(${n})`).join(", ")).join(",\n    ")} { opacity: 1; }
    ${[0, 1].map((r) => `.view:has(.by [value="${r}"]:checked) [data-by="${1 - r}"]`).join(", ")} { display: none; }
    ${[0, 1].map((r) => `.view:has(.by [value="${r}"]:checked):has(.line[data-by="${r}"] [data-open]:checked) .open-still`).join(", ")} { opacity: 1; }
    .lines { min-width: 0; }
    .gallery input { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; }
    .by { display: inline-flex; margin: 0 0 1rem; border: 1px solid var(--edge, var(--line)); border-radius: var(--pill); background: var(--field); }
    .by label { position: relative; margin: 0; cursor: pointer; }
    .by span { display: inline-flex; align-items: center; min-height: 2.5rem; padding: 0 1rem; border-radius: var(--pill); color: var(--muted); font-size: .95rem; }
    .by :checked + span { background: var(--fg); color: var(--bg); }
    .line p { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 .8rem; margin: 0; padding: .3rem 0; border-top: 1px solid var(--line); }
    .line p:first-of-type { border-top: 0; }
    .line code { font: 500 1.12rem/1.9 var(--mono); font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0; overflow-wrap: anywhere; }
    .line code b { font-weight: 700; }
    .line small { margin-left: auto; color: var(--muted); font-size: .88rem; }
    .line .part { position: relative; display: inline; margin: 0; font: inherit; color: inherit; cursor: pointer; }
    .part span { padding: .22rem .1rem; border-radius: .25rem; text-decoration: underline dotted 1.5px color-mix(in srgb, currentColor 45%, transparent); text-underline-offset: .3em; }
    .part:hover span { background: var(--accent-soft); }
    .part :checked + span { background: var(--fg); color: var(--bg); text-decoration: none; }
    .part :checked + span b { color: inherit; }
    .gallery :focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
    .line .ways { justify-content: flex-start; gap: .2rem 1.3rem; padding-top: .8rem; font-size: .95rem; }
    .line .ways a { display: inline-flex; align-items: center; min-height: 2.4rem; }
    .line .ways .copy-expr { align-self: center; min-height: 1.9rem; margin: 0; padding: 0 .75rem; font-size: .84rem; }
    .reel { display: grid; grid-template-columns: repeat(${PICTURES.length}, minmax(0, 1fr)); gap: .6rem; margin: 0 0 1.4rem; }
    .reel label { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: .2rem; margin: 0; cursor: pointer; text-align: center; }
    .reel .thumb { display: block; aspect-ratio: 4 / 3; border-radius: .2rem; background: url("/pictures/read/reel.webp") calc(var(--at) * 100% / ${PICTURES.length - 1}) 0 / ${PICTURES.length * 100}% 100%; box-shadow: 0 0 0 .2rem var(--surface), var(--shadow); }
    .reel small { color: var(--muted); font-size: .86rem; line-height: 1.5; }
    .reel label:hover small { color: var(--fg); }
    .reel :checked + .thumb { box-shadow: 0 0 0 .2rem var(--fg); }
    .reel :checked ~ small { color: var(--fg); font-weight: 650; }
    @media (max-width: 60rem) {
      .gallery .view { grid-template-columns: minmax(0, 1fr); gap: 1rem; }
      .lay { place-items: center; }
    }
    @media (max-width: 40rem) {
      .reel { grid-template-columns: repeat(${Math.ceil(PICTURES.length / 2)}, minmax(0, 1fr)); gap: .5rem .45rem; margin-bottom: 1rem; }
    }
    @media (prefers-reduced-motion: reduce) { .print path, .open-still { transition: none; } }`;
