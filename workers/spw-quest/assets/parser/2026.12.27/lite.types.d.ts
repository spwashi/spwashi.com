declare module "spw-release:2026.12.27/lite/spw-seed/src/lite" {
  /**
   * `@spwashi/lite-parser` — the browser target.
   *
   * A scanner and a geometry probe, nothing above them. Import this instead of
   * `@spwashi/spw-seed` when the consumer is a client bundle: the full kernel
   * carries the parser, normalizer, query engine, and canonical readers, none of
   * which a runtime module needs to colour or measure a surface.
   *
   * Zero dependencies and zero imports from the rest of the package — that is the
   * property the size budget rests on, and `scripts/release/check-lite-size.ts`
   * enforces it.
   *
   * @see src/lite/scan.ts
   */
  export { scan, scanGeometry, SPW_OPERATORS, SPW_PARTICLE_AIMS, SPW_BOUNDS, type LiteToken, type LiteTokenKind, type LiteBoundKind, type LiteGeometry, } from "spw-release:2026.12.27/lite/spw-seed/src/lite/scan";
}

declare module "spw-release:2026.12.27/lite/spw-seed/src/lite/scan" {
  /**
   * Lite scanner — the browser-shaped reader for Spw surfaces.
   *
   * This is a *scanner*, not the parser. It recognizes the lexical vocabulary
   * (sigils, bounds, quoted forms, particles) and nothing above it: no AST, no
   * combinators, no event stream, no backtracking. Consumers that only need to
   * colour a surface or measure its geometry get that here without pulling the
   * compiler into a client bundle.
   *
   * The vocabulary is *the same vocabulary* — SPW_OPERATORS and the bound table
   * are asserted against the full lexer's maps in scan.test.ts, so this cannot
   * quietly diverge into a fifth dialect the way ad-hoc inline regexes do.
   *
   * Zero imports on purpose. Anything imported here lands in every consumer's
   * bundle, and the point of this file is that almost nothing does.
   *
   * @see ../lexer/matchers — the full lexer this mirrors a subset of
   */
  /** Sigils, longest-match first so `<>` beats `<`. */
  export const SPW_OPERATORS: readonly [
      "<>",
      "!",
      "^",
      "~",
      "?",
      "*",
      "=",
      "@",
      "#",
      ".",
      "&",
      "$",
      "%"
  ];
  /** Aims that make `#⟨aim⟩name` a particle rather than a bare `#` operator. */
  export const SPW_PARTICLE_AIMS: readonly [
      ">",
      ":",
      "!"
  ];
  /** Paired bounds, longest-match first so `<<` beats `<` and `((` beats `(`. */
  export const SPW_BOUNDS: readonly [
      readonly [
          "<<",
          ">>",
          "stream"
      ],
      readonly [
          "((",
          "))",
          "nrange"
      ],
      readonly [
          "(",
          ")",
          "scope"
      ],
      readonly [
          "[",
          "]",
          "frame"
      ],
      readonly [
          "{",
          "}",
          "body"
      ],
      readonly [
          "<",
          ">",
          "capsule"
      ]
  ];
  export type LiteBoundKind = (typeof SPW_BOUNDS)[number][2];
  export type LiteTokenKind = 'operator' | 'annotation' | 'particle' | 'open' | 'close' | 'string' | 'phrase' | 'comment'
  /** The rest of a stream entry's line after its `>>`: prose, not syntax. */
   | 'text' | 'arrow' | 'connector' | 'number' | 'identifier' | 'space' | 'other';
  export interface LiteToken {
      kind: LiteTokenKind;
      value: string;
      start: number;
      end: number;
      /** Bound family, when kind is `open` or `close`. */
      bound?: LiteBoundKind;
  }
  /**
   * Scan `source` into flat tokens.
   *
   * Never throws and never fails: an unrecognized byte becomes an `other` token
   * so a partially written surface still colours. Offsets are absolute into
   * `source`, so callers can slice without re-deriving positions.
   */
  export interface LiteScanOptions {
      /** Fuse `((` / `))` into n-range bounds (default `false`: plain nested `scope` parens). */
      nrangeDelimiters?: boolean;
  }
  export function scan(source: string, options?: LiteScanOptions): LiteToken[];
  export interface LiteGeometry {
      /** Sigil counts, e.g. `{ '&': 12, '^': 3 }`. */
      operators: Record<string, number>;
      /** Opens seen per bound family. */
      bounds: Record<LiteBoundKind, number>;
      /** Deepest nesting of paired bounds. */
      maxDepth: number;
      /** Opens minus closes; non-zero means the surface is unbalanced. */
      balance: number;
      tokens: number;
  }
  /**
   * Measure a surface's shape without building a tree.
   *
   * What `spw geometry` reports, minus everything that needs the parser — enough
   * for a runtime module to size, colour, or lay out an expression.
   */
  export function scanGeometry(source: string): LiteGeometry;
}
