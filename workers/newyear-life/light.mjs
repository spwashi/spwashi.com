// How much light a day has. Pure arithmetic: the sun's height from the date,
// then the hours between sunrise and sunset, to about a minute.
const RAD = Math.PI / 180;
export const CHICAGO = 41.88;

/** Daylight in minutes and the sun's noon height in degrees, on one day. */
export function lightOn(year, month, day, latitude = CHICAGO) {
  const n = (Date.UTC(year, month - 1, day, 18) - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const g = (357.528 + 0.9856003 * n) * RAD;
  const long = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = Math.asin(Math.sin(23.439 * RAD) * Math.sin(long));
  // The sun counts as up while any of it shows, and air bends it up a little more.
  const turn = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(latitude * RAD) * Math.sin(tilt)) / (Math.cos(latitude * RAD) * Math.cos(tilt)));
  return { minutes: Math.round((turn / RAD) * 8), noon: 90 - latitude + tilt / RAD };
}

export const sayLight = (minutes) => `${Math.floor(minutes / 60)} hours and ${minutes % 60} minutes`;
/** Minutes gained from the first of a month to its last day; a loss is negative. */
export const gained = (year, month) => lightOn(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate()).minutes - lightOn(year, month, 1).minutes;
