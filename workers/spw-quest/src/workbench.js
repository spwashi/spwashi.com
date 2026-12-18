// Single seam to the site's built browser reader bundle (public/js/semantic/spw-workbench-reader.js).
// Every spw.quest module imports from here so reader upgrades and parse defaults live in one place.
import {
  SPW_PARSER_BUILD,
  compileParts,
  formatPartCard,
  formatSpw,
  glyphReadings,
  parse,
  parseExpression,
  partSelector,
  partTable,
  readBias,
  spokenLine,
} from "../../../public/js/semantic/spw-workbench-reader.js";

/** Parse without collecting parse events, for worker-side readers and highlighters. */
export const quietParse = (text) => parse(text, { eventPolicy: "none" });

export {
  SPW_PARSER_BUILD,
  compileParts,
  formatPartCard,
  formatSpw,
  glyphReadings,
  parse,
  parseExpression,
  partSelector,
  partTable,
  readBias,
  spokenLine,
};
