declare module "spw-release:2026.12.27/workbench/spw-lsp/src/form-reader" {
  /**
   * Caret form context for a page: what the editor's form hover reads at a
   * position (the node, its label, its coupling, the mobility rewrites that
   * apply), from text alone.
   *
   * The workbench release build ships it. The reader build leaves it out: form
   * geometry would take that bundle from 85 KB to 133 KB, and a page that only
   * highlights should not pay for it.
   *
   * @see ./handlers/form-context.ts — the same assembly the language server hovers with
   */
  import { type FormContextAtPosition } from "spw-release:2026.12.27/workbench/spw-lsp/src/handlers/form-context";
  export type { FormContextAtPosition };
  /** A 0-based caret, as the reader's roles and anchors count. */
  export interface Caret {
      line: number;
      character: number;
  }
  /** The form context at a caret, or null when nothing there has a form to read. */
  export function formAt(text: string, caret: Caret, options?: {
      uri?: string;
  }): FormContextAtPosition | null;
  /** The editor's form hover at a caret, as Markdown, or null when it would show nothing. */
  export function formHover(text: string, caret: Caret, options?: {
      uri?: string;
  }): string | null;
}

declare module "spw-release:2026.12.27/workbench/spw-lsp/src/handlers/form-context" {
  /**
   * Form context — caret-local coupling packet + gated label-mobility previews.
   *
   * Seed owns apply()/probes; this module maps them to LSP ranges/edits without
   * inventing a second structural model.
   */
  import { type LabelPosition, type MobilityApplicationReceipt, type MobilityRule } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { LspCodeAction, LspHover, LspPosition, LspRange } from "spw-release:2026.12.27/workbench/spw-lsp/src/types";
  import type { DocumentState } from "spw-release:2026.12.27/workbench/spw-lsp/src/server-index";
  export interface CouplingPacket {
      kind: string;
      form: 'boundary' | 'operator';
      surface: string;
      occupancy?: 'empty' | 'inhabited';
      payload?: string;
      arity?: number;
      empty: boolean;
      emptyState?: {
          occupancy: 'empty';
          payload: 'void';
      };
      /** Digraph couple vs capsule must stay distinct in UI. */
      coupleVsCapsule: 'couple-operator' | 'capsule-boundary' | 'other-boundary' | 'n/a';
  }
  export interface MobilityCandidate {
      ruleId: string;
      name: string;
      status: MobilityRule['status'];
      motion: MobilityRule['motion'];
      rewrite: {
          before: string;
          after: string;
      };
      gated: 'pass' | 'fail' | 'conceptual';
      reason?: string;
      preview?: string;
      receipt?: MobilityApplicationReceipt;
      range?: LspRange;
  }
  /** What form context reads from a document: its text, its parse, and its identity. */
  export type FormContextSource = Pick<DocumentState, 'uri' | 'text' | 'version' | 'parseResult'>;
  export interface FormContextAtPosition {
      uri: string;
      revision: number;
      offset: number;
      nodeType: string | null;
      label: string | null;
      labelPosition: LabelPosition | null;
      surface: {
          start: number;
          end: number;
      } | null;
      surfaceText: string | null;
      coupling: CouplingPacket | null;
      mobility: MobilityCandidate[];
      conceptual: MobilityCandidate[];
  }
  /**
   * Assemble caret-local form context from a parsed document.
   */
  export function assembleFormContext(doc: FormContextSource, position: LspPosition): FormContextAtPosition | null;
  /**
   * Markdown hover for coupling + label site (S0 topography read).
   */
  export function formatFormContextHover(ctx: FormContextAtPosition): string | null;
  export function formContextHover(doc: DocumentState, position: LspPosition): LspHover | null;
  /**
   * Gated label-mobility code actions (S1 plan → S2 only on user accept via workspace edit).
   */
  export function formContextCodeActions(doc: DocumentState, position: LspPosition): LspCodeAction[];
}

declare module "spw-release:2026.12.27/workbench/spw-lsp/src/reader" {
  /**
   * The reader: what the editor reads from one file, as pure functions a web
   * page can call — the role stream, the outline, the anchors, and highlighted
   * HTML. Text in, products out; no index, no workspace, no git.
   *
   * The parser release bundles this file as reader.min.js, with
   * `@spwashi/spw-seed` pointed at packages/spw-seed/src/reader.ts, so anything
   * imported here must come from that browser-safe slice. The language server
   * calls the same functions, so a page and the editor read a file alike.
   *
   * @see packages/spw-seed/src/reader.ts — the slice of seed this may use
   * @see scripts/release/build-parser-release.ts — the reader variant
   */
  import type { LspDocumentSymbol } from "spw-release:2026.12.27/workbench/spw-lsp/src/types";
  export { parse, parseExpression } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { OpenHole, ParseCompletenessReceipt, ParseStop } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { KeyHole } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readReactant, keyAffinity, REACTANT_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { KeyAffinity, Reactant, ReactantAtom, ReactantCounts, ReactantKind, ReactantRole, ReactantVerdict } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readBias, type BiasEdge, type BiasSign, type BiasTarget } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readLine, readLineGroups, readRange, readAt, writeLine, writeAt, joinParts, slotHash, SLOT_KEYS, SLOT_NAMES, BONDS } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { SlotReading, SlotSpan, LinePart, LineCompound, LineGroup, LineGroupJoin, LineGroupsReading, LineChange, SlotHash, SlotKey, PairKey, BondName } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { spokenLine, unsaid, SPOKEN_NAMES, SPOKEN_NAMES_SITE, SPOKEN_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { pivotsOf, readFragments, pivotReadCounts, splitMarks, ACT_MARKS, PIVOT_NAMES, PIVOTS_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { scanPairLabels, pairLabelsAround, pairSound, renderClick, renderPairSound, renderPhrase, wavBytes, labelTimbre, PAIR_SOUND, PAIR_SOUND_SCHEMA, PAIR_LABELS_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { SpokenLine, SpokenClause, SpokenNames, SpokenOptions, PairLabelScan, PairClick, PairSound } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readEarcons, writeEarcons, pairMoves, EARCON_WORDS, EARCONS_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { withRests, restsBetween, REST_SCALE } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { TEXTURES, labelPhrase, modalEvents, MODAL_LEVEL_DB } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { WAYFIND_TEXTURES, WAYFIND_LADDER, wayfindEvents, wayfindLabelPhrase, mediumCutoff, spanEchoLag, renderWayfindClick } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { addressAt, pairIdentifier, resolvePairName, saidWithClicks, caretWalkCues, ADDRESS_SCHEMA, SAID_WITH_CLICKS_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readContainers, relateContainers, containerPathText, describeContainerRelation } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { PARTIAL_COMPILE_SCHEMA, PART_PHASES, PART_READINGS, compileParts, formatPartCard, parsePartSelector, partSelector, partTable, writePartValue } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { CompiledPart, CompiledPartFor, PartKind, PartMode, PartPhase, PartReading, PartRef, PartReference, PartScene, PartSelector, PartTable, PartTableOptions, PartValue, SelectorReading, WrittenReference, } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readResonanceRegion, compareResonanceRegions, regionResonance, resonanceClicks } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { WayfindEvent, WayfindKind, WayfindTexture, SurfaceAddress, AddressSegment, SaidWithClicks, SaidWithClickItem, CaretWalkStep } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { ContainerReading, ContainerRelation, NamedContainer, RegionResonance, ResonanceRelation } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { GLYPH_CLASSES, GLYPH_TABLE, UNCLASSIFIED, glyphReadings, glyphClassAt, glyphsOfClass } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { GlyphClass, GlyphPosition, GlyphReading } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readSettingsLine, writeSettingsLine, readSettingsTerms, SETTINGS_LINE_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readNumberForm, isNumberForm, settingNumber, NUMBER_FORM_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { NumberForm } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { readQuantity, readDerivation, UNITS, writeCssProperties, cssDeclarations, QUANTITY_SCHEMA, CSS_PROPERTIES_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { Quantity, Dimension, Derivation } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { SettingsLine, SettingsVocabulary, SettingWord } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { ModalEvent, Texture } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { EarconReading, EarconProblem, PairMove, PairSoundSettings } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  /** One token of the role stream, with its role and modifiers by name. */
  export interface RoleSpan {
      /** 0-based line. */
      line: number;
      /** 0-based character within the line. */
      char: number;
      length: number;
      /** A semantic token type from the legend: operator, string, commitRef, … */
      role: string;
      modifiers: string[];
  }
  export interface ReadOptions {
      /** The file's workspace-relative path; plan streams read landed commit refs from it. */
      path?: string;
  }
  /** The role stream the editor paints, token by token. */
  export function roles(text: string, options?: ReadOptions): RoleSpan[];
  /** The outline the editor shows: frames, anchors, and wonders as nested symbols. */
  export function outline(text: string): LspDocumentSymbol[];
  /** A `#>name` anchor and where it sits, 0-based like the role stream. */
  export interface AnchorSpan {
      name: string;
      line: number;
      char: number;
  }
  /** Every anchor a file declares, in the order the parser binds them. */
  export function anchors(text: string): AnchorSpan[];
  /**
   * The file as HTML, each role a span: `<span class="spw-operator spw-declaration">{</span>`.
   * Text outside every role stays plain, escaped. A page styles the classes; the
   * editor's colours are not baked in, so a site keeps its own theme.
   */
  export function highlightHtml(text: string, options?: ReadOptions & {
      classPrefix?: string;
  }): string;
  export { previewQuestionFold, applyQuestionFold, type QuestionSelection, type QuestionView, type QuestionFold } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { formatSpw, inspectForm, produceNormalizedSourceProducts, SOURCE_NORMALIZE_PRODUCT, type DesugarRewriteSpan, type DesugarRule, type FormBinding, type FormInspection, type NormalizationFocus, type ONFSpanEntry, type ONFSpanStatus, type SourceNormalizationData, type SourceOccurrence, } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { FILE_FACTS_PARSER_VERSION, FILE_FACTS_SCHEMA, RESIDUE_SCHEMA, FileFactsStore, extractFileFacts, factsDeclaresAnchor, fileFactsCacheKey, type DependentAliasRecord, type ExtractFileFactsOptions, type FileAliasFact, type FileAnchorFact, type FileAnchorKind, type FileClaimFact, type FileFactsCacheKey, type FileFactsIR, type FileFactsLookupResult, type FileFactsStoreStats, type FileMeasureFact, type FilePathCitationFact, type FileReferenceFact, type FileWonderFact, type ResidueIR, type UndatedStreamEntryResidue, } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { ancestryAtOffset, collectContainers, containerTokens, indexTokenBrackets, readActChain, type ASTAncestry, type ActChainStep, type ActChainView, type BracketSide, type ContainerTokenEdges, type IndexedContainer, type SelectionStep, type TokenBracketIndex, } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { buildLexerDispatch, describeLexerDispatch, type LexDispatchEntry, type LexDispatchRule, type LexerDispatchTable, } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export { CONTAINER_BOUNDARIES, asUniformContainer, fillTypedHole, invertPermutation, isContainerNode, permuteShells, readPairedShells, readShellStack, reverseShells, type ContainerBoundaryDescriptor, type ContainerCloseDelimiter, type ContainerJoinSpan, type ContainerNode, type ContainerOpenDelimiter, type ExplicitSpanTarget, type PairedShellsView, type ShellStack, type ShellTextEdit, type ShellTransformResult, type UniformContainer, type UniformContainerKind, } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
}

declare module "spw-release:2026.12.27/workbench/spw-lsp/src/server-index" {
  /**
   * Server Index — workspace intelligence backbone
   *
   * Owns the annotation index, parse cache, concept clusters,
   * and projection graph for the LSP server. All editor-facing
   * providers (hover, diagnostics, symbols, completion, code lens)
   * read from this index rather than re-parsing on every request.
   *
   * Cache tiers follow .spw/biome/ocean/algos/cache.spw:
   *   hot  (8 beats)  — open files: parsed AST + selector hits + annotations
   *   warm (64 beats) — recent files: annotation index, resolved paths
   *   cold (256 beats) — workspace: full scan results, projection graph
   */
  import { FileFactsStore, type FileFactsIR, type ParseOutput, type ParticleMix } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import { type SpwSelectorHit } from "spw-release:2026.12.27/workbench/spw-lsp/src/spw-selector";
  /**
   * `lens` is the `#:` particle (the seed calls it case); `apposition` is a named
   * `~#name(reading)` — a reading laid beside a form. They share a word only by
   * accident, so they stay distinct kinds.
   */
  export type AnnotationKind = 'topic' | 'lens' | 'intent' | 'anchor' | 'prompt_root' | 'apposition';
  export interface AnnotationEntry {
      file: string;
      line: number;
      kind: AnnotationKind;
      name: string;
      /** The reading an `apposition` carries — its paren body, trimmed. */
      body?: string;
      sectionLabel?: string;
      framePath: string[];
  }
  export interface DocumentLineContext {
      framePath: string[];
      ambientBraids: string[];
      localBraids: string[];
      enteredFrame: string | null;
      deltaBraids: string[];
  }
  export interface DocumentState {
      uri: string;
      filePath: string;
      text: string;
      version: number;
      contentHash: string;
      parseResult: ParseOutput | null;
      /** Immutable, content-hashed syntax facts (strictly separate from mutable session/view state). */
      fileFacts: FileFactsIR | null;
      selectorHits: SpwSelectorHit[];
      annotations: AnnotationEntry[];
      frames: FrameEntry[];
      lineContexts: DocumentLineContext[];
      /** Particle signature of the surface — the material behind its cache stance. */
      mix: ParticleMix;
      /**
       * Times this surface was opened. Counted from didOpen rather than from
       * handler traffic, so it measures navigation — returning to a surface —
       * and not how chatty the editor was about it.
       */
      visits: number;
      /** Beat of the last edit, so a write that was never revisited is visible. */
      lastWriteEpoch: number;
      lastAccessEpoch: number;
      open?: boolean;
      pinned?: boolean;
      tier: 'hot' | 'warm' | 'cold';
      writeCount: number;
  }
  export interface ProjectionEntry {
      name: string;
      root: string;
      source: string;
      specOwner: string;
      generatorOwner: string;
      status: string;
  }
  export interface FrameEntry {
      file: string;
      line: number;
      name: string;
      framePath: string[];
  }
  export interface ConceptCluster {
      name: string;
      entries: AnnotationEntry[];
      coOccurs: Map<string, number>;
  }
  export interface SelectorDefinition {
      name: string;
      include: string[];
      combine: string;
      grounding: string;
      file: string;
  }
  export interface SigilSemantic {
      role: string;
      physics: string;
      phase: string;
      phaseIndex: number;
      tuning: string;
  }
  export const SIGIL_SEMANTICS: Record<string, SigilSemantic>;
  export function escapeMarkdownInline(value: string): string;
  export class ServerIndex {
      private documents;
      private workspaceAnnotations;
      /** Particle and datum entries by name. Appositions are kept out: see `appositionsByName`. */
      private annotationsByName;
      /**
       * `~#name(reading)` entries by name, apart from the particles: `~#lens(…)`
       * and `#:lens` share a word, not a concept, so no lookup through the
       * particle map counts a reading as one more `#lens`. Handlers that find the
       * name in source with their own regex never consult this split.
       */
      private appositionsByName;
      private annotationsByFile;
      private workspaceFrames;
      private framesByName;
      private framesByFile;
      private projections;
      private selectorDefs;
      /**
       * Citations per workspace file, keyed by content hash. Citations come from a
       * parse, and the scan already parses every file, so a corpus pass — the
       * reference graph, cross-file references — reads them here instead of
       * parsing the workspace a second time.
       */
      private citationsByFile;
      private fileFactsStore;
      private requestEpoch;
      private workspaceRoot;
      private shelfRoots;
      private topologySubroots;
      private editingCategories;
      constructor(workspaceRoot: string);
      tick(): void;
      private evictStale;
      evictDocument(uri: string): boolean;
      pinHotDocument(uri: string): boolean;
      /**
       * Public activity evidence: request epoch and per-document access ages.
       * Retention tier stays internal (eviction only) — not projected as temperature.
       */
      getActivityStatus(uri?: string): {
          requestEpoch: number;
          activeDocuments: number;
          surface: {
              uri: string;
              visits: number;
              lastWriteEpoch: number;
              lastAccessEpoch: number;
              accessAgeRequests: number;
          } | undefined;
      };
      openDocument(uri: string, filePath: string, text: string, version: number): DocumentState;
      updateDocument(uri: string, text: string, version: number): DocumentState | null;
      closeDocument(uri: string): void;
      saveDocument(uri: string): void;
      allDocuments(): Map<string, DocumentState>;
      /** Immutable content-hashed syntax facts for an open/indexed document (strictly separate from view state). */
      getFileFacts(uri: string): FileFactsIR | null;
      /** Shared content-addressed FileFactsStore with target-keyed dependent alias invalidation. */
      getFileFactsStore(): FileFactsStore;
      getCurrentRequestEpoch(): number;
      /** @deprecated Prefer getCurrentRequestEpoch */
      getCurrentBeat(): number;
      getDocument(uri: string): DocumentState | null;
      getDocumentText(uri: string, filePath: string | null): Promise<string | null>;
      private ensureDocument;
      private parseDocument;
      /** Parse @name: ~"./path" entries from .spw/shelves.spw using token stream */
      private loadShelves;
      /** Parse ^subroot[name]{ ... } from topology.spw using token stream */
      private loadTopology;
      /** Parse ^category[name]{ subroots: [...] } from editing.spw using token stream */
      private loadEditing;
      private scanning;
      /**
       * Settles once the scan in progress, if any, has finished. A workspace-wide
       * reader waits on it so it reuses the scan's parses instead of racing it.
       */
      scanSettled(): Promise<void>;
      scanWorkspace(): Promise<void>;
      private scan;
      private collectSpwFiles;
      private nameMapFor;
      private addAnnotation;
      /**
       * Whether a file belongs in the workspace index: no directory between the
       * workspace root and the file is one the walk skips. A file outside the root
       * keeps the old behaviour and is indexed when opened.
       */
      inIndexScope(filePath: string): boolean;
      /** Drop one file's annotations, frames, citations, and selector definitions. */
      private forgetFile;
      /** Drop every indexed file under a directory that was deleted; returns how many. */
      forgetFilesUnder(dirPath: string): number;
      /** Re-read a file from disk and refresh its annotation and frame index entries. */
      refreshFileAnnotations(filePath: string): Promise<void>;
      private rememberCitations;
      /** Citations in a workspace file's text, parsed at most once per content. */
      citationsFor(filePath: string, text: string): SpwSelectorHit[];
      private removeAnnotationsForFile;
      private addFrame;
      private removeFramesForFile;
      /** Particle and datum entries named `name`; appositions are read through `lookupAppositions`. */
      lookupAnnotation(name: string): AnnotationEntry[];
      /** Every `~#name(…)` apposition, whatever its reading. */
      lookupAppositions(name: string): AnnotationEntry[];
      /**
       * Particles and data match on their name, appositions on their reading only:
       * every `~#lens(…)` is named `lens`, and matching that name would bury the
       * `#:lens` entries under a caller's cap. Ranked so a cap cuts readings
       * first: exact names, then partial names, then readings, each in index order.
       */
      searchAnnotations(query: string): AnnotationEntry[];
      /**
       * Every `~#name(…)` apposition that states the same reading. Readings are
       * compared through `normalizeReading`, so `living_system` and `Living System`
       * count as one recurring lens rather than two one-offs.
       */
      lookupReading(name: string, body: string): AnnotationEntry[];
      annotationsForFile(filePath: string): AnnotationEntry[];
      allAnnotationNames(): string[];
      allAnnotations(): AnnotationEntry[];
      searchFrames(query: string): FrameEntry[];
      framesForFile(filePath: string): FrameEntry[];
      getContextAtPosition(uri: string, position: {
          line: number;
          character: number;
      }): DocumentLineContext | null;
      /** Compute co-occurrence: annotations that appear in the same file. Appositions are readings, not concepts, and stay out. */
      coOccurrences(name: string): Map<string, number>;
      /** Top N co-occurring annotations sorted by frequency */
      topCoOccurrences(name: string, limit?: number): Array<{
          name: string;
          count: number;
      }>;
      private extractSelectorDefs;
      getSelectorDef(name: string): SelectorDefinition | null;
      private parseProjectionGraph;
      getProjections(): ProjectionEntry[];
      getProjectionForFile(filePath: string): ProjectionEntry | null;
      getProjectionsFromSpecOwner(filePath: string): ProjectionEntry[];
      getSubrootForFile(filePath: string): string | null;
      getCacheTierForFile(filePath: string): string;
      /** Which editing category does a file belong to? (macro/measurement/prose/runtime) */
      getCategoryForFile(filePath: string): string | null;
      /** Which workspace plane owns this file? */
      getWorkspacePlaneForFile(filePath: string): string | null;
      /** True if the file lives in the generated projection surface (.spw/gen/) */
      isGeneratedFile(filePath: string): boolean;
      /** The parsed shelf roots from shelves.spw (name → absolute path). */
      getShelfRoots(): Map<string, string>;
      formatDocument(text: string): string;
      formatRange(text: string, options?: {
          ensureFinalNewline?: boolean;
      }): string;
      getSpiritSequence(): string;
      getSpiritPhaseForSigil(sigil: string): string | null;
      getSigilSemantic(sigil: string): SigilSemantic | null;
      getWorkspaceRoot(): string;
      setWorkspaceRoot(root: string): void;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-lsp/src/spw-selector" {
  /**
   * Spw Selector — LSP Bridge
   *
   * Citations come from the parser. `~"path"`, `~<path>` and `@root/path` are
   * the PathRef and Reference nodes the seed builds, so a path written inside a
   * string, a backtick phrase or a comment is text and never a citation. The
   * text fallback runs only over what the parser could not structure — a prose
   * fallback, an unconsumed tail, a parse that threw — and every hit it finds
   * there carries `recovered: true`.
   *
   * Span contract: startOffset/endOffset and startCharacter/endCharacter are
   * half-open [start, end) — end is exclusive, matching LSP Range semantics.
   * Spans are source offsets of the node itself, mapped back through a dialect
   * that rewrote whitespace before parsing.
   *
   * Labeled form `~<label>"path"` is an LSP compatibility projection: the seed
   * reads it as an operation on a capsule followed by a string, not a PathRef.
   * It is read from the parser's token stream, so it shares the parser's
   * knowledge of where strings and comments begin.
   */
  import { type ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type SpwSelectorKind = 'pathRef' | 'rootRef';
  /** Half-open span: endOffset / endCharacter are exclusive (LSP-compatible). */
  export interface SpwSelectorSpan {
      startOffset: number;
      /** Exclusive byte/code-unit offset (one past last included character). */
      endOffset: number;
      startLine: number;
      startCharacter: number;
      endLine: number;
      /** Exclusive character on endLine (LSP Range.end.character). */
      endCharacter: number;
  }
  export interface SpwSelectorHit {
      kind: SpwSelectorKind;
      raw: string;
      span: SpwSelectorSpan;
      target: string;
      root?: string;
      /**
       * Read by the text fallback from source the parser could not structure.
       * A recovered hit is a guess at a citation, not one the grammar vouches for.
       */
      recovered?: boolean;
  }
  /** True when angle-bracket content is a navigable path, not a label or pattern. */
  export function isAnglePathLike(inner: string): boolean;
  /**
   * Path and root citations in a document, in source order.
   *
   * Pass the document's existing parse to skip a second one; `null` means the
   * parse threw, and the whole document is read by the text fallback.
   */
  export function selectPathRefs(source: string, parsed?: ParseOutput | null): SpwSelectorHit[];
  export function findPathRefAtPosition(hits: SpwSelectorHit[], line: number, character: number): SpwSelectorHit | null;
}

declare module "spw-release:2026.12.27/workbench/spw-lsp/src/types" {
  /**
   * LSP Type Definitions
   *
   * Shared interfaces for the Spw language server protocol implementation.
   */
  export interface LspPosition {
      line: number;
      character: number;
  }
  export interface LspRange {
      start: LspPosition;
      end: LspPosition;
  }
  export interface LspLocation {
      uri: string;
      range: LspRange;
  }
  export interface LspDiagnostic {
      range: LspRange;
      severity: number;
      source: string;
      message: string;
  }
  export interface LspSymbolInfo {
      name: string;
      kind: number;
      location: LspLocation;
      containerName?: string;
  }
  export interface LspDocumentSymbol {
      name: string;
      detail: string;
      kind: number;
      range: LspRange;
      selectionRange: LspRange;
      children?: LspDocumentSymbol[];
  }
  export interface LspCompletionItem {
      label: string;
      kind: number;
      detail?: string;
      insertText?: string;
      insertTextFormat?: number;
      sortText?: string;
      /** Text the client filters against; defaults to label. */
      filterText?: string;
      /** Replaces a range instead of inserting at the cursor (wins over insertText). */
      textEdit?: LspTextEdit;
  }
  export interface LspCodeLens {
      range: LspRange;
      command?: {
          title: string;
          command: string;
          arguments?: any[];
      };
  }
  export interface LspHover {
      contents: {
          kind: 'markdown';
          value: string;
      };
      range?: LspRange;
  }
  export interface LspCodeAction {
      title: string;
      kind?: string;
      edit?: LspWorkspaceEdit;
      command?: {
          title: string;
          command: string;
          arguments?: any[];
      };
  }
  export interface LspTextEdit {
      range: LspRange;
      newText: string;
  }
  export interface LspInlayHint {
      position: LspPosition;
      label: string;
      kind?: 1 | 2;
      tooltip?: string;
      paddingLeft?: boolean;
      paddingRight?: boolean;
  }
  export interface LspDocumentHighlight {
      range: LspRange;
      kind?: 1 | 2 | 3;
  }
  export interface LspFoldingRange {
      startLine: number;
      endLine: number;
      kind?: string;
  }
  export interface LspPrepareRenameResult {
      range: LspRange;
      placeholder: string;
  }
  export interface LspWorkspaceEdit {
      changes: Record<string, LspTextEdit[]>;
  }
  export interface JsonRpcRequest {
      jsonrpc: '2.0';
      id?: number | string;
      method: string;
      params?: any;
  }
  export interface JsonRpcResponse {
      jsonrpc: '2.0';
      id: number | string | null;
      result?: any;
      error?: {
          code: number;
          message: string;
          data?: any;
      };
  }
  export interface SpwConfig {
      inlayHints?: {
          paths?: boolean;
          annotations?: boolean;
          frames?: boolean;
      };
      diagnostics?: {
          unresolvedRefs?: 'error' | 'warning' | 'hint' | 'off';
          staleProjections?: boolean;
      };
      roots?: Record<string, string>;
      workspace?: {
          exclude?: string[];
      };
      formatOnSave?: boolean;
  }
  export const DEFAULT_CONFIG: {
      inlayHints: {
          paths: true;
          annotations: true;
          frames: true;
      };
      diagnostics: {
          unresolvedRefs: "warning";
          staleProjections: true;
      };
      roots: {};
      workspace: {
          exclude: string[];
      };
      formatOnSave: false;
  };
  export type RootMap = Record<string, string>;
  /** LSP SymbolKind constants */
  export const SK: {
      readonly Module: 2;
      readonly Property: 7;
      readonly Event: 24;
      readonly Boolean: 17;
      readonly Key: 20;
      readonly Enum: 10;
      readonly Interface: 11;
      readonly Variable: 13;
      readonly Struct: 23;
      readonly Folder: 19;
      readonly File: 1;
  };
  /** LSP CompletionItemKind constants */
  export const CK: {
      readonly Folder: 19;
      readonly File: 17;
      readonly Keyword: 14;
      readonly Reference: 18;
      readonly Field: 5;
      readonly Variable: 6;
      readonly Interface: 8;
      readonly Value: 12;
      readonly EnumMember: 20;
  };
  export interface TextDocumentIdentifier {
      uri: string;
  }
  export interface TextDocumentPositionParams {
      textDocument: TextDocumentIdentifier;
      position: LspPosition;
  }
  export interface DocumentParams {
      textDocument: TextDocumentIdentifier;
  }
  export interface HoverParams extends TextDocumentPositionParams {
  }
  export interface DefinitionParams extends TextDocumentPositionParams {
  }
  export interface CompletionParams extends TextDocumentPositionParams {
  }
  export interface ReferencesParams extends TextDocumentPositionParams {
      context?: {
          includeDeclaration?: boolean;
      };
  }
  export interface RenameParams extends TextDocumentPositionParams {
      newName: string;
  }
  export interface CodeActionParams {
      textDocument: TextDocumentIdentifier;
      range: LspRange;
      context: {
          diagnostics: LspDiagnostic[];
          only?: string[];
      };
  }
  export interface DocumentFormattingParams {
      textDocument: TextDocumentIdentifier;
      options: {
          tabSize: number;
          insertSpaces: boolean;
      };
  }
  export interface DocumentRangeFormattingParams extends DocumentFormattingParams {
      range: LspRange;
  }
  export interface InlayHintParams {
      textDocument: TextDocumentIdentifier;
      range: LspRange;
  }
  import type { ServerIndex } from "spw-release:2026.12.27/workbench/spw-lsp/src/server-index";
  import type { SpwSelectorHit } from "spw-release:2026.12.27/workbench/spw-lsp/src/spw-selector";
  export interface HandlerDeps {
      serverIndex: ServerIndex;
      config: Required<SpwConfig>;
      workspaceRoot: string;
      /** The forms a revision id takes in this workspace (git SHA-1 or SHA-256 hex, jj change ids), detected from its files. */
      revisionIdForms?: readonly ('git_sha1' | 'git_sha256' | 'jj_change')[];
      pathFromUri(uri: string): string | null;
      uriFromPath(filePath: string): string;
      resolveReferencePath(hit: SpwSelectorHit, source: string, docPath: string, options?: {
          allowDirectory?: boolean;
      }): Promise<string | null>;
      suggestNearbyReference(hit: SpwSelectorHit, source: string, docPath: string): Promise<string | null>;
      defaultRoots(fileDir: string): RootMap;
      mergeRoots(source: string, fileDir: string): RootMap;
      getDocumentText(uri: string): Promise<string | null>;
      getWorkspaceSpwFiles(): Promise<string[]>;
      mapWithConcurrency<T, R>(items: T[], concurrency: number, mapper: (item: T) => Promise<R>): Promise<R[]>;
      sendNotification(method: string, params: any): void;
      log(message: string): void;
      /** Ask the client to re-request code lenses; absent or a no-op when it cannot be asked. */
      refreshCodeLenses?(): void;
      trialRunSpw(source: string, uri: string): any;
      getRuntimeTrialCacheStats?(): {
          size: number;
          uris: string[];
      };
      clearRuntimeTrialCache?(uri?: string): number;
      loadObservableState(): Promise<Record<string, any>>;
      observableState: Record<string, any> | null;
      observableStateLoadedAt: number;
  }
  export interface SpwActivityParams {
      textDocument?: TextDocumentIdentifier;
  }
  /** @deprecated Prefer SpwActivityParams */
  export type SpwBeatParams = SpwActivityParams;
  export interface SpwActivitySurfaceStatus {
      uri: string;
      visits: number;
      lastWriteEpoch: number;
      lastAccessEpoch: number;
      /** requestEpoch − lastAccessEpoch (protocol traffic, not wall time). */
      accessAgeRequests: number;
  }
  /** @deprecated Prefer SpwActivitySurfaceStatus */
  export type SpwBeatSurfaceStatus = SpwActivitySurfaceStatus;
  export interface SpwActivityResult {
      requestEpoch: number;
      activeDocuments: number;
      surface?: SpwActivitySurfaceStatus;
  }
  /** @deprecated Prefer SpwActivityResult */
  export type SpwBeatResult = SpwActivityResult;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/index" {
  export type { RegisterAccessMode, ContainerAffinity, RegisterDescriptor, RuntimeValence, RuntimeScalar, RuntimeRecord, RuntimePacket, RuntimeValue, ScopeFrame, RegisterPhase, RegisterPhaseAlias, RegisterPhaseInput, Liminality, PhaseFacet, PhaseEnvelope, RegisterAddress, RegisterMeta, RegisterEntry, RegisterSnapshot, RegisterWriteOptions, } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export { PHASE_ORDER, LIMINALITY_ORDER, normalizeRegisterPhase, } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export { OPERATOR_AFFINITIES, BOUNDARY_AFFINITIES, BRACE_AFFINITIES, COUPLING_KIND_BY_SURFACE, BRACE_COUPLING_KIND, DEFAULT_REGISTER_DESCRIPTOR, descriptorForKey, couplingKindForSurface, couplingKindForBrace, couplingDescriptorForSurface, couplingDescriptorForBrace, } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/type-affinities";
  export { RegisterBank } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/register-bank";
  export { BeatCache, cacheKey, type CacheTier, type BeatCacheOptions, type BeatCacheEntry, type BeatCacheStats, } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-cache";
  export { estimateCellCost, evictionScore, isProtectedKey, liminalityRank, phaseRank, planEviction, reportMemoryPressure, stripEarlyFacets, type MemoryBudget, type MemoryPressureReport, type EvictionPlan, type FacetEviction, type CellEviction, type ScoredCell, } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-policy";
  export { PART_LENS, rememberParts, staleParts, partHashInBank, rememberedPartKeys, readRememberedPart, type RememberPartsOptions, type StalePartEntry, type RememberedPartView, } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/part-memory";
  export { bridgeRegisterLiminality, applyRegisterBridgeEffect, parseSubstrateMetaSurface, REGISTER_LIMINALITY_BRIDGE_PROFILE, type LiminalityBridgeResult, } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/liminality-bridge";
  export type { RuntimeStage, RuntimeTraceDetail, RuntimeTracePolicy, RuntimeTraceCounts, RuntimeTrace, RuntimeInterpreterOptions, RuntimeInterpretation, } from "spw-release:2026.12.27/workbench/spw-runtime/src/interpreter/types";
  export { RUNTIME_TRACE_POLICIES, resolveRuntimeTracePolicy } from "spw-release:2026.12.27/workbench/spw-runtime/src/interpreter/types";
  export { interpretSeed } from "spw-release:2026.12.27/workbench/spw-runtime/src/interpreter/interpreter";
  export type { RuntimeIssue, RuntimeTelemetry, RunSpwOptions, RunSpwSuccess, RunSpwFailure, RunSpwResult, } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/types";
  export { runSpw } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/run-spw";
  export type { StageName, Precipitate, PipelineProjection, AnyPrecipitate, CollectedPrecipitates, DesugarPrecipitate, ParsePrecipitate, NormalizePrecipitate, InterpretPrecipitate, } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/stages";
  export { STAGE_ORDER, runSpwStepped, collectPrecipitates, buildProjection, precipitateToSpw, projectionToSpw, } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/stages";
  export type { RegisterEvent, RegisterEventKind, Resonance, ResonanceType, SubstrateHandler, } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  export { Substrate } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  export { detectResonances } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/resonance";
  export { type StabilityChannel, type EffectCeiling, type ChannelPolicy, type ChargeCarrierKind, type ChargeState, type ChargeProvenance, type ChargePacket, type CrawlVerb, type CrawlLens, type CrawlStep, type CrawlPlan, type ConsumerContext, type ConsumerMode, type FixityKind, type BracePhraseId, type PhraseHit, CHANNEL_POLICIES, REGIONAL_OCEAN_DIALECT, CORE_BRACE_PHRASES, isStabilityChannel, resolveChannelPolicy, channelAllowsDialect, channelAllowsCrawlVerb, channelCacheParts, makeValueCharge, makeSubjectCharge, makeSubstrateCharge, portabilityHint, isLeakyPortable, localIdCacheKey, applyCrawlVerbToState, assertCrawlAllowed, planLinearCrawl, stepCharge, consumerContextFromMount, consumerContextCanonical, consumerContextOcean, isInfrastructurePath, scanBracePhrases, phraseOptKey, countPhrasesById, prepareSource, type PrepareSourceOptions, type PreparedSource, PATH_RECEIPT_VERSION, PREPARE_PRODUCER_SCHEMA, type PathReceipt, hashSourceBytes, buildPathReceipt, formatPathReceiptSpw, MEDIUM_MATRIX_VERSION, type RuntimeMedium, resolveRuntimeMedium, mediumMatrixSnapshot, formatRuntimeMediumSpw, countFixity, phraseKeysForHits, HotRuntimeSession, createHotSession, type HotSessionOptions, type HotEvalOptions, type HotEvalRecord, type HotInspectRecord, type HotCiteHandle, resolveDialectPolicy, resolveProductCacheTier, DIALECT_RUNTIME_POLICIES, type DialectRuntimePolicy, type OptHandleId, measureProbes, measureSubstrate, measureProbesAndSubstrate, type ProbeHit, type SubstrateMeasure, type ProbeMeasureReport, runSenseCycle, type SenseCycleStepId, type SenseCycleSurface, type SenseCycleOptions, type CycleStepReceipt, type CycleCard, type SenseCycleResult, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/index";
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/interpreter/interpreter" {
  import { type SeedNode, type ONFNode } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import { RegisterBank } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/register-bank";
  import type { RuntimeInterpretation, RuntimeInterpreterOptions } from "spw-release:2026.12.27/workbench/spw-runtime/src/interpreter/types";
  /** Prepare the ONF once so the pipeline can expose it before evaluation. */
  export function prepareSeedInterpretation(ast: SeedNode, options?: RuntimeInterpreterOptions, registers?: RegisterBank): {
      onf: ONFNode;
      interpret(): RuntimeInterpretation;
  };
  export function interpretSeed(ast: SeedNode, options?: RuntimeInterpreterOptions, registers?: RegisterBank): RuntimeInterpretation;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/interpreter/types" {
  import type { ONFNode, ONFValueProjectionReceipt, SeedNode } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { RegisterSnapshot, RuntimeValue } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export type RuntimeStage = 'normalize' | 'interpret';
  export type RuntimeTraceDetail = 'stage' | 'evaluation';
  export const RUNTIME_TRACE_POLICIES: readonly [
      "none",
      "stages",
      "evaluation"
  ];
  export type RuntimeTracePolicy = (typeof RUNTIME_TRACE_POLICIES)[number];
  export interface RuntimeTraceCounts {
      generated: number;
      retained: number;
  }
  export interface RuntimeTrace {
      stage: RuntimeStage;
      detail: RuntimeTraceDetail;
      message: string;
      at: string;
  }
  export interface RuntimeInterpreterOptions {
      tracePolicy?: RuntimeTracePolicy;
      /** @deprecated Prefer tracePolicy; false maps to none and true to evaluation. */
      captureTrace?: boolean;
  }
  export function resolveRuntimeTracePolicy(options: RuntimeInterpreterOptions): RuntimeTracePolicy;
  export interface RuntimeInterpretation {
      ast: SeedNode;
      onf: ONFNode;
      /** Present when the current evaluator omits structural postfix attachments. */
      valueProjection?: ONFValueProjectionReceipt;
      value: RuntimeValue;
      registers: RegisterSnapshot;
      traces: RuntimeTrace[];
      tracePolicy: RuntimeTracePolicy;
      traceCounts: RuntimeTraceCounts;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/mount-resolution" {
  /**
   * Where a mounted consumer's Spw roots resolve: the shape site-install.ts reads
   * from disk. Kept apart from that reader, which needs node:fs, so the package
   * root can name the shape (session/consumer.ts) and stay type-checkable in a
   * browser build with no Node types installed.
   */
  export interface SpwMountResolution {
      siteRoot: string;
      spwRoot: string;
      mountFile: string;
      trackedVersion: string | null;
      workbenchRoot: string;
      specRoot: string | null;
      cliRoot: string | null;
      lspRoot: string | null;
      engagedSurfaces: string[];
      resolutionPaths: string[];
  }
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/resonance" {
  /**
   * Resonance Detector
   *
   * Scans a substrate's event log for emergent coupling between register entries.
   * Runs after A-line pipeline completes — discovers implicit relationships
   * that were not explicitly declared via <> coupling.
   *
   * @spw:portable:runtime[layer=pipeline,system=resonance-detector,extract=candidate,basis=no-dom|pure-analysis] - No DOM or app-specific imports allowed
   * @spw:seed:scaffold[system=resonance-detector,extract=candidate,density=sparse,basis=event-log|pure-analysis] - Event-log scaffold is promising but not yet a standalone kernel
   */
  import { Substrate } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  import type { RegisterEvent, Resonance } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  /**
   * Scan a substrate's event log and detect all resonances.
   */
  export function detectResonances(substrate: Substrate | readonly RegisterEvent[]): Resonance[];
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/run-spw" {
  import type { RunSpwOptions, RunSpwResult } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/types";
  /**
   * Run the full Spw pipeline in one shot.
   * Internally uses the stage-stepping generator for consistency.
   */
  export function runSpw(source: string, options?: RunSpwOptions): RunSpwResult;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/stages" {
  /**
   * Stage-Stepping Pipeline
   *
   * A generator-based pipeline that yields a Precipitate per transformation pass.
   * Each precipitate captures what "fell out" of the stage — input, output,
   * register snapshot, and a human-readable delta summary.
   *
   * Vocabulary:
   *   Stage       — a named transformation pass (desugar, parse, normalize, interpret)
   *   Precipitate — the artifact produced by a stage
   *   Projection  — a view of one stage's output through another stage's lens
   *
   * @spw:portable:runtime[layer=pipeline,system=stage-pipeline,extract=blocked,basis=no-dom|register-snapshot,blocker=register-coupling] - No DOM or app-specific imports allowed
   * @spw:extract:blocked[system=stage-pipeline,blocker=register-coupling,basis=register-snapshot] - RegisterBank coupling still blocks clean extraction
   */
  import type { SeedNode, ONFNode, ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { RegisterSnapshot, RuntimeValue } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  import type { RunSpwOptions, RunSpwResult, RuntimeTelemetry } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/types";
  export type StageName = 'desugar' | 'parse' | 'normalize' | 'interpret';
  /** @spw:axis[layer=signal|pattern|flow|structure] - Canonical pipeline progression sequence. */
  export const STAGE_ORDER: readonly StageName[];
  /**
   * A precipitate is what falls out of a transformation stage.
   * @spw:axis[representation=syntactic|semantic] - Artifact capture per stage.
   */
  export interface Precipitate<T = unknown> {
      /** Which stage produced this */
      stage: StageName;
      /** ISO timestamp of completion */
      at: string;
      /** What went into the stage */
      input: unknown;
      /** What fell out */
      output: T;
      /** Register state snapshot after this stage (only for interpret) */
      registersAfter?: RegisterSnapshot;
      /** Human-readable summary of what changed */
      delta: string;
  }
  /**
   * A projection is a collection of precipitates keyed by stage.
   * Allows cross-stage comparison of the same source.
   */
  export type PipelineProjection = {
      [K in StageName]?: Precipitate;
  };
  export interface DesugarPrecipitate extends Precipitate<string> {
      stage: 'desugar';
      input: string;
      output: string;
  }
  export interface ParsePrecipitate extends Precipitate<ParseOutput<SeedNode>> {
      stage: 'parse';
      input: string;
      output: ParseOutput<SeedNode>;
  }
  export interface NormalizePrecipitate extends Precipitate<ONFNode> {
      stage: 'normalize';
      input: SeedNode;
      output: ONFNode;
  }
  export interface InterpretPrecipitate extends Precipitate<RuntimeValue> {
      stage: 'interpret';
      input: ONFNode;
      output: RuntimeValue;
      registersAfter: RegisterSnapshot;
  }
  export type AnyPrecipitate = DesugarPrecipitate | ParsePrecipitate | NormalizePrecipitate | InterpretPrecipitate;
  export interface CollectedPrecipitates {
      precipitates: AnyPrecipitate[];
      result: RunSpwResult;
      telemetry: RuntimeTelemetry;
  }
  /**
   * Stage-stepping pipeline. Yields a Precipitate after each transformation pass.
   * Stage products are borrowed for inspection. Treat the ONF as read-only:
   * continuing the iterator evaluates that same object.
   *
   * Usage:
   *   for (const precipitate of runSpwStepped(source)) {
   *     console.log(precipitate.stage, precipitate.delta)
   *   }
   */
  export function runSpwStepped(source: string, options?: RunSpwOptions): Generator<AnyPrecipitate, RunSpwResult, void>;
  /**
   * Collect all precipitates from a pipeline run.
   * Returns both the precipitates and the final result.
   */
  export function collectPrecipitates(source: string, options?: RunSpwOptions): CollectedPrecipitates;
  /**
   * Build a projection map from a set of precipitates.
   */
  export function buildProjection(precipitates: AnyPrecipitate[]): PipelineProjection;
  /**
   * Render a precipitate's state as an operable Spw expression.
   *
   * Each stage renders differently:
   *   desugar   → identity (already Spw source)
   *   parse     → AST as annotation frame tree
   *   normalize → ONF as canonical σ(args)[reg=...] form
   *   interpret → register entries as $[key] expressions
   */
  export function precipitateToSpw(p: AnyPrecipitate): string;
  /**
   * Coagulate an entire projection into a single aggregate Spw frame.
   * Applies the operational sequence: desugar | parse | normalize | interpret
   */
  export function projectionToSpw(precipitates: AnyPrecipitate[]): string;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate" {
  /**
   * Substrate — a processing context where register events are dispatched.
   *
   * The structural substrate (A-line pipeline) is batch and sequential.
   * Additional substrates add event-driven and resonance processing.
   *
   * Vocabulary:
   *   Substrate  — surface where events are processed
   *   Bind       — attach a handler to a substrate (~ deferral = substrate binding)
   *   Emit       — dispatch a register event to bound handlers
   *   Drain      — consume all accumulated events
   *   Resonance  — emergent coupling discovered between register entries
   *
   * @spw:portable:runtime[layer=pipeline,system=event-substrate,extract=candidate,basis=no-dom|event-log] - No DOM or app-specific imports allowed
   * @spw:seed:starter[system=event-substrate,extract=candidate,next=resonance,density=sparse] - Event substrate is a viable sparse base for later extraction
   */
  import type { RegisterId, RegisterMeta, RegisterPhase, RuntimeValence, RuntimeValue } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export type RegisterEventKind = 'write' | 'couple' | 'phase-advance' | 'mark';
  export interface RegisterEvent {
      /** What happened */
      kind: RegisterEventKind;
      /** Which register key was affected */
      key: RegisterId;
      /** Value after the event */
      value: RuntimeValue;
      /** Phase at time of event (if applicable) */
      phase?: RegisterPhase;
      /** Source/agent that produced this event */
      source?: string;
      /** Operator semantics for the write that produced this event */
      operator?: RegisterMeta['operator'];
      /** Active valence on this write, if any */
      valence?: RuntimeValence[];
      /** Register role for this write, if any */
      registerRole?: RegisterMeta['registerRole'];
      /** Semantic frames captured for this write, if any */
      semanticFrames?: RegisterMeta['semanticFrames'];
      /** ISO timestamp */
      at: string;
      /** For 'couple' events: the other key in the coupling */
      coupledWith?: RegisterId;
  }
  export type ResonanceType = 'value-echo' | 'phase-sync' | 'frequency-lock' | 'implicit-couple';
  export interface Resonance {
      /** The two register keys that resonate */
      keys: [
          RegisterId,
          RegisterId
      ];
      /** What kind of resonance was detected */
      type: ResonanceType;
      /** How strong the resonance is (0–1) */
      strength: number;
      /** Human-readable evidence string */
      evidence: string;
  }
  export type SubstrateHandler = (event: RegisterEvent) => void;
  export class Substrate {
      readonly name: string;
      private readonly events;
      private readonly bindings;
      constructor(name?: string);
      /**
       * Emit a register event.
       * @spw:axis[layer=flow] - Event-driven dispatch stream.
       */
      emit(event: RegisterEvent): void;
      /**
       * Bind a handler to a pattern.
       * @spw:axis[layer=pattern] - Structural coupling via handlers.
       */
      bind(pattern: string, handler: SubstrateHandler): void;
      /**
       * Remove all handlers for a pattern.
       */
      unbind(pattern: string): void;
      /**
       * Drain all accumulated events, returning them and clearing the log.
       */
      drain(): RegisterEvent[];
      /**
       * Clone the accumulated events without consuming them.
       * `start` lets callers capture only the events emitted during a single run.
       */
      snapshot(start?: number): RegisterEvent[];
      /**
       * Peek at events without consuming them.
       */
      peek(): readonly RegisterEvent[];
      /**
       * Number of accumulated events.
       */
      get eventCount(): number;
      /**
       * Number of active bindings.
       */
      get bindingCount(): number;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/types" {
  import type { ParseEventPolicy, ParseOutput, SeedNode } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { RuntimeInterpretation, RuntimeTracePolicy } from "spw-release:2026.12.27/workbench/spw-runtime/src/interpreter/types";
  import type { RegisterBank } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/register-bank";
  import type { AnyPrecipitate } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/stages";
  import type { RegisterEvent, Resonance, Substrate } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  export interface RuntimeIssue {
      stage: 'desugar' | 'parse' | 'normalize' | 'interpret';
      message: string;
  }
  export interface RuntimeTelemetry {
      events: RegisterEvent[];
      resonances: Resonance[];
  }
  export interface RunSpwOptions {
      desugar?: boolean;
      parseEventPolicy?: ParseEventPolicy;
      runtimeTracePolicy?: RuntimeTracePolicy;
      /** @deprecated Prefer runtimeTracePolicy. */
      captureTrace?: boolean;
      registers?: RegisterBank;
      substrate?: Substrate;
      /** File path for dialect path-defaults and stack resolve. */
      path?: string;
      /** Force dialect id (Spw.b|l|m|…). */
      dialect?: string;
      /**
       * When true (default), parse() auto-detects dialect and preprocesses.
       * Set false when caller already ran prepareSource / HotSession.
       */
      autoDialect?: boolean;
      /** Stability channel for telemetry / future gates (not yet effect-enforcing here). */
      channel?: string;
  }
  export interface RunSpwSuccess {
      success: true;
      source: string;
      parse: ParseOutput<SeedNode>;
      runtime: RuntimeInterpretation;
      telemetry: RuntimeTelemetry;
      /** Per-stage precipitates from the pipeline run */
      precipitates?: AnyPrecipitate[];
      /** Dialect reported by parse when autoDialect / options applied. */
      dialect?: string;
      channel?: string;
  }
  export interface RunSpwFailure {
      success: false;
      source: string;
      parse: ParseOutput<SeedNode>;
      issues: RuntimeIssue[];
      telemetry: RuntimeTelemetry;
      dialect?: string;
      channel?: string;
  }
  export type RunSpwResult = RunSpwSuccess | RunSpwFailure;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels" {
  /**
   * Stability / effect channels — permission walls orthogonal to dialect geometry.
   *
   * Channel decides what may be parsed, crawled, and discharged; dialect decides
   * how source is shaped. Cache keys must include both.
   *
   * @see docs/theory/spw/brace-charge-crawl.spw
   * @see .spw/biome/ocean/algos/cache.spw
   */
  import type { CacheTier } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-cache";
  /** Named stability / consumer / regional walls. */
  export type StabilityChannel = 'stable' | 'trial' | 'draft' | 'live' | 'experimental' | 'consumer' | 'ocean';
  /** Effect ceiling labels (plan → host). Soft enum for greenfield. */
  export type EffectCeiling = 'l0' | 'l1' | 'l2' | 'none';
  export interface ChannelPolicy {
      id: StabilityChannel;
      /** Dialects allowed to drive preprocess/parse under this channel. */
      allowDialects: readonly string[];
      /** Crawl verbs permitted (empty = all). */
      allowCrawlVerbs: readonly string[];
      /** Max effect grade for discharge / host write. */
      effectCeiling: EffectCeiling;
      /** Default BeatCache tier for products under this channel. */
      cacheDefaultTier: CacheTier;
      /** Human note for doctor / help. */
      note: string;
  }
  /** Regional ocean dense tag — not a core dialect id until graduated. */
  export const REGIONAL_OCEAN_DIALECT = "Spw.o";
  /**
   * Greenfield policy table. Prefer editing here over scattering if/else in CLI.
   * Not frozen — consumer packs may overlay via resolveChannelPolicy later.
   */
  export const CHANNEL_POLICIES: Record<StabilityChannel, ChannelPolicy>;
  export function isStabilityChannel(value: string): value is StabilityChannel;
  export function resolveChannelPolicy(channel: StabilityChannel | string | undefined, fallback?: StabilityChannel): ChannelPolicy;
  export function channelAllowsDialect(policy: ChannelPolicy, dialect: string): boolean;
  export function channelAllowsCrawlVerb(policy: ChannelPolicy, verb: string): boolean;
  /** Extend cacheKey parts with channel (and optional lens). */
  export function channelCacheParts(parts: {
      channel?: StabilityChannel | string;
      lens?: string;
      dialect?: string;
      fileHash?: string;
      extra?: string;
  }): {
      channel?: string;
      dialect?: string;
      fileHash?: string;
      extra?: string;
  };
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/charge" {
  /**
   * Portable charge carriers — value · subject · substrate.
   *
   * Valence (boon/bane/…) is material *quality*. Charge here is field quantity:
   * what crawls, caches, and crystallizes across hosts.
   *
   * @see docs/theory/spw/brace-charge-crawl.spw
   * @see docs/theory/spw/valence-architecture.spw
   */
  import type { RuntimeValue } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  /** How charge is carried across CLI / session / envelope. */
  export type ChargeCarrierKind = 'value' | 'subject' | 'substrate';
  /** Lifecycle of a charge quantum. */
  export type ChargeState = 'latent' | 'potentiated' | 'bound' | 'mobile' | 'discharged' | 'shielded';
  export interface ChargeProvenance {
      /** Subject uri or root id when known. */
      subject?: string;
      /** Substrate / session id when known. */
      substrate?: string;
      /** contentHash of source that produced the value. */
      contentHash?: string;
      /** Dialect at production. */
      dialect?: string;
      /** Channel at production. */
      channel?: string;
      /** Beat when sealed. */
      bornBeat?: number;
  }
  /**
   * Portable charge packet. Prefer always filling provenance when exporting.
   */
  export interface ChargePacket {
      kind: ChargeCarrierKind;
      state: ChargeState;
      /** Collapsed product when kind=value (or snapshot of subject). */
      value?: RuntimeValue;
      /** Address / pathref / register key for subject. */
      address?: string;
      provenance: ChargeProvenance;
  }
  export function makeValueCharge(value: RuntimeValue, provenance?: ChargeProvenance, state?: ChargeState): ChargePacket;
  export function makeSubjectCharge(address: string, provenance?: ChargeProvenance, state?: ChargeState): ChargePacket;
  export function makeSubstrateCharge(substrateId: string, provenance?: ChargeProvenance, state?: ChargeState): ChargePacket;
  /**
   * Portability score heuristic (0–1) for doctor / envelope hints.
   * Not a physical force — disclosure aid only.
   */
  export function portabilityHint(packet: ChargePacket): number;
  /** True when export is leaky (value without subject/substrate provenance). */
  export function isLeakyPortable(packet: ChargePacket): boolean;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/consumer" {
  /**
   * Consumer-facing session context — mount-aware roots for subject resolve.
   *
   * @see packages/spw-runtime/src/site-install.ts
   * @see docs/theory/spw/brace-charge-crawl.spw
   */
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  import type { SpwMountResolution } from "spw-release:2026.12.27/workbench/spw-runtime/src/mount-resolution";
  export type ConsumerMode = 'canonical' | 'mounted-consumer' | 'biome-regional';
  export interface ConsumerContext {
      mode: ConsumerMode;
      /** Authority root for consumer-owned .spw */
      consumerRoot: string;
      /** Workbench / infrastructure root when mounted (read-only for consumer channel). */
      workbenchRoot?: string;
      /** Active stability channel. */
      channel: StabilityChannel;
      /** Optional regional biome name (ocean, consumer pack id). */
      biome?: string;
      /** Engaged surface ids from mount when present. */
      engagedSurfaces?: readonly string[];
  }
  export function consumerContextFromMount(mount: SpwMountResolution, channel?: StabilityChannel): ConsumerContext;
  export function consumerContextCanonical(root: string, channel?: StabilityChannel): ConsumerContext;
  export function consumerContextOcean(workbenchRoot: string, channel?: StabilityChannel): ConsumerContext;
  /**
   * Whether a write path is infrastructure (refused under consumer channel).
   * Soft heuristic: path under workbenchRoot but not under consumerRoot.
   */
  export function isInfrastructurePath(ctx: ConsumerContext, absPath: string): boolean;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/crawl" {
  /**
   * Crawl verbs and mutating lenses — field maneuvers over SelectionIR regions.
   *
   * @see docs/theory/spw/brace-charge-crawl.spw
   */
  import type { ChargePacket, ChargeState } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/charge";
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  /** Charge-motion verbs for multi-file / multi-depth walks. */
  export type CrawlVerb = 'potentiate' | 'accumulate' | 'distribute' | 'confluence' | 'collate' | 'discharge';
  /** Depth level at which a lens may mutate what identifiers mean. */
  export type CrawlLensLevel = 'file' | 'frame' | 'body' | 'reg' | 'graph';
  export interface CrawlLens {
      level: CrawlLensLevel;
      /** Opaque lens id for cache keys (e.g. stack hash, bias axis). */
      id: string;
      /** Optional operator/valence labels that mutated the lens. */
      labels?: readonly string[];
      /** Bias axis if present. */
      biasAxis?: string;
  }
  export interface CrawlStep {
      depth: number;
      uri?: string;
      verb: CrawlVerb;
      lens: CrawlLens;
      /** Local identifier cache key used at this step. */
      localIdCacheKey: string;
      chargeIn: ChargeState;
      chargeOut: ChargeState;
      /** Channel at step time. */
      channel: StabilityChannel;
      note?: string;
  }
  export interface CrawlPlan {
      verb: CrawlVerb;
      channel: StabilityChannel;
      seed: readonly string[];
      steps: CrawlStep[];
  }
  export interface LocalIdCacheEntry {
      id: string;
      locus: string;
      lensId: string;
      region: string;
  }
  /** Build a stable local-id cache key; lens mutation must change this. */
  export function localIdCacheKey(parts: {
      region: string;
      dialect?: string;
      channel: string;
      lensId: string;
      contentHash?: string;
  }): string;
  export function applyCrawlVerbToState(verb: CrawlVerb, state: ChargeState): ChargeState;
  export function assertCrawlAllowed(channel: StabilityChannel | string, verb: CrawlVerb): {
      ok: true;
  } | {
      ok: false;
      reason: string;
  };
  /**
   * Plan a simple linear crawl: one step per seed uri, same verb, mutating lens by depth index.
   */
  export function planLinearCrawl(options: {
      verb: CrawlVerb;
      channel: StabilityChannel;
      seeds: readonly string[];
      dialect?: string;
      baseLensId?: string;
      labels?: readonly string[];
  }): CrawlPlan | {
      error: string;
  };
  /** Apply verb to a charge packet (state only; value motion is caller’s job). */
  export function stepCharge(packet: ChargePacket, verb: CrawlVerb): ChargePacket;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/dialect-policy" {
  /**
   * Dialect as primary subject — cache, opt handles, resonance, index bias.
   *
   * Channel is a *wall* (who may run); dialect is the *subject* of the work
   * (what form we are learning / optimizing). Cache keys already include both;
   * this table says how long to keep products and which opt handles open.
   *
   * Expertise reward: different dialects train different muscles — plan streams,
   * flow glyphs, hot measure loops, query envelopes — without one flat tier.
   *
   * @see packages/spw-seed/src/dialect/types.ts
   * @see packages/spw-runtime/src/session/channels.ts
   */
  import type { CacheTier } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-cache";
  export type DialectSubjectId = 'Spw.b' | 'Spw.l' | 'Spw.m' | 'Spw.x' | 'Spw.q' | 'Spw.f' | 'Spw.p' | 'Spw.t' | 'Spw.o' | string;
  /** Named opt handles — labels and operator biases as optimization levers. */
  export type OptHandleId = 'parse_reuse' | 'phrase_opt' | 'path_memo' | 'label_opt' | 'bias_rank' | 'schedule_opt' | 'probe_opt' | 'precipitate_cite';
  export interface DialectRuntimePolicy {
      dialect: string;
      /** One-line subject — what this dialect is *about* in the stack. */
      subject: string;
      /** BeatCache tier for evaluate / inspect products. */
      cacheTier: CacheTier;
      /** Geometric resonance weight scheme id. */
      resonanceScheme: 'default' | 'agent' | 'thrift' | string;
      /** Default opt handles when building interconnect for this dialect. */
      optHandles: readonly OptHandleId[];
      /** Index depth bias when hosts walk corpora. */
      indexDepth: 'minimal' | 'standard' | 'full';
      /** Keep inspect cards in-memory (second BeatCache plane). */
      inspectMemory: boolean;
      /** Prefer dimensional handles (labels, bias axes) in field index. */
      dimensionalIndex: boolean;
      /** Learning note — CS literacy this dialect exercises. */
      literacy: string;
      note: string;
  }
  /**
   * Mindful per-dialect policy table.
   * Prefer editing here over scattering dialect ifs in HotSession / CLI / LSP.
   */
  export const DIALECT_RUNTIME_POLICIES: Record<string, DialectRuntimePolicy>;
  export function resolveDialectPolicy(dialect: string | undefined): DialectRuntimePolicy;
  /** Tier when channel and dialect disagree: prefer hotter of the two for live/x. */
  export function resolveProductCacheTier(dialectTier: CacheTier, channelTier: CacheTier): CacheTier;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session-format" {
  /**
   * Dual-read Spw disclosure for hot inspect / cite products.
   *
   * Nested frames per representational-disclosure doctrine.
   */
  import { type Granularity } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  import type { HotCiteHandle, HotInspectRecord } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session-types";
  /** Spw-native inspect surface (not JSON) for agents/humans. */
  export function formatInspectSpw(card: HotInspectRecord, grain: Granularity, pointer: string, options: {
      path?: string;
      channel: StabilityChannel;
  }): string;
  /**
   * Dual-read cite card — uri + mask + grain; pointer is mask facet for follow interop.
   * Soft tags are not first-class; use @bind or ~# cells for human names.
   */
  export function formatCiteSpw(handle: HotCiteHandle, sessionChannel: StabilityChannel): string;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session-types" {
  /**
   * Hot session product types and pure helpers (no session state).
   *
   * Split from hot-session.ts for craft (file budget + single responsibility).
   */
  import { parse, scanFlowProtocol, type DialectId, type GeometricResonanceReport, type GeometryBytecode, type Granularity, type IrRef, type ResolveGranularityInput, type ParseEventPolicy } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { BeatCache, CacheTier } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-cache";
  import type { RunSpwResult } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/types";
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  import type { ConsumerContext } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/consumer";
  import type { PreparedSource } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/prepare";
  import type { PhraseHit, FixityKind } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/phrases";
  import type { RuntimeMedium } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/medium-matrix";
  import type { DialectRuntimePolicy } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/dialect-policy";
  import type { ProbeMeasureReport } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/probe-measure";
  import type { RuntimeTracePolicy } from "spw-release:2026.12.27/workbench/spw-runtime/src/interpreter/types";
  export interface HotSessionOptions {
      channel?: StabilityChannel | string;
      consumer?: ConsumerContext;
      cacheMaxEntries?: number;
      defaultTier?: CacheTier;
      /** Session id for substrate naming. */
      id?: string;
  }
  export interface HotEvalOptions {
      path?: string;
      dialect?: DialectId | string;
      autoDialect?: boolean;
      desugar?: boolean;
      parseEventPolicy?: ParseEventPolicy;
      runtimeTracePolicy?: RuntimeTracePolicy;
      /** @deprecated Prefer runtimeTracePolicy. */
      captureTrace?: boolean;
      /** Force recompute even on cache hit. */
      recompute?: boolean;
      /** Cache tier for this entry. */
      tier?: CacheTier;
      /** Override resonance scheme (else dialect policy / grain). */
      resonanceScheme?: string;
      /** Granularity overrides (depth/plane/follow/disclose). */
      grain?: Partial<ResolveGranularityInput>;
  }
  /** In-memory handle for bytecode / surface cites (point arm). */
  export interface HotCiteHandle {
      ref: IrRef;
      /** Spw dual-read pointer form. */
      pointer: string;
      grain: Granularity;
      source: string;
      path?: string;
      inspect?: HotInspectRecord;
      evaluate?: HotEvalRecord;
  }
  export interface HotEvalRecord {
      /** Hash of prepared source bytes (post-dialect cut). */
      contentHash: string;
      prepared: PreparedSource;
      result: RunSpwResult;
      phrases: PhraseHit[];
      phraseCounts: Record<string, number>;
      cacheHit: boolean;
      atBeat: number;
      dialectPolicy?: string;
  }
  export interface HotInspectRecord {
      /** Hash of prepared source bytes (post-dialect cut). */
      contentHash: string;
      prepared: PreparedSource;
      parse: ReturnType<typeof parse>;
      phrases: PhraseHit[];
      phraseCounts: Record<string, number>;
      /** Act placement histogram — potentiation dual-read. */
      fixityCounts: Record<FixityKind, number>;
      /** phrase×fixity opt keys for combinator caches. */
      phraseKeys: string[];
      /** Resolved channel×dialect medium (agency wall + form medium). */
      medium: RuntimeMedium;
      experimentalRefs: string[];
      flow: ReturnType<typeof scanFlowProtocol>;
      geometric: GeometricResonanceReport;
      probeMeasure: ProbeMeasureReport;
      channel: StabilityChannel;
      cache: ReturnType<BeatCache<unknown>['stats']>;
      dialectPolicy: DialectRuntimePolicy;
      bytecode: GeometryBytecode;
      cacheHit: boolean;
      atBeat: number;
  }
  export function hashContent(source: string): string;
  /** Prefer path receipt preparedHash when present (same algorithm as prepare). */
  export function productHash(prepared: PreparedSource): string;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session" {
  /**
   * HotRuntimeSession — long-lived registers + beat cache for hot re-interpret.
   *
   * Cache strategy: **dialect is the primary subject** (what we are optimizing);
   * channel is the wall (who may run). Keys always include channel × dialect ×
   * contentHash; tier/TTL bias and opt handles come from dialect-policy.
   *
   * Two memory planes:
   *   evaluate cache — interpret products
   *   inspect cache  — form/resonance/bytecode cards (dialect.inspectMemory)
   *
   * Split: types → hot-session-types; opt → hot-session-opt; format → hot-session-format.
   *
   * @see packages/spw-runtime/src/session/dialect-policy.ts
   * @see docs/theory/spw/brace-charge-crawl.spw
   */
  import { interconnectSummary, type InterconnectGraph, type IrRef, type Granularity, type ResolveGranularityInput } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import { RegisterBank } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/register-bank";
  import { BeatCache } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-cache";
  import { Substrate } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  import type { ConsumerContext } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/consumer";
  import { type DialectRuntimePolicy } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/dialect-policy";
  import { type HotSessionOptions, type HotEvalOptions, type HotCiteHandle, type HotEvalRecord, type HotInspectRecord } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session-types";
  export type { HotSessionOptions, HotEvalOptions, HotCiteHandle, HotEvalRecord, HotInspectRecord, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session-types";
  /**
   * Persistent interpret session: shared bank/substrate, beat-tiered caches.
   */
  export class HotRuntimeSession {
      readonly id: string;
      readonly substrate: Substrate;
      readonly registers: RegisterBank;
      readonly cache: BeatCache<HotEvalRecord>;
      /** Inspect-plane memory (form + resonance + bytecode) when dialect.inspectMemory. */
      readonly inspectCache: BeatCache<HotInspectRecord>;
      /** Content-addressed cites — bytecode pointers for dual-read follow/collapse. */
      private readonly handles;
      readonly channel: StabilityChannel;
      readonly consumer?: ConsumerContext;
      constructor(options?: HotSessionOptions);
      /** Resolve grain from dialect/channel/consumer + overrides. */
      grainFor(preparedDialect: string, override?: Partial<ResolveGranularityInput>): Granularity;
      /**
       * Advance beat clock; volatility from language physics may demote extra.
       * Higher grain.volatility → more ticks (session memory pressure).
       */
      tick(n?: number, volatility?: number): number;
      currentBeat(): number;
      cacheStats(): {
          evaluate: import("spw-release:2026.12.27/workbench/spw-runtime/src/index").BeatCacheStats;
          inspect: import("spw-release:2026.12.27/workbench/spw-runtime/src/index").BeatCacheStats;
          beat: number;
          size: number;
          byTier: Record<import("spw-release:2026.12.27/workbench/spw-runtime/src/index").CacheTier, number>;
          hits: number;
          misses: number;
          expired: number;
          evicted: number;
      };
      /**
       * Prepare + parse + interpret, reusing registers/substrate.
       * Cached by contentHash × dialect × channel.
       */
      evaluate(source: string, options?: HotEvalOptions): HotEvalRecord;
      /**
       * Parse-only surface card: flow, geometric resonance (scheme from grain/dialect),
       * bytecode, probes. Optionally cached in inspect plane.
       */
      inspect(source: string, options?: HotEvalOptions): HotInspectRecord;
      /**
       * Build interconnect graph for a surface using dialect opt handles.
       */
      interconnect(source: string, options?: HotEvalOptions): {
          graph: InterconnectGraph;
          summary: ReturnType<typeof interconnectSummary>;
          policy: DialectRuntimePolicy;
          inspect: HotInspectRecord;
      };
      /** Spw-native inspect surface (not JSON). */
      inspectAsSpw(source: string, options?: HotEvalOptions): string;
      /** Dual-read cite card — uri + mask + grain. */
      formatCiteSpw(handle: HotCiteHandle): string;
      /**
       * Point arm — content-addressed form product without host JSON.
       * Mask = bytecode contentHash; pointer keeps @bc: for follow interop only.
       */
      cite(source: string, options?: HotEvalOptions): HotCiteHandle;
      /**
       * Follow arm — resolve a cite under granularity (soft/hard).
       * Hard follow may evaluate when grain.plane=eval and dialect allows.
       */
      follow(pointerOrRef: string | IrRef, options?: HotEvalOptions): HotCiteHandle | null;
      /**
       * Hot collapse — Spw.x-shaped `* @bc` under hard follow + channel allowance.
       * Returns evaluate success + cacheHit; does not write host trees.
       */
      collapse(pointerOrRef: string | IrRef, options?: HotEvalOptions): {
          ok: boolean;
          cacheHit?: boolean;
          pointer: string;
          note: string;
      };
      /** List live bytecode pointers (Spw dual-read). */
      listPointers(): string[];
      invalidateAll(): void;
      /** Invalidate by content hash prefix (both planes + handles). */
      invalidateContentHash(hash: string): number;
  }
  export function createHotSession(options?: HotSessionOptions): HotRuntimeSession;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/index" {
  /**
   * Greenfield runtime session surface — channels, charge, crawl, consumer,
   * prepare, hot session.
   *
   * Prefer this seam for experimentation over ossifying runSpw options.
   */
  export { type StabilityChannel, type EffectCeiling, type ChannelPolicy, CHANNEL_POLICIES, REGIONAL_OCEAN_DIALECT, isStabilityChannel, resolveChannelPolicy, channelAllowsDialect, channelAllowsCrawlVerb, channelCacheParts, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  export { type ChargeCarrierKind, type ChargeState, type ChargeProvenance, type ChargePacket, makeValueCharge, makeSubjectCharge, makeSubstrateCharge, portabilityHint, isLeakyPortable, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/charge";
  export { type CrawlVerb, type CrawlLensLevel, type CrawlLens, type CrawlStep, type CrawlPlan, type LocalIdCacheEntry, localIdCacheKey, applyCrawlVerbToState, assertCrawlAllowed, planLinearCrawl, stepCharge, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/crawl";
  export { type ConsumerMode, type ConsumerContext, consumerContextFromMount, consumerContextCanonical, consumerContextOcean, isInfrastructurePath, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/consumer";
  export { type FixityKind, type BracePhraseId, type PhraseHit, CORE_BRACE_PHRASES, scanBracePhrases, phraseOptKey, countPhrasesById, countFixity, phraseKeysForHits, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/phrases";
  export { MEDIUM_MATRIX_VERSION, type RuntimeMedium, resolveRuntimeMedium, mediumMatrixSnapshot, formatRuntimeMediumSpw, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/medium-matrix";
  export { type PrepareSourceOptions, type PreparedSource, prepareSource, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/prepare";
  export { PATH_RECEIPT_VERSION, PREPARE_PRODUCER_SCHEMA, type PathReceipt, hashSourceBytes, buildPathReceipt, formatPathReceiptSpw, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/path-receipt";
  export { type HotSessionOptions, type HotEvalOptions, type HotEvalRecord, type HotInspectRecord, type HotCiteHandle, HotRuntimeSession, createHotSession, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session";
  export { formatInspectSpw, formatCiteSpw as formatHotCiteSpw } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session-format";
  export { productHash, hashContent } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session-types";
  export { type DialectSubjectId, type OptHandleId, type DialectRuntimePolicy, DIALECT_RUNTIME_POLICIES, resolveDialectPolicy, resolveProductCacheTier, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/dialect-policy";
  export { type ProbeHit, type SubstrateMeasure, type ProbeMeasureReport, measureProbes, measureSubstrate, measureProbesAndSubstrate, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/probe-measure";
  export { type SenseCycleStepId, type SenseCycleSurface, type SenseCycleOptions, type CycleStepReceipt, type CycleCard, type SenseCycleResult, runSenseCycle, } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/sense-cycle";
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/medium-matrix" {
  /**
   * Channel × dialect medium matrix — intentional agency wall meets form medium.
   *
   * Dialect = geometry / metasyntax of the cut (subject).
   * Channel = who may run / discharge (wall).
   * Grain defaults = how much intermediate materializes (aperture).
   *
   * @see packages/spw-runtime/src/session/channels.ts
   * @see packages/spw-runtime/src/session/dialect-policy.ts
   * @see packages/spw-seed/src/ir/granularity.ts
   * @see docs/theory/spw/operational-field.spw
   */
  import { type Granularity, type GranularityDepth, type GranularityFollow, type GranularityPlane } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import { type EffectCeiling, type StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  import { type DialectRuntimePolicy } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/dialect-policy";
  import type { CacheTier } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-cache";
  export const MEDIUM_MATRIX_VERSION: "spw.medium_matrix/1";
  /** Resolved runtime medium for one (channel, dialect) pair. */
  export interface RuntimeMedium {
      version: typeof MEDIUM_MATRIX_VERSION;
      channel: StabilityChannel;
      dialect: string;
      /** Channel permits this dialect for prepare/parse. */
      dialectAllowed: boolean;
      effectCeiling: EffectCeiling;
      /** Combined product retention bias. */
      productCacheTier: CacheTier;
      dialectPolicy: DialectRuntimePolicy;
      /** Default aperture for inspect/cite when callers omit grain. */
      defaultGrain: Granularity;
      /**
       * Hardest follow this medium may use without an explicit override.
       * draft → never hard; consumer → soft max unless overridden; live+x → hard ok.
       */
      maxFollowDefault: GranularityFollow;
      /** Highest plane the medium tends to open by default. */
      defaultPlane: GranularityPlane;
      defaultDepth: GranularityDepth;
      /** Plan-only: effectCeiling is l0 or none. */
      collateOnly: boolean;
      note: string;
  }
  /**
   * Resolve the medium for a channel + dialect.
   * Does not parse source — pure policy composition.
   */
  export function resolveRuntimeMedium(channel?: StabilityChannel | string, dialect?: string): RuntimeMedium;
  /** Compact table of core dialects × channels for doctor / docs. */
  export function mediumMatrixSnapshot(channels?: readonly StabilityChannel[], dialects?: readonly string[]): RuntimeMedium[];
  /** Spw dual-read card for one medium cell. */
  export function formatRuntimeMediumSpw(m: RuntimeMedium): string;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/path-receipt" {
  /**
   * Path receipt — why a prepared cut of source has the identity it has.
   *
   * Dialect medium + preprocess + channel stamp on every intermediate product.
   * Retention clocks (session beat) and request epoch never appear here.
   *
   * @see docs/theory/spw/operational-field.spw
   * @see packages/spw-seed/src/ir/ref.ts
   */
  import { type DialectId, type SurfaceProfileStack } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  export const PATH_RECEIPT_VERSION: "spw.path_receipt/1";
  /** Schema id for prepare-stage products. */
  export const PREPARE_PRODUCER_SCHEMA: "spw.prepare/1";
  export interface PathReceipt {
      version: typeof PATH_RECEIPT_VERSION;
      /** sha256-16 of original authoring bytes. */
      originalHash: string;
      /** sha256-16 of bytes after dialect preprocess (equals originalHash if none). */
      preparedHash: string;
      dialect: DialectId | string;
      dialectSource: SurfaceProfileStack['dialectSource'];
      preprocessed: boolean;
      channel: StabilityChannel;
      /** True when channel policy allows this dialect. */
      dialectAllowed: boolean;
      /** Producer schema for this cut. */
      schema: typeof PREPARE_PRODUCER_SCHEMA;
      /** Optional surface path hint (not content identity alone). */
      path?: string;
      note?: string;
  }
  export function hashSourceBytes(source: string): string;
  export function buildPathReceipt(input: {
      original: string;
      prepared: string;
      stack: SurfaceProfileStack;
      preprocessed: boolean;
      channel: StabilityChannel;
      dialectAllowed: boolean;
      path?: string;
      note?: string;
  }): PathReceipt;
  /** Compact Spw dual-read facet lines for cards / CLI. */
  export function formatPathReceiptSpw(r: PathReceipt): string;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/phrases" {
  /**
   * Brace-phrase fingerprints and fixity helpers — greenfield optimizable grammar.
   *
   * Recognition is lightweight (regex/heuristic); full FormIR lives in seed geometry.
   *
   * @see docs/theory/spw/fixity-brace-phrases.spw
   */
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  /** Act placement relative to Bound — aligns with seed ActPlacement / ONF fixity. */
  export type FixityKind = 'prefix' | 'postfix' | 'interior' | 'membrane' | 'infix' | 'none';
  export interface BracePhraseId {
      id: string;
      fixity: FixityKind;
      /** Canonical silhouette sketch (not a full parser). */
      form: string;
      role: string;
  }
  /** Nursery of named phrases — extend via catalog / biome; do not ossify early. */
  export const CORE_BRACE_PHRASES: readonly BracePhraseId[];
  export interface PhraseHit {
      phraseId: string;
      fixity: FixityKind;
      index: number;
      match: string;
  }
  /** Heuristic scan — not a substitute for parse/FormIR. */
  export function scanBracePhrases(source: string): PhraseHit[];
  /** OptCache / AlgoIR key fragment for phrase rewrite. */
  export function phraseOptKey(parts: {
      phraseId: string;
      fixity: FixityKind;
      dialect?: string;
      channel?: StabilityChannel | string;
      contentHash?: string;
      scheme?: string;
  }): string;
  /** Histogram of Act placement — potentiation dual-read (prefix vs postfix…). */
  export function countFixity(hits: readonly PhraseHit[]): Record<FixityKind, number>;
  /** Opt-key fragments for each hit — phrase×fixity for combinator caches. */
  export function phraseKeysForHits(hits: readonly PhraseHit[], parts?: {
      dialect?: string;
      channel?: StabilityChannel | string;
      contentHash?: string;
  }): string[];
  export function countPhrasesById(hits: readonly PhraseHit[]): Record<string, number>;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/prepare" {
  /**
   * Meta-syntax prepare — dialect stack resolve + preprocess before parse/run.
   * Every prepare cut carries a path receipt (original vs prepared identity).
   *
   * @see packages/spw-seed/src/dialect
   * @see docs/theory/spw/brace-charge-crawl.spw
   * @see packages/spw-runtime/src/session/path-receipt.ts
   */
  import { type DialectId, type SurfaceProfileStack } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  import { type PathReceipt } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/path-receipt";
  export interface PrepareSourceOptions {
      path?: string;
      dialect?: DialectId | string;
      /** When false, skip dialect detect/preprocess (raw bytes). Default true. */
      autoDialect?: boolean;
      /** Stability channel gates regional dialects. */
      channel?: StabilityChannel | string;
  }
  export interface PreparedSource {
      /** Bytes after dialect preprocess (or original). */
      source: string;
      original: string;
      stack: SurfaceProfileStack;
      preprocessed: boolean;
      channel: StabilityChannel;
      /** False when channel forbids the resolved dialect (still returns source). */
      dialectAllowed: boolean;
      note?: string;
      /** Why this cut has its identity — dialect medium + hashes. */
      pathReceipt: PathReceipt;
  }
  /**
   * Resolve surface profile and apply metasyntax preprocess.
   * Does not parse — hand `source` to parse()/runSpw.
   */
  export function prepareSource(input: string, options?: PrepareSourceOptions): PreparedSource;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/probe-measure" {
  /**
   * Probe + substrate measurement — census of wonder/probes and host metrics.
   *
   * @see docs/theory/spw/flow-protocol-sigils.spw
   */
  import type { RegisterEvent, Resonance } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  import { Substrate } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  export interface ProbeHit {
      kind: 'wonder' | 'probe' | 'metric' | 'measure_facet';
      surface: string;
      index: number;
      line: number;
      /** Inner text when captured. */
      body?: string;
  }
  export interface SubstrateMeasure {
      eventCount: number;
      writeCount: number;
      coupleCount: number;
      phaseAdvanceCount: number;
      uniqueKeys: number;
      resonances: Resonance[];
      /** Writes per distinct key (vibration proxy). */
      frequencyByKey: Record<string, number>;
  }
  export interface ProbeMeasureReport {
      probes: ProbeHit[];
      probeCount: number;
      wonderCount: number;
      metricCount: number;
      substrate?: SubstrateMeasure;
      summary: string;
  }
  /**
   * Scan document for probes, wonder blocks, and measure facets.
   */
  export function measureProbes(source: string): ProbeHit[];
  /**
   * Summarize substrate event log for measurement / vibration.
   */
  export function measureSubstrate(substrate: Substrate | readonly RegisterEvent[]): SubstrateMeasure;
  /**
   * Combined probe document scan + optional substrate metrics.
   */
  export function measureProbesAndSubstrate(source: string, substrate?: Substrate | readonly RegisterEvent[]): ProbeMeasureReport;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/session/sense-cycle" {
  /**
   * Sense cycle — inspectable multi-step processing over before/after surfaces.
   *
   * effect.l0.measure by design: no host writes. Used by CLI `spw cycle` and tests.
   *
   * Pipeline (composable steps):
   *   prepare → parse → inspect (flow/geometry/phrases/probes) → optional evaluate
   * Cache interactions via HotRuntimeSession; beat ticks between steps when requested.
   *
   * @see docs/theory/spw/measure-context-kernel.spw
   * @see packages/spw-seed/src/ir
   */
  import { interconnectSummary, type InterconnectGraph } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import { type HotRuntimeSession } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/hot-session";
  import type { StabilityChannel } from "spw-release:2026.12.27/workbench/spw-runtime/src/session/channels";
  export type SenseCycleStepId = 'prepare' | 'parse' | 'inspect' | 'evaluate' | 'beat' | 'interconnect';
  export interface SenseCycleSurface {
      /** Relative or logical path for dialect/path defaults. */
      path?: string;
      text: string;
  }
  export interface SenseCycleOptions {
      before: SenseCycleSurface;
      /** If omitted, cycle re-inspects `before` (cache / beat probes). */
      after?: SenseCycleSurface;
      channel?: StabilityChannel | string;
      /** Steps to run (default: prepare, parse, inspect, interconnect). */
      steps?: SenseCycleStepId[];
      /** Beat ticks between before and after (default 0). */
      beatsBetween?: number;
      /** Re-evaluate after on same session to surface cache hits. */
      probeCache?: boolean;
      session?: HotRuntimeSession;
  }
  export interface CycleStepReceipt {
      step: SenseCycleStepId;
      phase: 'before' | 'after' | 'between';
      atBeat: number;
      note?: string;
      data?: Record<string, unknown>;
  }
  export interface CycleCard {
      path?: string;
      contentHash: string;
      dialect?: string;
      dialectSource?: string;
      parseOk: boolean;
      parseErrors: number;
      experimentalRefs: string[];
      phraseCounts: Record<string, number>;
      flowSummary?: string;
      flowRoles?: Record<string, number>;
      schedules?: string[];
      probeSummary?: string;
      geometricResonanceCount?: number;
      cache?: {
          size: number;
          hits: number;
          misses: number;
          beat: number;
      };
      evaluateOk?: boolean;
  }
  export interface SenseCycleResult {
      schema: 'spw.sense.cycle/1';
      channel: string;
      steps: CycleStepReceipt[];
      before: CycleCard;
      after: CycleCard;
      delta: {
          contentChanged: boolean;
          parseOkChanged: boolean;
          dialectChanged: boolean;
          phraseKeysChanged: string[];
          flowRoleDeltas: Record<string, number>;
          cache: {
              beforeHits: number;
              afterHits: number;
              secondAfterHit?: boolean;
          };
      };
      interconnect?: {
          before: ReturnType<typeof interconnectSummary>;
          after: ReturnType<typeof interconnectSummary>;
      };
      /** Full graphs when callers need them (tests); omit from default CLI text. */
      graphs?: {
          before: InterconnectGraph;
          after: InterconnectGraph;
      };
  }
  /**
   * Run an inspectable sense cycle over before/after surfaces.
   */
  export function runSenseCycle(options: SenseCycleOptions): SenseCycleResult;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/state/liminality-bridge" {
  /**
   * Register liminality bridge — effect.l1.memory runtime effect for form-geometry promote.register_bridge.
   *
   * Surface geometry produces `$(label)` via seed mobility rules. This module
   * ensures a register cell exists and walks LIMINALITY_ORDER toward `global`
   * (or a requested target), aligning runtime liminality with published surface sites.
   *
   * The surface waypoint vocabulary (form-geometry.ts: exterior, void, chamber,
   * hole, aperture, membrane, published) and the runtime LIMINALITY_ORDER
   * (local, liminal, visible, global) are two different axes — one describes a
   * source-syntax position, the other a measured register-bank state. They are
   * not the same enum wearing two names. The only declared crossing between
   * them is this bridge, and the only fixed point it defines is:
   *
   *   surface `published`  ==  runtime `global`  (this module's defaultTarget)
   *
   * No other surface waypoint has a runtime-liminality equivalent; treat any
   * other apparent correspondence as coincidence, not law.
   *
   * @see packages/spw-seed/src/canonical/form-geometry.ts
   * @see packages/spw-runtime/src/state/register-bank.ts
   * @see docs/theory/spw/swap-grace.spw
   */
  import { type RegisterId } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import { RegisterBank } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/register-bank";
  import { type Liminality, type RuntimeValue } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export const REGISTER_LIMINALITY_BRIDGE_PROFILE: {
      readonly id: "Spw.Runtime.RegisterLiminalityBridge";
      readonly revision: "0.1";
      readonly status: "operational";
      readonly effectGrade: "effect.l1.memory";
      readonly sourceGrammar: "$(identifier)";
      readonly defaultTarget: "global";
      readonly method: "explicit caller supplies a RegisterBank and invokes the bridge";
      readonly falsifier: "parsing or displaying $(identifier) promotes a cell without an explicit call";
  };
  export interface LiminalityBridgeResult {
      profile: typeof REGISTER_LIMINALITY_BRIDGE_PROFILE;
      key: RegisterId;
      label: string;
      created: boolean;
      /** Liminality before the bridge step */
      before: Liminality;
      /** Liminality after promote steps */
      after: Liminality;
      /** How many promote() calls applied */
      steps: number;
      /** True when target reached (or already there) */
      reached: boolean;
  }
  /**
   * Parse a substrate meta surface `$(name)` into a bare label.
   * Returns null if the source is not a simple $(id) form.
   */
  export function parseSubstrateMetaSurface(source: string): string | null;
  /**
   * Ensure register cell for `label` exists, then promote liminality toward target.
   *
   * Default target is `global` (published). Pass `steps: 1` for a single promote.
   * Does not parse Spw beyond optional `$(label)` surface recognition when
   * `source` is provided instead of bare `label`.
   */
  export function bridgeRegisterLiminality(bank: RegisterBank, options: {
      label?: string;
      /** If set and matches $(name), label is taken from surface */
      source?: string;
      target?: Liminality;
      /** Max promote steps (default: full climb to target) */
      maxSteps?: number;
      /** Initial value when creating the cell */
      seedValue?: RuntimeValue;
  }): LiminalityBridgeResult | null;
  /**
   * Surface + runtime combined step:
   * 1. Expect source already rewritten to $(label) by promote.register_bridge
   * 2. Promote register liminality
   */
  export function applyRegisterBridgeEffect(bank: RegisterBank, source: string, options?: {
      target?: Liminality;
      maxSteps?: number;
      seedValue?: RuntimeValue;
  }): LiminalityBridgeResult | null;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-cache" {
  /**
   * Beat-tiered cache — hot / warm / cold TTL in discrete beats.
   *
   * Aligns with `.spw/biome/ocean/algos/cache.spw`:
   *   hot ttlBeats=8, warm=64, cold=256
   * Invalidation by key prefix (e.g. fileHash:) for deterministic expiry.
   *
   * Portable: no DOM. Use for LSP warm paths, selector resolution, and
   * runtime working sets that need beat-clock demotion.
   */
  export type CacheTier = 'hot' | 'warm' | 'cold';
  export interface BeatCacheOptions {
      /** Default TTL beats by tier (ocean algo defaults). */
      ttl?: Partial<Record<CacheTier, number>>;
      /** Hard cap on entries; excess swept by coldest first. */
      maxEntries?: number;
      /** Default tier for set() when omitted. */
      defaultTier?: CacheTier;
  }
  export interface BeatCacheEntry<V> {
      value: V;
      tier: CacheTier;
      /** Beat when written or last promoted */
      bornBeat: number;
      /** Beat of last successful get */
      lastAccessBeat: number;
      hits: number;
  }
  export interface BeatCacheStats {
      beat: number;
      size: number;
      byTier: Record<CacheTier, number>;
      hits: number;
      misses: number;
      expired: number;
      evicted: number;
  }
  /**
   * Discrete-time cache with tier TTLs and prefix invalidation.
   */
  export class BeatCache<V = unknown> {
      private readonly entries;
      private readonly ttl;
      private readonly maxEntries;
      private readonly defaultTier;
      private beat;
      private hits;
      private misses;
      private expired;
      private evicted;
      constructor(options?: BeatCacheOptions);
      /** Advance the beat clock by n (default 1) and sweep expired entries. */
      tick(n?: number): number;
      currentBeat(): number;
      /** Non-mutating live membership check (does not count as a hit/miss or promote tier). */
      has(key: string): boolean;
      get(key: string): V | undefined;
      set(key: string, value: V, tier?: CacheTier): void;
      /** Raise tier toward hot and refresh birth beat. */
      promote(key: string): CacheTier | undefined;
      /** Lower tier toward cold (or delete if already cold and stale). */
      demote(key: string): CacheTier | 'deleted' | undefined;
      delete(key: string): boolean;
      /** Expire all keys sharing a prefix (fileHash-style invalidation). */
      invalidatePrefix(prefix: string): number;
      /** Convenience: invalidate keys `hash:{fileHash}:…` */
      invalidateFileHash(fileHash: string): number;
      clear(): void;
      size(): number;
      stats(): BeatCacheStats;
      /** Remove expired entries; returns count removed. */
      sweep(): number;
      private isExpired;
      private evictOverflow;
  }
  /** Build a stable cache key from file hash + selector channel. */
  export function cacheKey(parts: {
      fileHash?: string;
      selectorId?: string;
      dialect?: string;
      channel?: string;
      extra?: string;
  }): string;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-policy" {
  /**
   * Register-bank memory pressure scoring and eviction plans.
   *
   * Policy (from types + ocean cache contract):
   *   - Evict early phase facets first when envelope.evictable
   *   - Prefer local/low-frequency/low-coupling cells for full cell drop
   *   - Protect focus, default `"`, and history registers 0–9
   *   - Cost ~ magnitude + facet weight + provenance depth
   */
  import type { Liminality, PhaseEnvelope, RegisterEntry, RegisterId, RegisterPhase } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export interface MemoryBudget {
      /** Soft cap on total estimated cost units (not bytes). */
      maxCost: number;
      /** Soft cap on cell count (excluding protected). Default unlimited. */
      maxCells?: number;
      /** When true, strip early facets before dropping cells. Default true. */
      preferFacetEviction?: boolean;
      /** Liminality ceiling for full cell eviction (cells above are kept). */
      maxEvictLiminality?: Liminality;
  }
  export interface MemoryPressureReport {
      cells: number;
      estimatedCost: number;
      budget: MemoryBudget | null;
      overBudget: boolean;
      costRatio: number;
      byLiminality: Record<Liminality, number>;
      facetTotal: number;
      evictableFacetCells: number;
  }
  export interface FacetEviction {
      key: RegisterId;
      removedPhases: RegisterPhase[];
      keptPhase: RegisterPhase;
  }
  export interface CellEviction {
      key: RegisterId;
      cost: number;
      score: number;
      liminality: Liminality;
  }
  export interface EvictionPlan {
      facetEvictions: FacetEviction[];
      cellEvictions: CellEviction[];
      projectedCost: number;
      projectedCells: number;
  }
  export interface ScoredCell {
      key: RegisterId;
      entry: RegisterEntry;
      cost: number;
      /** Higher = more likely to evict */
      score: number;
      liminality: Liminality;
      protected: boolean;
  }
  export function isProtectedKey(key: RegisterId, focusKey?: RegisterId): boolean;
  export function liminalityRank(l: Liminality | undefined): number;
  export function phaseRank(phase: RegisterPhase): number;
  /**
   * Rough cost units for a cell — guides pressure, not byte-accurate GC.
   */
  export function estimateCellCost(entry: RegisterEntry): number;
  /**
   * Eviction score: higher = better candidate to drop.
   * Local, cold (old lastUsed), low frequency, low coupling, low measure depth.
   */
  export function evictionScore(entry: RegisterEntry, nowMs: number): number;
  export function scoreCells(entries: Iterable<[
      RegisterId,
      RegisterEntry
  ]>, focusKey: RegisterId, nowMs?: number): ScoredCell[];
  export function reportMemoryPressure(entries: Iterable<[
      RegisterId,
      RegisterEntry
  ]>, budget: MemoryBudget | null, focusKey: RegisterId): MemoryPressureReport;
  /**
   * Plan facet strip + cell drops to bring estimated cost under budget.
   */
  export function planEviction(entries: Map<RegisterId, RegisterEntry>, budget: MemoryBudget, focusKey: RegisterId, nowMs?: number): EvictionPlan;
  /** Apply facet eviction to a phase envelope → keep highest-phase (most expensive) facet only. */
  export function stripEarlyFacets<T extends {
      phases?: PhaseEnvelope;
  }>(meta: T): {
      removed: RegisterPhase[];
      meta: T;
  };
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/state/part-memory" {
  /**
   * Part memory — keeps partially compiled parts (spw.partial-compile/1) in a
   * RegisterBank under their keys with the `part` lens.
   *
   * Laws (from .agents/plans/host-receipts/wip.spw ~[part_memory]):
   *   1. Each deeper compile of a part adds a phase facet (lex → parse → semantic
   *      → pragmatic) to its register cell; a shallower compile never lowers a
   *      cell's phase and never overwrites a richer semantic body value or hash.
   *   2. A semantic cell whose stored hash differs from its part's recompile (or
   *      whose part is no longer in the surface) is listed stale by `staleParts`.
   *   3. Part cells mark their phase envelope `evictable` by default, so under a
   *      MemoryBudget, cheap `lex` and `parse` facets evict before `semantic` or
   *      `pragmatic` ones.
   *   4. Local concept references (`foo.>`) optionally couple existing target
   *      part cells, so referenced parts gain coupling resistance under eviction.
   *
   * Browser-safe: imports only types and `$register` from `@spwashi/spw-seed`.
   */
  import { type CompiledPart, type PartMode, type PartReading, type PartRef, type PartReference, type PartScene, type PartTable, type PartValue } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { RegisterBank } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/register-bank";
  import type { Liminality, RegisterId, RegisterPhase, RuntimeValue } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export const PART_LENS: "part";
  export interface RememberPartsOptions {
      /** Optional prefix placed before each part key in the bank (e.g. `surface:`). */
      prefix?: string;
      /** Provenance source label (default `part:<reading>`). */
      source?: string;
      /** Whether earlier phase facets may be stripped under a MemoryBudget (default true). */
      evictable?: boolean;
      /** Couple cells when a `concept` reading resolves local `ref.part` targets that exist in the bank (default true). */
      coupleRefs?: boolean;
      /** Optional liminality to assign to stored part cells. */
      liminality?: Liminality;
  }
  export interface StalePartEntry {
      /** Register key inside the RegisterBank. */
      key: RegisterId;
      /** Unprefixed part key (e.g. `hosts.door`). */
      partKey: string;
      /** Whether the part's source text changed or disappeared from the surface. */
      reason: 'changed' | 'missing';
      /** Hash remembered on the semantic cell. */
      storedHash: string;
      /** Hash in the current surface, or null when missing. */
      currentHash: string | null;
  }
  /**
   * Remember one or more compiled parts in `bank` under their keys with the `part`
   * lens. Returns the register keys touched, in input order.
   */
  export function rememberParts(bank: RegisterBank, parts: readonly CompiledPart[], options?: RememberPartsOptions): RegisterId[];
  /** Return the stored semantic body hash for a remembered part, if present. */
  export function partHashInBank(bank: RegisterBank, partKey: string, prefix?: string): string | undefined;
  /** List all unprefixed part keys remembered in `bank` (optionally scoped by `prefix`). */
  export function rememberedPartKeys(bank: RegisterBank, prefix?: string): string[];
  /**
   * List remembered semantic part cells whose stored hash differs from `current`
   * (or whose part no longer exists when `current` is a `PartTable`).
   *
   * Passing a `PartTable` checks container hashes with zero parses via `hashOf`.
   */
  export function staleParts(bank: RegisterBank, current: readonly CompiledPart[] | PartTable, options?: {
      prefix?: string;
  }): StalePartEntry[];
  export interface RememberedPartView {
      key: RegisterId;
      partKey: string;
      phase?: RegisterPhase;
      hash?: string;
      value: PartValue | RuntimeValue;
      parts?: PartRef[];
      mode?: PartMode;
      scene?: PartScene;
      refs?: PartReference[];
      readings: PartReading[];
  }
  /** Inspect all slots currently remembered on a part cell without mutating the bank. */
  export function readRememberedPart(bank: RegisterBank, partKey: string, prefix?: string): RememberedPartView | undefined;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/state/register-bank" {
  import type { Substrate } from "spw-release:2026.12.27/workbench/spw-runtime/src/pipeline/substrate";
  import { type EvictionPlan, type MemoryBudget, type MemoryPressureReport } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/memory-policy";
  import type { Liminality, RegisterId, RegisterMeta, RegisterPhase, RegisterPhaseInput, RegisterSnapshot, RegisterWriteOptions, RuntimeValue, ScopeFrame } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export class RegisterBank {
      private readonly entries;
      private readonly lensIndex;
      /** Circular buffer of write timestamps per cell (last N) for frequency computation. */
      private readonly writeTimestamps;
      /** Exact adjacency for explicit `<>` relations (bidirectional). */
      private readonly couplingEdges;
      private focusKey;
      /** Optional substrate for event-driven processing. Opt-in: zero overhead when null. */
      private substrate;
      /** Soft memory budget; null = unlimited (default). */
      private memoryBudget;
      /** @spw:axis[timing] - Window size for write cadence resolution. */
      private static readonly FREQUENCY_WINDOW_SIZE;
      constructor(initial?: Record<string, RuntimeValue>, substrate?: Substrate);
      /** Reconstruct a RegisterBank from a previously serialized snapshot. */
      static fromSnapshot(snapshot: RegisterSnapshot, substrate?: Substrate): RegisterBank;
      /** Replace this bank's state with a lossless copy of `snapshot`. */
      restore(snapshot: RegisterSnapshot): void;
      snapshot(): RegisterSnapshot;
      /** Set or clear the soft memory budget (cost units + optional cell cap). */
      setMemoryBudget(budget: MemoryBudget | null): void;
      getMemoryBudget(): MemoryBudget | null;
      /** Snapshot pressure vs budget (does not mutate). */
      memoryPressure(): MemoryPressureReport;
      /** Plan facet strip + cell drops to meet budget. Dry-run safe. */
      planMemoryEviction(budget?: MemoryBudget): EvictionPlan | null;
      /** Enforce memory budget: strip early facets (when evictable), then drop low-priority unprotected cells. */
      enforceMemoryBudget(budget?: MemoryBudget): EvictionPlan;
      /** Strip early phase facets on cells whose envelope is `evictable`. Keeps highest-phase facet. */
      evictEarlyFacets(keys?: RegisterId[]): RegisterId[];
      /** Drop unprotected cold cells up to `maxLiminality` and `limit`, older than `minAgeMs`. */
      purgeColdCells(options?: {
          maxLiminality?: Liminality;
          minAgeMs?: number;
          limit?: number;
      }): RegisterId[];
      /** Mark phase envelope as facet-evictable under pressure. */
      setFacetEvictable(key: RegisterId, evictable?: boolean): boolean;
      private applyEvictionPlan;
      /** Remove a cell and its coupling/lens indexes. Protected keys refuse. */
      deleteCell(key: RegisterId): boolean;
      attachSubstrate(substrate: Substrate): void;
      attachedSubstrate(): Substrate | null;
      detachSubstrate(): Substrate | null;
      focus(key: RegisterId): void;
      getFocusKey(): RegisterId;
      listKeys(): RegisterId[];
      keysForLens(lens: string): RegisterId[];
      set(key: RegisterId, value: RuntimeValue, options?: RegisterWriteOptions): boolean;
      /**
       * Enrich a register cell's phase without changing its value.
       * Monotonic: a shallower phase records its facet but never lowers `phases.current`.
       */
      enrichPhase(key: RegisterId, phase: RegisterPhaseInput, source?: string, data?: Record<string, unknown>, evictable?: boolean): boolean;
      /** Return the current phase of a register cell, or undefined if unphased. */
      phaseOf(key: RegisterId): RegisterPhase | undefined;
      get(key?: RegisterId): RuntimeValue;
      /** Non-mutating read: clones the cell's value without creating an entry or bumping LRU recency. */
      peek(key?: RegisterId): RuntimeValue;
      /** Touch lastUsedAt without reading value (working-set pin). */
      touch(key: RegisterId): boolean;
      extract(value: RuntimeValue, source?: string): boolean;
      deposit(key?: RegisterId): RuntimeValue;
      access(base: RuntimeValue, path: string[]): RuntimeValue;
      resonate(name: RegisterId, value: RuntimeValue, tag?: string, options?: RegisterWriteOptions): boolean;
      observe(observer: string, value: RuntimeValue, options?: RegisterWriteOptions): ScopeFrame;
      confluent(name: RegisterId, sources: RuntimeValue[], options?: RegisterWriteOptions): RuntimeValue;
      materialize(name: RegisterId): RegisterMeta | undefined;
      measure(name: RegisterId, scale?: number): number;
      /** Promote a cell's liminality (local→liminal→visible→global). */
      promote(key: RegisterId): Liminality | undefined;
      /** Demote a cell's liminality (global→visible→liminal→local). */
      demote(key: RegisterId): Liminality | undefined;
      frequencyOf(key: RegisterId): number | undefined;
      /** Register a named positional mark (Vim `'a` equivalent). */
      markPosition(name: string, value: RuntimeValue, options?: RegisterWriteOptions): void;
      getMark(name: string): RuntimeValue;
      /** Register a bidirectional, idempotent `<>` coupling edge between two cells. */
      couple(keyA: RegisterId, keyB: RegisterId): void;
      coupledKeys(key: RegisterId): RegisterId[];
      couplingOf(key: RegisterId): number | undefined;
      private emitRegisterEvent;
      private rotateHistory;
      private ensureEntry;
      private addLensIndex;
      private recordWriteTimestamp;
      private updateCoupling;
      private refreshCouplingDensities;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/state/type-affinities" {
  import type { CouplingKind } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  import type { RegisterDescriptor } from "spw-release:2026.12.27/workbench/spw-runtime/src/state/types";
  export const DEFAULT_REGISTER_DESCRIPTOR: RegisterDescriptor;
  /**
   * Operational descriptors used by runtime and tooling.
   *
   * These labels describe implemented access and storage behavior. Interpretive
   * physical or chemical analogies belong in explicit, revisioned semantics
   * profiles rather than in this executable lookup table.
   */
  export const OPERATOR_AFFINITIES: {
      '!': {
          name: string;
          accessMode: "kinetic";
          containerAffinity: "void";
      };
      '^': {
          name: string;
          accessMode: "structural";
          containerAffinity: "promote";
      };
      '~': {
          name: string;
          accessMode: "deferred";
          containerAffinity: "block";
      };
      '?': {
          name: string;
          accessMode: "conditional";
          containerAffinity: "conditional";
      };
      '*': {
          name: string;
          accessMode: "resolved";
          containerAffinity: "value";
      };
      '=': {
          name: string;
          accessMode: "property";
          containerAffinity: "property";
      };
      '@': {
          name: string;
          accessMode: "perspective";
          containerAffinity: "perspective";
      };
      '#': {
          name: string;
          accessMode: "category";
          containerAffinity: "category";
      };
      '.': {
          name: string;
          accessMode: "property";
          containerAffinity: "property";
      };
      '&': {
          name: string;
          accessMode: "confluent";
          containerAffinity: "merge";
      };
      $: {
          name: string;
          accessMode: "material";
          containerAffinity: "meta";
      };
      '%': {
          name: string;
          accessMode: "ratio";
          containerAffinity: "scalar";
      };
      '<>': {
          name: string;
          accessMode: "relational";
          containerAffinity: "relation";
      };
  };
  /**
   * Paired-boundary descriptors aligned with the structural Seed coupling table.
   *
   * Digraph `<>` is the explicit couple *Act* and is intentionally absent from
   * this boundary-only table. Open and close glyphs map to Bound kinds:
   *   []  frame
   *   {}  body
   *   < > capsule membrane (delimiters, not digraph)
   *   ()  scope
   *   << >> stream
   */
  export const BOUNDARY_AFFINITIES: Record<string, RegisterDescriptor>;
  /** @deprecated "Brace" is not a stable cross-language category. */
  export const BRACE_AFFINITIES: Record<string, RegisterDescriptor>;
  /** Map a delimiter or relation surface to its tagged coupling kind. */
  export const COUPLING_KIND_BY_SURFACE: Record<string, CouplingKind>;
  /** @deprecated Prefer COUPLING_KIND_BY_SURFACE; `<>` is not a brace. */
  export const BRACE_COUPLING_KIND: Record<string, CouplingKind>;
  export function couplingKindForSurface(glyph: string): CouplingKind | undefined;
  /** @deprecated Prefer couplingKindForSurface. */
  export const couplingKindForBrace: typeof couplingKindForSurface;
  export function couplingDescriptorForSurface(glyph: string): {
      readonly kind: "couple";
      readonly form: "operator";
      readonly surface: "<>";
      readonly reg: "couple";
      readonly ports: readonly [
          "before_operator",
          "operand",
          "after_operator"
      ];
  } | {
      readonly kind: "frame";
      readonly form: "boundary";
      readonly surface: "[…]";
      readonly emptySurface: "[]";
      readonly openSurface: "[";
      readonly closeSurface: "]";
      readonly reg: "inner";
      readonly ports: readonly [
          "before_open",
          "open_boundary",
          "inside",
          "close_boundary",
          "after_close"
      ];
  } | {
      readonly kind: "body";
      readonly form: "boundary";
      readonly surface: "{…}";
      readonly emptySurface: "{}";
      readonly openSurface: "{";
      readonly closeSurface: "}";
      readonly reg: "around";
      readonly ports: readonly [
          "before_open",
          "open_boundary",
          "inside",
          "close_boundary",
          "after_close"
      ];
  } | {
      readonly kind: "scope";
      readonly form: "boundary";
      readonly surface: "(…)";
      readonly emptySurface: "()";
      readonly openSurface: "(";
      readonly closeSurface: ")";
      readonly reg: "scope";
      readonly ports: readonly [
          "before_open",
          "open_boundary",
          "inside",
          "close_boundary",
          "after_close"
      ];
  } | {
      readonly kind: "capsule";
      readonly form: "boundary";
      readonly surface: "<…>";
      readonly emptySurface: "< >";
      readonly openSurface: "<";
      readonly closeSurface: ">";
      readonly reg: "capsule";
      readonly ports: readonly [
          "before_open",
          "open_boundary",
          "inside",
          "close_boundary",
          "after_close"
      ];
  } | {
      readonly kind: "stream";
      readonly form: "boundary";
      readonly surface: "<<…>>";
      readonly emptySurface: "<<>>";
      readonly openSurface: "<<";
      readonly closeSurface: ">>";
      readonly reg: "stream";
      readonly ports: readonly [
          "before_open",
          "open_boundary",
          "inside",
          "close_boundary",
          "after_close"
      ];
  } | {
      readonly kind: "nrange";
      readonly form: "boundary";
      readonly surface: "((…))";
      readonly emptySurface: "(())";
      readonly openSurface: "((";
      readonly closeSurface: "))";
      readonly reg: "range";
      readonly ports: readonly [
          "before_open",
          "open_boundary",
          "inside",
          "close_boundary",
          "after_close"
      ];
  } | undefined;
  /** @deprecated Prefer couplingDescriptorForSurface. */
  export const couplingDescriptorForBrace: typeof couplingDescriptorForSurface;
  export function descriptorForKey(key: string): RegisterDescriptor;
}

declare module "spw-release:2026.12.27/workbench/spw-runtime/src/state/types" {
  import type { ModifierKind, OperatorKind, RegisterId } from "spw-release:2026.12.27/workbench/spw-seed/src/index";
  export type { RegisterId };
  export type RegisterAccessMode = 'kinetic' | 'structural' | 'relational' | 'deferred' | 'conditional' | 'resolved' | 'property' | 'perspective' | 'category' | 'confluent' | 'material' | 'ratio' | 'context';
  export type ContainerAffinity = 'void' | 'promote' | 'block' | 'conditional' | 'value' | 'property' | 'perspective' | 'category' | 'merge' | 'meta' | 'scalar' | 'stream' | 'capsule' | 'relation';
  export interface RegisterDescriptor {
      name: string;
      accessMode: RegisterAccessMode;
      containerAffinity: ContainerAffinity;
  }
  export type RuntimeValence = ModifierKind;
  export type RuntimeScalar = string | number | boolean | null;
  export interface RuntimeRecord {
      [key: string]: RuntimeValue;
  }
  export interface ScopeFrame {
      observer: string;
      value: RuntimeValue;
      capturedAt: string;
  }
  export interface RuntimePacket {
      kind: 'selection' | 'node' | 'landmark' | 'html' | 'operator' | 'runtime';
      concept?: string;
      scene?: string;
      mode?: string;
      definition?: string;
      sourceRef?: string;
      payload?: RuntimeValue;
      tags?: string[];
  }
  export type RuntimeValue = RuntimeScalar | RuntimeRecord | RuntimeValue[] | RuntimePacket | ScopeFrame | undefined;
  /**
   * Pipeline phase — coarse buckets for this increment.
   * Each phase progressively enriches the register cell.
   *
   * Serialization: maps 1:1 to Spw modifier tags:
   *   lex → !lex[], parse → !parse[], semantic → !semantic[],
   *   optimize → !optimize[], pragmatic → !pragmatic[]
   */
  export const PHASE_ORDER: readonly [
      "lex",
      "parse",
      "semantic",
      "optimize",
      "pragmatic"
  ];
  export type RegisterPhase = typeof PHASE_ORDER[number];
  export type RegisterPhaseAlias = 'sem' | 'opt' | 'prag';
  export type RegisterPhaseInput = RegisterPhase | RegisterPhaseAlias;
  /**
   * Ordered phase progression — used for comparison, serialization, and eviction priority.
   * Earlier phases are cheaper to recompute and evict first under memory pressure.
   */
  export function normalizeRegisterPhase(phase: RegisterPhaseInput): RegisterPhase;
  /**
   * Liminality — scope-awareness level for memory management.
   * Controls GC policy and hardware-aligned memory placement.
   */
  export const LIMINALITY_ORDER: readonly [
      "local",
      "liminal",
      "visible",
      "global"
  ];
  export type Liminality = typeof LIMINALITY_ORDER[number];
  /**
   * Per-phase metadata produced when a cell is enriched.
   * Facets are additive — the cell keeps all its earlier facets.
   */
  export interface PhaseFacet {
      phase: RegisterPhase;
      /** ISO timestamp of enrichment */
      enrichedAt: string;
      /** Source/agent that produced this facet */
      source?: string;
      /** Arbitrary per-phase payload (type-narrowed downstream) */
      data?: Record<string, unknown>;
      /**
       * Memory weight hint (0–1). Higher = more expensive to recompute.
       * Guides eviction: lex facets (~0.1) evict before sem facets (~0.7).
       * Default: derived from PHASE_ORDER index / length.
       */
      memoryWeight?: number;
  }
  /**
   * Additive enrichment wrapper — tracks the cell's journey
   * from dumb value to rich semantics.
   */
  export interface PhaseEnvelope {
      /** Current (highest) phase */
      current: RegisterPhase;
      /** Ordered facets — each phase adds one */
      facets: PhaseFacet[];
      /** Optional lineage edge: which cell contributed to this enrichment */
      lineage?: RegisterId[];
      /**
       * Memory management: if true, earlier facets can be evicted under pressure.
       * When evicted, only the latest facet + current phase are kept.
       */
      evictable?: boolean;
  }
  /**
   * Typed register address — replaces bare string keys
   * with operator-typed, phase-aware addresses.
   */
  export interface RegisterAddress {
      /** Register key (e.g., '"', '0', 'result') */
      key: RegisterId;
      /** Operator that produced this address */
      operator?: string;
      /** Phase at which this address was created */
      phase?: RegisterPhase;
  }
  export interface RegisterMeta {
      key: RegisterId;
      descriptor: RegisterDescriptor;
      writes: number;
      lastUsedAt: string;
      immutable: boolean;
      provenance: string[];
      lenses: string[];
      valence: RuntimeValence[];
      operator?: OperatorKind;
      registerRole?: string;
      semanticFrames?: Record<string, unknown>;
      /** Phase enrichment envelope — undefined for legacy/uninstrumented cells */
      phases?: PhaseEnvelope;
      /** Typed address — undefined for legacy cells created with bare string keys */
      address?: RegisterAddress;
      /** Liminality — scope-awareness level */
      liminality?: Liminality;
      /** Write frequency — writes/sec over a sliding window */
      frequency?: number;
      /** Coupling — normalized inter-register reference density (0–1) */
      coupling?: number;
      /** Measure depth — count of %[] observations applied to this cell */
      measureDepth?: number;
  }
  export interface RegisterEntry {
      key: RegisterId;
      value: RuntimeValue;
      meta: RegisterMeta;
  }
  export interface RegisterWriteOptions {
      source?: string;
      immutable?: boolean;
      descriptor?: Partial<RegisterDescriptor>;
      force?: boolean;
      operator?: OperatorKind;
      valence?: RuntimeValence[];
      registerRole?: string;
      semanticFrames?: Record<string, unknown>;
      /** Phase annotation for this write */
      phase?: RegisterPhaseInput;
      /** Optional per-phase payload stored on the created PhaseFacet */
      facetData?: Record<string, unknown>;
      /** Mark phase envelope as facet-evictable under budget pressure */
      evictable?: boolean;
      /** Lenses to attach and index for this register cell */
      lenses?: string[];
      /** Optional liminality level for this register cell */
      liminality?: Liminality;
  }
  export interface RegisterSnapshot {
      focusKey: RegisterId;
      entries: Record<RegisterId, RegisterEntry>;
      lensIndex: Record<string, RegisterId[]>;
      /** Exact, bidirectional adjacency for explicit `<>` relations. */
      couplingEdges: Record<RegisterId, RegisterId[]>;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/annotation-lint" {
  /**
   * Annotation lint — catch axis declarations that drop the mood sigil.
   *
   * `#:operation contract` looks like metadata and silently falls out of every
   * axis query. The well-formed twin is `#:operation #!contract`.
   */
  export const ANNOTATION_LINT_VERSION: "spw.annotation.lint/1";
  export interface MalformedAxisFinding {
      version: typeof ANNOTATION_LINT_VERSION;
      kind: 'malformed-axis';
      line: number;
      column: number;
      axis: string;
      value: string;
      expected: string;
  }
  /** Scan one source for `#:axis value` written without `#!value`. */
  export function scanMalformedAxes(source: string): MalformedAxisFinding[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/apposition-scan" {
  /**
   * Parse-free apposition scan — unit cells of author-placed readings.
   *
   * An apposition `~#name(body)` is a **unit cell** on the surface lattice:
   * name + raw body + span, hashed without invoking the parser. That accident
   * of ergonomics (prose must not be a syntax error) is also a cheap validity
   * probe for granular cache invalidation and pattern ecology.
   *
   * Photonics / materials reading (interpretive, not runtime law):
   *   unit cell  → one apposition envelope
   *   lattice    → ordered cells on a source revision
   *   spectrum   → named vs anonymous population
   *   mask       → body/span hash for transfer / reuse checks
   *
   * @see packages/spw-seed/src/lexer/matchers/apposition.ts
   * @see .agents/plans/apposition-cache-granules/PLAN.md
   * @see docs/theory/spw/operational-field.spw
   */
  export const APPOSITION_SCAN_VERSION: "spw.apposition.scan/1";
  /** Byte offset range in the scanned source (UTF-16 code units, like JS strings). */
  export interface AppositionSpan {
      start: number;
      end: number;
  }
  /** How the cell was written: paren unit-cell or colon annotation. */
  export type AppositionForm = 'paren' | 'colon';
  /**
   * One apposition unit cell — parse-free extract.
   * `mask` is the content-addressed envelope (full `~#…(…)` or `~#name: …` text).
   */
  export interface AppositionCell {
      /** Declared name, or null when anonymous `~#(…)`. */
      name: string | null;
      /** Raw label text between the parens, or the colon-form value. */
      body: string;
      /** Full matched source including `~#` and parens or colon payload. */
      raw: string;
      span: AppositionSpan;
      /** Hash of `raw` — mask for exact envelope identity. */
      mask: string;
      /** Hash of `body` alone — useful when perimeter renames but content holds. */
      bodyMask: string;
      anonymous: boolean;
      /** `paren` is `~#name(…)`; `colon` is `~#name:`. */
      form: AppositionForm;
  }
  /** Lattice = ordered unit cells on one source revision. */
  export interface AppositionLattice {
      version: typeof APPOSITION_SCAN_VERSION;
      /** Content hash of the full source (substrate identity). */
      substrateHash: string;
      cells: AppositionCell[];
      /** Named cell count — spectrum peak for indexable handles. */
      namedCount: number;
      /** Anonymous `~#(…)` — span-only cells; weak keys for granules. */
      anonymousCount: number;
      /** Distinct non-null names (set size). */
      distinctNames: number;
      /** `~#name(…)` unit cells. */
      parenCount: number;
      /** `~#name:` annotation cells — reported separately so the two forms stay visible. */
      colonCount: number;
  }
  export interface ScanAppositionsOptions {
      /**
       * When true, stop at first unclosed `~#…(` (unterminated cell).
       * Default: record nothing for that attempt and continue after the `~#`.
       */
      strict?: boolean;
  }
  /**
   * Scan source for apposition unit cells without the full lexer/parser.
   * Paren form mirrors matchApposition: `~#` + optional name + balanced `(…)` on one line.
   * Colon form `~#name:` is a distinct species so an annotation-heavy corpus is not an empty field.
   */
  export function scanAppositions(source: string, options?: ScanAppositionsOptions): AppositionLattice;
  /**
   * Envelope equality — same mask means the unit cell is unchanged for reuse.
   * (Granule validity: if mask holds, derived products may stay bound.)
   */
  export function appositionMasksEqual(a: AppositionCell, b: AppositionCell): boolean;
  /**
   * Spectrum summary for census / tooling — light photonics reading of the lattice.
   */
  export interface AppositionSpectrum {
      version: typeof APPOSITION_SCAN_VERSION;
      substrateHash: string;
      total: number;
      named: number;
      anonymous: number;
      distinctNames: number;
      paren: number;
      colon: number;
      /** name → cell count (doping density of each named species). */
      byName: Record<string, number>;
  }
  export function appositionSpectrum(lattice: AppositionLattice): AppositionSpectrum;
  /**
   * Diff two lattices by mask — which unit cells appeared / vanished.
   * Interpretive: interstitial defects = anonymous; named species transfer = handle stability.
   */
  export interface AppositionLatticeDelta {
      added: AppositionCell[];
      removed: AppositionCell[];
      /** Same name, different mask — content doping of a named site. */
      remasked: Array<{
          name: string;
          before: AppositionCell;
          after: AppositionCell;
      }>;
      stableMasks: number;
  }
  export function diffAppositionLattices(before: AppositionLattice, after: AppositionLattice): AppositionLatticeDelta;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/ast-affordances" {
  /**
   * Lexer-to-AST Structural Affordances
   *
   * Pure, O(n) / O(log n) structural navigation helpers bridging lexer tokens
   * and AST nodes without mutating `Token` or `ASTNode` shapes:
   *
   * - `indexTokenBrackets(tokens)`: single-pass bracket pairing, nesting depth,
   *   enclosing pair lookup, and unmatched opener/closer indices.
   * - `ancestryAtOffset(root, offset)`: outermost-to-innermost AST ancestry at a
   *   UTF-16 offset, enclosing `UniformContainer` chain, and deduplicated
   *   innermost-to-outermost `selectionLadder` (directly powering selection
   *   expansion in LSP, spw.quest, and factshift.center).
   * - `containerTokens(container, tokens, index?)`: O(log n) link from any
   *   `UniformContainer` to its lexer open/close tokens, nesting depth, and
   *   `leftGap` / `rightGap` edge topology.
   *
   * Zero DOM and zero Node imports so browser bundles and `.d.ts` releases can
   * share the exact same shapes.
   */
  import type { ASTNode, OperationNode, Span, Token, TokenGapEdge } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type UniformContainer } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/uniform-container";
  export type BracketSide = 'open' | 'close';
  export interface TokenBracketIndex {
      /** Nesting depth at every token index (openers & matching closers sit at their enclosing depth). */
      depths: readonly number[];
      /** Open <-> close index mapping for matched delimiter tokens. */
      pairs: ReadonlyMap<number, number>;
      /** Indices of opening delimiter tokens with no matching closer. */
      unmatchedOpens: readonly number[];
      /** Indices of closing delimiter tokens with no matching opener. */
      unmatchedCloses: readonly number[];
      depthAt(tokenIndex: number): number;
      pairOf(tokenIndex: number): number | undefined;
      sideOf(tokenIndex: number): BracketSide | undefined;
      /** Innermost matched `[openIndex, closeIndex]` enclosing `tokenIndex`, or `null`. */
      enclosingPair(tokenIndex: number): [
          number,
          number
      ] | null;
  }
  /**
   * Single-pass O(n) bracket index over a lexer token stream.
   */
  export function indexTokenBrackets(tokens: readonly Token[]): TokenBracketIndex;
  export interface SelectionStep {
      /** Half-open UTF-16 start offset. */
      start: number;
      /** Half-open UTF-16 end offset. */
      end: number;
      nodeType: ASTNode['type'];
      containerKind?: UniformContainer['kind'];
  }
  export interface ASTAncestry {
      offset: number;
      /** Ordered outermost-to-innermost AST nodes containing `offset`. */
      chain: ASTNode[];
      /** Innermost AST node containing `offset`. */
      leaf: ASTNode;
      /** Enclosing containers outermost-to-innermost in uniform shape. */
      containers: UniformContainer[];
      /**
       * Deduplicated selection-expansion ladder from innermost leaf outward
       * through each enclosing container up to root.
       */
      selectionLadder: SelectionStep[];
  }
  /**
   * Walk the AST from `root` to the innermost node covering half-open UTF-16
   * `offset`, returning both the enclosing `UniformContainer` chain and a
   * deduplicated innermost-to-outermost `selectionLadder`.
   */
  export function ancestryAtOffset(root: ASTNode, offset: number): ASTAncestry | null;
  export interface ContainerTokenEdges {
      openIndex: number;
      closeIndex?: number;
      openToken: Token;
      closeToken?: Token;
      /** Enclosing bracket depth of this container (`0` at top level). */
      depth: number;
      leftGap?: TokenGapEdge;
      rightGap?: TokenGapEdge;
  }
  /**
   * Link a `UniformContainer` back to its lexer open/close tokens, nesting depth,
   * and `leftGap` / `rightGap` edge topology in O(log n).
   */
  export function containerTokens(container: UniformContainer, tokens: readonly Token[], bracketIndex?: TokenBracketIndex): ContainerTokenEdges | null;
  export interface IndexedContainer {
      index: number;
      container: UniformContainer;
      /** Container nesting depth (`0` for top-level containers). */
      depth: number;
      /** Index of enclosing parent container in the returned list, or `null` at top level. */
      parentIndex: number | null;
      /** Child-ordinal path among sibling containers from outermost to this container. */
      path: number[];
  }
  /**
   * Collect every container node under `root` in document order as a flat,
   * parent-indexed list of `UniformContainer` views.
   */
  export function collectContainers(root: ASTNode): IndexedContainer[];
  export interface ActChainStep {
      operator: Token<'OPERATOR'>;
      position: 'prefix' | 'postfix';
      node: OperationNode;
  }
  export interface ActChainView {
      direction: 'prefix' | 'postfix' | 'mixed';
      /** Operators in written order (outermost-first for prefix chains, nearest-first for postfix chains). */
      steps: ActChainStep[];
      /** Innermost non-Operation operand governed by the chain, when present. */
      operand?: ASTNode;
      span: Span;
  }
  /**
   * Flatten a nested `OperationNode` spine (`!=name`, `name!=`, `<x>=`, `~*x`)
   * into an ordered list of operator steps and its innermost governed operand.
   */
  export function readActChain(node: OperationNode): ActChainView;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/authority" {
  /**
   * Authority declarations — what a module surface claims its subject may do.
   *
   *   ^["module"]{
   *     @self: ~"../js/kernel/dom-contracts.js"
   *     !writes: << dataset[*] ; style[*] >>
   *     &joins: << MutationObserver ; pointerdown >>
   *   }
   *
   * These are claims about code, and claims about code drift. A developer adds a
   * `document.addEventListener` or a `.dataset.x =` without touching the surface,
   * and the declaration quietly becomes fiction. This reads the claims so a
   * tracer can compare them against what the subject actually does.
   *
   * The stream interior is read as text rather than through its AST. `;` is the
   * sequential schedule separator (streams / CA pipelines), but claim split still
   * uses text so qualifier forms like `dataset[*]` stay robust — the tree may
   * fragment those, while the list-of-names reading is more faithful.
   *
   * Portable: parsing and slicing only. Inspecting the subject belongs to the
   * caller, which needs a filesystem and a JavaScript parser.
   */
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /** Facets read as authority claims, keyed by the sigil+label that introduces them. */
  export const AUTHORITY_FACETS: {
      readonly '!writes': "writes";
      readonly '&joins': "joins";
      readonly '!reads': "reads";
  };
  export type AuthorityKind = (typeof AUTHORITY_FACETS)[keyof typeof AUTHORITY_FACETS];
  export interface AuthorityClaim {
      kind: AuthorityKind;
      /** Name as written, without any qualifier: `dataset` from `dataset[*]`. */
      name: string;
      /** Frame qualifier when present: `*` from `dataset[*]`. */
      qualifier?: string;
      /** Full claim text, for reporting. */
      raw: string;
      span: Span;
  }
  export interface AuthorityDeclaration {
      /** Subject path from `@self`, as written, when the surface names one. */
      self?: string;
      claims: AuthorityClaim[];
      span: Span;
  }
  /**
   * Read every authority facet in `source`, grouped by the surface that holds it.
   *
   * A surface with no `@self` still yields its claims — the tracer decides what to
   * do with claims it cannot attribute to a file.
   */
  export function readAuthorityDeclarations(source: string): AuthorityDeclaration[];
  /** What a subject file was observed to actually do. */
  export interface ObservedAuthority {
      kind: AuthorityKind;
      name: string;
      /** Where in the subject, for reporting: `path:line`. */
      sites: string[];
  }
  export type AuthorityVerdict = 'declared' | 'leak' | 'stale';
  export interface AuthorityFinding {
      kind: AuthorityKind;
      name: string;
      verdict: AuthorityVerdict;
      /** Subject sites, when observed. */
      sites?: string[];
      /** Declaration span, when declared. */
      span?: Span;
  }
  /**
   * Compare declared authority against observed authority.
   *
   * - `leak` — the subject does it and the surface never said so. This is the
   *   finding that matters: authority a reader of the surface cannot know about.
   * - `stale` — the surface claims it and the subject no longer does it. Weaker,
   *   but it is how a declaration becomes decorative.
   *
   * A claim qualified `[*]` matches any observed name sharing its head, so
   * `dataset[*]` covers every `dataset` write rather than needing one claim each.
   */
  export function reconcileAuthority(declared: AuthorityClaim[], observed: ObservedAuthority[]): AuthorityFinding[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/brace-projection" {
  /**
   * BraceProjection — declared semantic surface for paired boundaries.
   *
   * Layout-only claims must preserve this projection under same-profile reparse.
   * Kind, placement, and channel drift are structure (or stronger), never format.
   *
   * @see docs/theory/spw/operational-devices.spw (pair_preservation, semantic differential)
   * @see docs/theory/spw/inline-composites.spw
   * @see packages/spw-seed/src/canonical/topography-probe.ts
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  export type BraceKind = 'scope' | 'frame' | 'body' | 'capsule' | 'stream' | 'nrange';
  export interface BraceKindCounts {
      scope: number;
      frame: number;
      body: number;
      capsule: number;
      stream: number;
      nrange: number;
  }
  export type BracePlacement = 'shell' | 'medial';
  export interface BraceProjection {
      kinds: BraceKindCounts;
      coupleOps: number;
      medials: number;
      shells: number;
      /** Sorted multiset of channel atoms (capsule tags / numeric channels). */
      channels: string[];
      /** Stable fingerprint for equality (kinds + couple + medials + channels). */
      signature: string;
  }
  export type BraceDeltaSeverity = 'none' | 'layout_ok' | 'channel' | 'placement' | 'kind' | 'couple';
  export interface BraceProjectionDelta {
      equal: boolean;
      severity: BraceDeltaSeverity;
      kindDeltas: BraceKindCounts;
      coupleOpsDelta: number;
      medialsDelta: number;
      shellsDelta: number;
      channelsAdded: string[];
      channelsRemoved: string[];
      findings: string[];
  }
  export type MutationUseClass = 'noop' | 'layout_safe' | 'review_channel' | 'review_structure' | 'refuse_health' | 'unknown';
  export interface MutationUsefulness {
      class: MutationUseClass;
      /** One-line action for agents / CLI */
      advice: string;
      /** Whether a layout-profile --write should be allowed (projection-stable) */
      writeSafeLayout: boolean;
      findings: string[];
  }
  /**
   * Extract BraceProjection from parsed AST (or parse source if string given).
   */
  export function extractBraceProjection(sourceOrAst: string | ASTNode | null | undefined): BraceProjection;
  export function braceProjectionDelta(before: BraceProjection, after: BraceProjection): BraceProjectionDelta;
  /**
   * Classify a planned mutation for agents: what to do next.
   */
  export function classifyMutationUsefulness(input: {
      changed: boolean;
      healthRegressed: boolean;
      parseHealthy: boolean;
      braceEqual: boolean;
      structureMoved: boolean;
      layoutOnlyCandidate: boolean;
      layoutVectorPositive: boolean;
      nonLayoutVectorAxes: boolean;
  }): MutationUsefulness;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/canonicalize" {
  /**
   * Canonicalization Utilities
   *
   * Normalizes Spw source for hashing and comparison.
   * This is intentionally deterministic and portable (no Node-only crypto).
   *
   * Formatting capabilities (opt-in):
   *   indentBraces           — auto-indent by brace depth (string-safe)
   *   alignComments          — align trailing # comments to a consistent column
   *   blankLineBetweenFrames — ensure exactly one blank line between ^["..."]{ } blocks
   *   reflowProse            — wrap block-level `#` prose to printWidth
   *   migrateSlashComments   — rewrite borrowed `//` line comments to `#` light
   */
  export interface CanonicalOptions {
      /** Normalize all line endings to \n */
      normalizeNewlines: boolean;
      /** Trim trailing whitespace on each line */
      trimTrailingWhitespace: boolean;
      /** Ensure the file ends with a single newline */
      ensureFinalNewline: boolean;
      /** Collapse runs of blank lines to at most one */
      collapseBlankLines: boolean;
      /** Auto-indent content inside { } based on brace depth */
      indentBraces: boolean;
      /** Spaces per indent level (default: 2) */
      indentSize: number;
      /** Align trailing # comments to a consistent column per block */
      alignComments: boolean;
      /** Minimum column for aligned trailing comments (default: 40) */
      commentColumn: number;
      /** Ensure exactly one blank line between top-level ^[...]{} frames */
      blankLineBetweenFrames: boolean;
      /**
       * Reflow consecutive block-level `#` prose to printWidth.
       * Does not touch `#>` / `#:` / `#!` / `##` directives or code.
       * Spw culture: prefer `#` light — do not teach `//` as native comment.
       */
      reflowProse: boolean;
      /** Wrap column for prose reflow (default: 88) */
      printWidth: number;
      /**
       * Convert borrowed `// …` line comments to `# …` Spw light.
       * Does not convert `/* … *\/` block comments (also slash-lore; leave for later dialect).
       */
      migrateSlashComments: boolean;
  }
  export interface CanonicalResult {
      source: string;
      hash: string;
  }
  /** Named bundles for CLI / pulse profiles. */
  export type FormatProfileId = 'canonical' | 'pretty' | 'layout' | 'prose' | 'culture' | 'wide';
  export const FORMAT_PROFILES: Record<FormatProfileId, Partial<CanonicalOptions>>;
  export function resolveFormatProfile(profile: FormatProfileId | string, overrides?: Partial<CanonicalOptions>): CanonicalOptions;
  /**
   * True for reflowable Spw document light (`#` prose) — not directives, not `//`.
   * Culture: `/` has no operator lore yet; do not treat `//` as native Spw comment.
   */
  export function isProseCommentLine(line: string): boolean;
  /** Borrowed C-style line comment (lexer recovery only; not Spw culture). */
  export function isSlashLineComment(line: string): boolean;
  /**
   * Convert `// …` lines to `# …` Spw light. String-safe enough for line-leading only.
   */
  export function migrateSlashCommentsToHash(source: string): string;
  /**
   * Wrap words to width; empty text → empty paragraph (caller may emit marker-only).
   */
  export function wrapWords(text: string, width: number): string[];
  /**
   * Reflow consecutive prose comment lines sharing indent + marker.
   * Does not reflow inside code / string-heavy lines.
   */
  export function reflowProseBlocks(source: string, printWidth: number): string;
  /**
   * Deterministically normalize and hash source.
   */
  export function canonicalize(input: string, options?: Partial<CanonicalOptions>): CanonicalResult;
  /**
   * The short content hash of a string: 16 hex characters of its UTF-8 SHA-256,
   * the same as textHash. Kept under this name for its many callers; it was a
   * 32-bit FNV over UTF-16 units until the hashes became one.
   */
  export function hashString(value: string): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/catalog" {
  /**
   * Language catalog — completion vocabulary for LSP/CLI/snippets.
   *
   * Prefer **Spw-native** relational channels (couples, depends-on, maps-to…)
   * over host-domain metaphors. Medial capsules accept any identifier; this
   * list is guidance for authors, not a closed grammar.
   *
   * Configure further via Spw surfaces (conventions, registries) — not host JSON.
   *
   * @spw:portable:seed
   */
  export interface MedialChannelDef {
      name: string;
      description: string;
      category: 'relational' | 'temporal' | 'structural' | 'semantic';
  }
  /**
   * Default medial channel completions — graph/edge physics, not sensory host words.
   * Qualitative freeform channels remain legal syntax; they are not promoted here.
   */
  export const MEDIAL_CAPSULE_CHANNELS: readonly MedialChannelDef[];
  export interface ValenceParticleDef {
      name: string;
      role: string;
      description: string;
  }
  export const VALENCE_PARTICLES: Record<string, ValenceParticleDef>;
  export interface TemplateSlotDef {
      name: string;
      description: string;
  }
  /** Spw-shaped template holes — avoid host-domain saga/genre unless in domain packs. */
  export const TEMPLATE_SLOTS: readonly TemplateSlotDef[];
  export interface SigilSnippetDef {
      label: string;
      insert: string;
      detail?: string;
  }
  export const SIGIL_SNIPPET_CATALOG: Record<string, SigilSnippetDef[]>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/change-report" {
  /**
   * ChangeReport — lex + brace/AST narrative for two source revisions.
   *
   * Path-match: token LCS + brace projection + nest-path skeleton (phase 4b).
   * Container labels ride on nest paths for delta; label renames are not layout-only.
   * Full TED AST diff remains deferred.
   *
   * Layout-only law (measured):
   *   brace.equal ∧ nest.skeletonEqual ∧ nest.labelsEqual
   *   ∧ structuralOps === 0 ∧ lex.triviaOnly
   *
   * @see packages/spw-seed/src/canonical/differential.ts
   * @see packages/spw-seed/src/canonical/brace-projection.ts
   * @see packages/spw-seed/src/canonical/nest-path.ts
   * @see docs/theory/spw/operational-field.spw
   */
  import type { TokenType } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type BraceProjectionDelta } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/brace-projection";
  import { type NestPathDelta, type NestPathLattice } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/nest-path";
  export const CHANGE_REPORT_VERSION: "spw.change_report/1";
  export type LexOpKind = 'equal' | 'insert' | 'delete' | 'replace';
  export interface LexTokenKey {
      type: TokenType;
      value: string;
      trivia: boolean;
  }
  export interface LexOp {
      kind: LexOpKind;
      /** Condensed key for the before token (delete/replace/equal). */
      before?: LexTokenKey;
      /** Condensed key for the after token (insert/replace/equal). */
      after?: LexTokenKey;
  }
  export interface LexChangeReport {
      beforeCount: number;
      afterCount: number;
      triviaBefore: number;
      triviaAfter: number;
      /** Non-trivia sequence lengths. */
      structuralBefore: number;
      structuralAfter: number;
      inserted: number;
      deleted: number;
      replaced: number;
      equal: number;
      /** True when non-trivia sequences are identical (only trivia may differ). */
      triviaOnly: boolean;
      /** Count of insert+delete+replace on the structural sequence. */
      structuralOps: number;
      /** Capped op sample for dual-read / debug (not full LCS dump). */
      sampleOps: LexOp[];
  }
  export interface AstChangeReport {
      /** Brace projection equality — count/signature gate. */
      braceEqual: boolean;
      brace: BraceProjectionDelta;
      /** Nest-path forests for both revisions. */
      nestBefore: NestPathLattice;
      nestAfter: NestPathLattice;
      /** Nest skeleton + label delta (container labels where present). */
      nest: NestPathDelta;
      /**
       * Structural path-match: brace equal ∧ nest skeleton equal.
       * Label renames keep pathMatch true but clear layoutOnly.
       */
      pathMatch: boolean;
      findings: string[];
  }
  export interface ChangeReport {
      version: typeof CHANGE_REPORT_VERSION;
      beforeHash: string;
      afterHash: string;
      identity: boolean;
      lex: LexChangeReport;
      ast: AstChangeReport;
      /**
       * brace equal ∧ nest skeleton equal ∧ nest labels equal
       * ∧ structuralOps === 0 ∧ triviaOnly
       */
      layoutOnly: boolean;
      /** Line-oriented edit count from differential (not identity of layoutOnly). */
      editSpans: number;
      note: string;
  }
  /** Compare two sources at the token level (structural sequence + trivia counts). */
  export function compareLex(before: string, after: string): LexChangeReport;
  /**
   * AST/form compare — brace counts + nest-path skeleton (with container labels).
   * Does not invent full TED; topographyProbe remains for richer topology.
   */
  export function compareAst(before: string, after: string): AstChangeReport;
  /** Build a full ChangeReport for two revisions of one surface. */
  export function buildChangeReport(before: string, after: string, options?: {
      uri?: string;
  }): ChangeReport;
  /**
   * Spw dual-read disclosure of a ChangeReport.
   * Nested frames = groups (representational-disclosure doctrine).
   */
  export function formatChangeReportSpw(report: ChangeReport): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/composition-forms" {
  /**
   * Composition forms — geometric multi-term surfaces as intermediate products.
   *
   * PathRef overfit: ~<name> is membrane potential, not a path.
   * These forms compose Acts and Bounds without camelCase kv bags.
   *
   * Forms:
   *   conceptual_probe   — <file>@"appendix.spw"?  (membrane · perspective · probe)
   *   act_consequence    — !{…} ~<consequence> | ?{…} ~<consequence>
   *                        (and observation-wrapped (!{…}) / (?{…}))
   *
   * @see docs/theory/spw/operator-atlas.spw
   * @see docs/theory/spw/em-fixity-association.spw
   * @see docs/theory/spw/onf.spw (postfix still sequential at surface; fold here)
   */
  import type { OperationNode, SequenceNode, TermNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export const COMPOSITION_FORM_VERSION: "spw.composition_form/1";
  export type CompositionKind = 'conceptual_probe' | 'act_consequence';
  export interface ConceptualProbeForm {
      version: typeof COMPOSITION_FORM_VERSION;
      kind: 'conceptual_probe';
      /** Host membrane / file capsule or path. */
      host: TermNode;
      /** Lens path string (appendix). */
      lens: string;
      /** Whether trailing ? probe was present. */
      probe: boolean;
      /** Observation wrap around host if any. */
      scopedHost: boolean;
  }
  export interface ActConsequenceForm {
      version: typeof COMPOSITION_FORM_VERSION;
      kind: 'act_consequence';
      /**
       * Leading Act with body:
       *   !{…} — discharge / fire
       *   ?{…} — probe / query (same membrane link; different Act)
       */
      act: OperationNode;
      /** '!' discharge or '?' probe. */
      head: '!' | '?';
      /** ~ membrane potential (capsule subject) or residual term. */
      consequence: TermNode;
      /** Act wrapped in () observation scope. */
      scoped: boolean;
      /** Consequence channel/name when capsule. */
      consequenceName?: string;
  }
  export type CompositionForm = ConceptualProbeForm | ActConsequenceForm;
  /**
   * Fold a top-level sequence into a composition form when the silhouette matches.
   * Returns null if the sequence is ordinary juxtaposition.
   */
  export function recognizeCompositionSequence(sequence: SequenceNode): CompositionForm | null;
  /** Recognize from a full parse of source text. */
  export function recognizeCompositionSource(source: string): CompositionForm | null;
  /** Host label for dual-read / runtime (file membrane name or path). */
  export function hostLabel(host: TermNode): string;
  /** Intermediate ONF-ish frame description (portable JSON product). */
  export function compositionToProduct(form: CompositionForm): {
      version: typeof COMPOSITION_FORM_VERSION;
      kind: CompositionKind;
      frames: Record<string, string | boolean | undefined>;
  };
  /** Nested-frame dual-read — geometric, not camelHump kv bags. */
  export function formatCompositionSpw(form: CompositionForm): string;
  /** Body text summary from !{…} for runtime notes. */
  export function actBodySketch(act: OperationNode): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/content-hash" {
  /**
   * Content hashing that runs anywhere seed runs: synchronous, dependency-free,
   * over a string's UTF-8 bytes.
   *
   * `sha256Hex(text)` returns the same digest as node:crypto's
   * `createHash('sha256').update(text).digest('hex')`, so moving seed and the
   * runtime off node:crypto changes no stored hash, and both bundle for a browser.
   *
   * It is the one home for content hashes (runtime-maintenance ~[one_hash_module]):
   * a short hash is a prefix of the same SHA-256, so every reader of the same
   * bytes gets the same name, in node or in a browser.
   */
  /** The UTF-8 byte length of a string, as Buffer.byteLength(text, 'utf8') reports it. */
  export function utf8ByteLength(text: string): number;
  /** SHA-256 of raw bytes, as 64 lowercase hex characters. */
  export function sha256HexBytes(bytes: Uint8Array): string;
  /** SHA-256 of a string's UTF-8 bytes, as 64 lowercase hex characters. */
  export function sha256Hex(text: string): string;
  /** Hex characters in a short content hash: 64 bits of the SHA-256. */
  export const TEXT_HASH_LENGTH = 16;
  /** The short content hash: the first `length` hex characters of the text's SHA-256. */
  export function textHash(text: string, length?: number): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/corpus-disclosure" {
  /**
   * Corpus / population / topography dual-read — formatSpwCard only.
   *
   * Avoid hand-rolled Spw string assembly; keep disclosure structure in facet trees
   * so escaping, lists, paths, and nesting stay one code path.
   *
   * @see docs/theory/spw/representational-disclosure.spw
   * @see packages/spw-seed/src/math/corpus.ts (product types)
   */
  import type { CorpusProduct, PopulationRow, TopographyReport } from "spw-release:2026.12.27/workbench/spw-seed/src/math/corpus";
  /** Dual-read population rows — path facets, not free-form path frames. */
  export function formatPopulationSpw(rows: readonly PopulationRow[], options?: {
      among?: string[];
      limit?: number;
  }): string;
  /** Dual-read topography / graph product. */
  export function formatTopographySpw(topo: TopographyReport, options?: {
      among?: string[];
      label?: string;
      memo?: string;
      hubLimit?: number;
      brokenLimit?: number;
  }): string;
  /** Corpus product dual-read: head card + optional population card. */
  export function formatCorpusProductSpw(product: CorpusProduct, options?: {
      rowLimit?: number;
      includeRows?: boolean;
  }): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/derived-marks" {
  /**
   * Derived marks — a mark whose value is computed from the surface, not stored.
   *
   * A cache block is a summary of the rest of a document: `~#open_count` counts
   * the open questions, `~#last_stream` names the newest entry. It goes stale
   * because nothing recomputes the summary — the value was written once by hand
   * and the document moved on without it. Every plan in this repository has a
   * cache block that lies for exactly this reason.
   *
   * A derived mark closes that gap. It is an ordinary annotation whose value is
   * produced by a *deriver* — a function handed the whole tree — and refreshed
   * as a semantic edit, so `~#` finally means what its stance claims: deferred
   * state, computed on demand rather than asserted and forgotten.
   *
   * The deriver signature is deliberately open. A structural deriver reads the
   * tree (the derivers here). A runtime-sourced deriver would evaluate the
   * surface and read register state — and because seed stays portable, that one
   * is supplied from outside through this same seam rather than imported here.
   * The selector locates; the deriver decides where the value comes from.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  import type { SemanticRule } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/semantic-edit";
  /** What a deriver is handed to compute a mark's new value. */
  export interface DeriveContext {
      /** The matched annotation node. */
      node: ASTNode;
      /** The whole parsed surface. */
      root: ASTNode;
      /** The surface source, for derivers that read spans directly. */
      source: string;
  }
  /** Computes a mark's value, or null to leave it untouched. */
  export type MarkDeriver = (ctx: DeriveContext) => string | null;
  /**
   * A rule that refreshes the value of every `~#name` mark from a deriver.
   *
   * Matches the annotation by name across any stance, and replaces only the
   * value literal — the mark and its stance are never touched. A deriver that
   * returns null, or a value equal to what is already there, produces no edit.
   */
  export function deriveMark(name: string, derive: MarkDeriver): SemanticRule;
  /**
   * Count the operations of one operator kind directly inside a named frame.
   *
   * `countOps("open", "?")` is the number of open questions — the honest value of
   * `~#open_count`, recomputed from the questions themselves.
   */
  export function countOps(frameLabel: string, operator: string): MarkDeriver;
  /**
   * The newest entry timestamp inside a named frame, with or without a time.
   *
   * The honest value of `~#last_stream`, which had drifted hours behind the
   * entries it was meant to name. Scoped to the frame so the mark's own stale
   * value — a timestamp elsewhere in the cache block — cannot be what refreshes
   * it.
   */
  export function latestTimestamp(frameLabel: string): MarkDeriver;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential" {
  /**
   * Source differentials — ordered text edits with strata and mutation vectors.
   *
   * A differential is a plan from `before` → `after` under a named rule and
   * stratum. Applying edits is pure effect.l1.memory; workspace write authority
   * is effect.l2.workspace and lives outside this module.
   *
   * @see docs/theory/spw/operational-topography.spw (layout_differential, mutation_profile)
   * @see docs/theory/spw/operational-devices.spw (semantic differentials)
   */
  export type DifferentialStratum = 'source' | 'structure' | 'layout' | 'reference' | 'operation' | 'script';
  /**
   * Effect ceiling for planned mutations (transport + kernel share these ids).
   */
  export type EffectGrade = 'effect.l0.measure' | 'effect.l1.memory' | 'effect.l2.workspace' | 'effect.l3.external';
  /**
   * How an evidence contribution was produced.
   *
   * These values are categories, not grades: a reported preference is neither
   * above nor below an observed syntax span. Effect authority remains a separate
   * ordered concept.
   */
  export const EVIDENCE_BASES: readonly [
      "observed",
      "derived",
      "reported"
  ];
  export type EvidenceBasis = (typeof EVIDENCE_BASES)[number];
  /** The subject of an evidence contribution, independent of how it was made. */
  export const EVIDENCE_DOMAINS: readonly [
      "source",
      "syntax",
      "structure",
      "topology",
      "layout",
      "runtime",
      "architecture",
      "preference"
  ];
  export type EvidenceDomain = (typeof EVIDENCE_DOMAINS)[number];
  /** The contribution an item of evidence makes to a result. */
  export const EVIDENCE_ROLES: readonly [
      "match",
      "filter",
      "projection",
      "annotation"
  ];
  export type EvidenceRole = (typeof EVIDENCE_ROLES)[number];
  /** Versioned tool or code path that emitted an evidence contribution. */
  export interface EvidenceProducer {
      id: string;
      version: string;
  }
  /** Immutable identity of an artifact used as evidence. */
  export interface EvidenceArtifactRef {
      id: string;
      revision: string;
  }
  /** Versioned method used to derive evidence from one or more artifacts. */
  export interface EvidenceMethod {
      id: string;
      version: string;
      deterministic: boolean;
      /** Hash of the exact heuristic or profile configuration, when applicable. */
      profileHash?: string;
  }
  /** Recomputable description of uncertainty emitted by a derivation method. */
  export interface EvidenceUncertainty {
      measure: string;
      value: number;
      unit?: string;
  }
  /** Attributed human, agent, or model identity credited with a report. */
  export interface EvidenceReporter {
      id: string;
      kind: 'human' | 'agent' | 'model';
      /** Software or model version when the reporter has one. */
      version?: string;
  }
  export interface ObservedEvidenceProvenance {
      producer: EvidenceProducer;
      artifact: EvidenceArtifactRef;
  }
  export interface DerivedEvidenceProvenance {
      producer: EvidenceProducer;
      method: EvidenceMethod;
      inputs: readonly [
          EvidenceArtifactRef,
          ...EvidenceArtifactRef[]
      ];
      /** Present only for method-derived evidence, never for direct observations or reports. */
      uncertainty?: EvidenceUncertainty;
  }
  export interface ReportedEvidenceProvenance {
      producer: EvidenceProducer;
      reporter: EvidenceReporter;
      context?: EvidenceArtifactRef;
  }
  interface EvidenceContributionBase {
      domain: EvidenceDomain;
      role: EvidenceRole;
  }
  export interface ObservedEvidenceContribution extends EvidenceContributionBase {
      basis: 'observed';
      provenance: ObservedEvidenceProvenance;
  }
  export interface DerivedEvidenceContribution extends EvidenceContributionBase {
      basis: 'derived';
      provenance: DerivedEvidenceProvenance;
  }
  export interface ReportedEvidenceContribution extends EvidenceContributionBase {
      basis: 'reported';
      provenance: ReportedEvidenceProvenance;
  }
  /**
   * Portable evidence descriptor. Narrow on `basis` to obtain the provenance
   * required for that basis; no ordering or "at most" relation is defined.
   */
  export type EvidenceContribution = ObservedEvidenceContribution | DerivedEvidenceContribution | ReportedEvidenceContribution;
  export const EFFECT_L0_MEASURE: "effect.l0.measure";
  export const EFFECT_L1_MEMORY: "effect.l1.memory";
  export const EFFECT_L2_WORKSPACE: "effect.l2.workspace";
  export const EFFECT_L3_EXTERNAL: "effect.l3.external";
  export const EFFECT_GRADE_ORDER: Record<EffectGrade, number>;
  export function effectGradeAtMost(grade: EffectGrade, ceiling: EffectGrade): boolean;
  /**
   * UTF-16 code-unit offsets into the full source string (JS string indexing).
   * Not line/column; convert at the editor boundary when needed.
   */
  export interface SourceEdit {
      /** Inclusive start offset */
      start: number;
      /** Exclusive end offset */
      end: number;
      /** Replacement text (empty string = delete) */
      newText: string;
      /** Rule that produced this edit */
      ruleId: string;
      /** Differential stratum */
      stratum: DifferentialStratum;
  }
  export interface MutationVector {
      layout_delta: number;
      token_delta: number;
      structure_delta: number;
      label_delta: number;
      reference_delta: number;
      script_delta: number;
      edit_count: number;
      bytes_delta: number;
  }
  export interface SourceDifferential {
      beforeHash: string;
      afterHash: string;
      beforeLength: number;
      afterLength: number;
      edits: SourceEdit[];
      vector: MutationVector;
      identity: boolean;
  }
  /**
   * Apply ordered non-overlapping edits (sorted by start ascending).
   * Edits must not overlap; later edits are applied after earlier ones by
   * processing from end → start so offsets stay valid.
   */
  export function applyEdits(source: string, edits: readonly SourceEdit[]): string;
  /**
   * Build a minimal line-oriented differential between two sources.
   * Common prefix/suffix lines are preserved; the middle is one replace edit
   * (or several line-local edits when single-line changes dominate).
   */
  export function differentialFromSources(before: string, after: string, ruleId: string, stratum: DifferentialStratum, hash: (s: string) => string): SourceDifferential;
  export function zeroVector(): MutationVector;
  export function mergeVectors(a: MutationVector, b: MutationVector): MutationVector;
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/dream-schedule" {
  /**
   * Dream schedule — soft, beat-scheduled subtree modeling.
   *
   * "Dreaming" is effect.l0.measure modeling: invent / map / formula / form
   * sequences over a locus tree without workspace write. Construct *play*
   * layers expand + form wrap; mutation stays dry unless explicitly elevated.
   *
   * @see docs/runtime/md/form-play.md
   * @see packages/spw-cli dream / play
   */
  export type DreamPhaseId = 'rest' | 'invent' | 'topo' | 'formula' | 'form' | 'select' | 'mutate_dry' | 'compose' | 'awaken';
  export type DreamPhaseEffect = 'effect.l0.measure' | 'effect.l1.memory';
  export interface DreamPhase {
      id: DreamPhaseId;
      /** Beats to dwell (relative weight) */
      beats: number;
      effect: DreamPhaseEffect;
      /** Abstract act description */
      act: string;
      /** CLI-ish hint (not executed here) */
      hint: string;
  }
  export interface DreamSchedule {
      version: 'spw.dream/1';
      id: string;
      description: string;
      phases: DreamPhase[];
      /** Total beats in one cycle */
      cycleBeats: number;
      loop: boolean;
  }
  export interface DreamTick {
      beat: number;
      cycle: number;
      phase: DreamPhase;
      phaseBeat: number;
      progress: number;
  }
  export interface DreamRunnerState {
      schedule: DreamSchedule;
      beat: number;
      cycle: number;
      /** Absolute beat offset into current phase */
      phaseIndex: number;
      phaseBeat: number;
  }
  /** Soft overnight-style modeling: rest → invent → form → formula → topo → rest */
  export const DREAM_SCHEDULE_SOFT: DreamSchedule;
  /** Construct play: expand template holes then form-label then dry mutate */
  export const DREAM_SCHEDULE_PLAY: DreamSchedule;
  /** Deep scan: full sense loop once per cycle */
  export const DREAM_SCHEDULE_DEEP: DreamSchedule;
  export const DREAM_SCHEDULES: Record<string, DreamSchedule>;
  export function createDreamRunner(schedule: DreamSchedule | string): DreamRunnerState;
  /** Advance one beat; returns the tick observation. */
  export function dreamTick(state: DreamRunnerState): DreamTick;
  /** Peek current phase without advancing. */
  export function dreamPeek(state: DreamRunnerState): DreamPhase;
  export function listDreamSchedules(): Array<{
      id: string;
      description: string;
      cycleBeats: number;
      phases: string;
  }>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/fingerprint" {
  /**
   * Form fingerprint — node-count signature of one parsed expression or surface.
   *
   * A grammar claim is cheap to verify when the contour is a stable Type=count
   * map rather than a tree diff. Completeness rides along so a prose fallback
   * cannot masquerade as the taught shape.
   */
  import { type ParseCompletenessReceipt } from "spw-release:2026.12.27/workbench/spw-seed/src/parser";
  export const FINGERPRINT_VERSION: "spw.fingerprint/1";
  export interface FormFingerprint {
      version: typeof FINGERPRINT_VERSION;
      byType: Record<string, number>;
      total: number;
      signature: string;
      success: boolean;
      complete: boolean;
      proseFallback: boolean;
      actualRootKind?: string;
      expectedRootKind: ParseCompletenessReceipt['expectedRootKind'];
      warningCount: number;
      errorCount: number;
  }
  export interface FingerprintSourceOptions {
      /** Parse as a standalone expression rather than a seed surface. */
      expression?: boolean;
  }
  /** Sorted `Type=count` contour, stable enough to assert in tests. */
  export function formatFingerprintSignature(byType: Record<string, number>): string;
  export function fingerprintSource(source: string, options?: FingerprintSourceOptions): FormFingerprint;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/flow-protocol" {
  /**
   * Flow protocol — prefix/postfix sigils × brace × spacing/adjacency
   * define flows, routines, strategies, procedures, biases, probes.
   *
   * Heuristic recognition for tooling (LSP/CLI/session). Not ONF evaluation law.
   *
   * @see docs/theory/spw/flow-protocol-sigils.spw
   * @see docs/theory/spw/fixity-brace-phrases.spw
   */
  export type FlowRole = 'flow' | 'routine' | 'strategy' | 'procedure' | 'bias' | 'probe' | 'measure' | 'hold' | 'unknown';
  export type FlowFixity = 'prefix' | 'postfix' | 'interior' | 'schedule' | 'adjacent' | 'none';
  /** One recognized protocol unit (phrase or schedule). */
  export interface FlowUnit {
      role: FlowRole;
      fixity: FlowFixity;
      /** Primary sigil or digraph when known. */
      sigil?: string;
      /** Matched surface slice. */
      surface: string;
      index: number;
      line: number;
      /** Adjacent bound kind if detected. */
      bound?: 'frame' | 'body' | 'scope' | 'stream' | 'capsule' | 'none';
      /** Spacing class: tight ActBound, spaced, newline. */
      spacing: 'tight' | 'spaced' | 'newline' | 'schedule';
      /** Confidence 0–1. */
      confidence: number;
      note?: string;
  }
  export interface FlowProtocolModule {
      /** Module / surface id when known. */
      id?: string;
      /** Units in source order. */
      units: FlowUnit[];
      /** Role histogram. */
      roles: Record<FlowRole, number>;
      /** Schedule pipelines found (stream with ; or ||). */
      schedules: string[];
      /** Declared bias axes. */
      biasAxes: string[];
      /** Protocol hooks cited (=exp / =phi / =ceiling). */
      hooks: string[];
  }
  /**
   * Scan source for flow-protocol units.
   */
  export function scanFlowProtocol(source: string, moduleId?: string): FlowProtocolModule;
  /** Summarize module as one-line protocol signature. */
  export function formatFlowProtocolSummary(mod: FlowProtocolModule): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-contours" {
  /**
   * Evidence-bearing views over form ladders.
   *
   * A contour is an ordered observation of a ladder, not a claim that the
   * surfaces are evolutionary stages. Reduction creates a lossy projection and
   * names what it omits. Expansion uses the reduction receipt to reveal nearby
   * points or restore the exact input view.
   *
   * This module is portable: editor, LSP, CLI, and agent surfaces can choose
   * different view densities without changing source or inventing equivalence.
   */
  import { FORM_LADDER_PROFILE, type EnrichmentRole, type FormAxis, type LadderStep, type ResolvedFormLadder } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-ladders";
  import type { ParseHealth } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/topography-probe";
  export type FormContourView = 'full' | 'reduced' | 'expanded';
  export interface FormContourEvidence {
      expectation: LadderStep['parseExpectation'];
      parseHealth: ParseHealth;
      expectationMet: boolean;
      proseFallback: boolean;
  }
  export interface FormContourPoint {
      /** Stable position in the complete catalog ladder. */
      catalogIndex: number;
      id: string;
      surface: string;
      role: EnrichmentRole;
      implies: string;
      /** Axes attributed by the named interpretive ladder profile. */
      axes: readonly FormAxis[];
      /** Parser observation, kept separate from the interpretive role/axes. */
      evidence: FormContourEvidence;
  }
  export interface FormContourDimensions {
      visiblePointCount: number;
      catalogPointCount: number;
      roleVariety: number;
      structuredEvidenceCount: number;
      conceptualSlotCount: number;
      failedExpectationCount: number;
      axisCoverage: {
          covered: number;
          declared: number;
          ratio: number;
          /** Axes implied by visible roles but absent from the ladder declaration. */
          undeclared: FormAxis[];
      };
  }
  export interface FormContour {
      profile: typeof FORM_LADDER_PROFILE;
      ladderId: string;
      ladderKind: ResolvedFormLadder['kind'];
      declaredAxes: readonly FormAxis[];
      view: FormContourView;
      /** Signature of the complete catalog ladder from which this view derives. */
      catalogSignature: string;
      /** Signature of parser observations visible in this view. */
      evidenceSignature: string;
      /** Signature of the ordered points visible in this view. */
      viewSignature: string;
      points: FormContourPoint[];
      omittedPointIds: string[];
      dimensions: FormContourDimensions;
  }
  export type FormReductionPolicy = 'endpoints' | 'evidence' | 'axes' | 'balanced';
  export interface FormContourReduction {
      operation: 'reduce';
      policy: FormReductionPolicy;
      inputSignature: string;
      outputSignature: string;
      contour: FormContour;
      omittedPoints: FormContourPoint[];
      loss: {
          kind: 'none' | 'projection';
          omittedPointCount: number;
          omittedRoles: EnrichmentRole[];
          omittedAxes: FormAxis[];
          omittedStructuredEvidence: number;
      };
      /** A non-identity projection never claims semantic equivalence. */
      semanticEquivalence: 'identity' | 'not_claimed';
      /** The receipt retains the exact input contour for restoration. */
      reversible: 'identity' | 'with_receipt';
      original: FormContour;
  }
  export interface FormContourExpansion {
      operation: 'expand';
      inputSignature: string;
      outputSignature: string;
      contour: FormContour;
      addedPointIds: string[];
      remainingOmittedPointIds: string[];
      exactRestore: boolean;
  }
  /** Observe a complete ladder with interpretive axes and measured parser evidence. */
  export function contourFormLadder(ladderOrQuery: ResolvedFormLadder | string): FormContour | undefined;
  /**
   * Project a contour to a named density. This is explicitly not a semantic
   * equivalence transform unless it is the identity projection.
   */
  export function reduceFormContour(contour: FormContour, options?: {
      policy?: FormReductionPolicy;
      maxPoints?: number;
  }): FormContourReduction;
  /**
   * Reveal points around the reduced anchors, or restore the entire input view.
   * Expansion never reparses or guesses missing content; it reads the receipt.
   */
  export function expandFormContour(reduction: FormContourReduction, options?: {
      radius?: number;
      full?: boolean;
  }): FormContourExpansion;
  /** Restore the exact contour retained by a reduction receipt. */
  export function restoreFormContour(reduction: FormContourReduction): FormContour;
  export function formatFormContour(contour: FormContour): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-geometry" {
  /**
   * Form geometry — compositional label mobility across liminal shapes.
   *
   * Builds on paired-boundary/operator ladders with an explicit geometry:
   *
   *   LabelSite  ×  LiminalShape  ×  Bound?  →  position
   *   MobilityRule: position → position  (rewrite, inverse, compose, status)
   *   ReferenceProgression: ordered sites a label travels as it becomes addressable
   *   HigherOrderForm: named compositions of mobility rules
   *
   * Aimed at rules that can *develop* computationally: each rule carries
   * status implemented | partial | proposed and optional pure apply().
   *
   * Runtime register liminality (local→liminal→visible→global) is a parallel
   * axis — bridged, not collapsed into surface geometry.
   *
   * @see docs/theory/spw/form-geometry.spw
   * @see packages/spw-seed/src/canonical/form-ladders.ts
   * @see packages/spw-runtime/src/state/types.ts (LIMINALITY_ORDER)
   */
  import type { BoundaryLadderId } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-ladders";
  import { type ParseHealth, type TopographyDelta } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/topography-probe";
  /**
   * Where a label can sit relative to Acts/Bounds (canonical coordinates).
   * Not left/right — site geometry.
   */
  export type LabelSite = 'free' | 'operator_adjacent' | 'frame_param' | 'facet_key' | 'header' | 'capsule_tag' | 'path_node' | 'ref_handle' | 'couple_peer' | 'interior_term' | 'stream_slot' | 'register_meta' | 'pair_open' | 'pair_close';
  /**
   * Shape of liminality — how “open / transitional / addressable” the site is.
   * Orthogonal to runtime Liminality (local|liminal|visible|global), but mappable.
   */
  export type LiminalShape = 'void' | 'hole' | 'aperture' | 'chamber' | 'egress' | 'exterior' | 'membrane' | 'channel' | 'published';
  /** Runtime register liminality — bridge target, not surface law. */
  export type RegisterLiminality = 'local' | 'liminal' | 'visible' | 'global';
  export const REGISTER_LIMINALITY_ORDER: readonly RegisterLiminality[];
  /**
   * Soft map: surface liminal shape → typical register liminality after bind.
   * Profile-only until a named experiment measures it.
   */
  export const LIMINAL_SHAPE_TO_REGISTER: Record<LiminalShape, RegisterLiminality>;
  export interface LabelPosition {
      site: LabelSite;
      liminal: LiminalShape;
      /** Host paired-boundary kind when the site is Bound-relative. */
      boundary?: BoundaryLadderId;
      /** Nesting depth of host Bound (0 = top-level) */
      depth?: number;
  }
  export interface LabelPositionPattern {
      site?: LabelSite | LabelSite[];
      liminal?: LiminalShape | LiminalShape[];
      boundary?: BoundaryLadderId | BoundaryLadderId[];
  }
  export type RuleStatus = 'implemented' | 'partial' | 'proposed';
  export const FORM_GEOMETRY_PROFILE: {
      readonly id: "Spw.Form.Geometry";
      readonly revision: "0.2";
      readonly status: "interpretive";
      readonly labelGrammar: "identifier";
  };
  export const FORM_MOBILITY_APPLICATION_PROFILE: {
      readonly id: "Spw.Form.Geometry.Application";
      readonly revision: "0.1";
      readonly status: "operational";
      readonly effectGrade: "effect.l1.memory";
      readonly authority: "in-memory source only";
      readonly semanticEquivalence: "not_claimed";
  };
  export interface MobilityApplicationReceipt {
      profile: typeof FORM_MOBILITY_APPLICATION_PROFILE;
      effectGrade: 'effect.l1.memory';
      beforeHash: string;
      afterHash: string;
      beforeHealth: ParseHealth;
      afterHealth: ParseHealth;
      topographyDelta: TopographyDelta;
      /** Mobility changes meaning by design; no semantic equivalence is inferred. */
      semanticEquivalence: 'not_claimed';
      inverse: {
          ruleId?: string;
          comparison: 'trimmed_surface';
          status: 'unavailable' | 'failed' | 'exact' | 'changed';
          restoredSource?: string;
      };
  }
  export type MobilityApplication = {
      ok: true;
      source: string;
      rule: MobilityRule;
      receipt: MobilityApplicationReceipt;
  } | {
      ok: false;
      reason: string;
      rule?: MobilityRule;
  };
  export interface MobilityRule {
      id: string;
      /** Short geometric reading */
      name: string;
      from: LabelPositionPattern;
      to: LabelPositionPattern;
      /**
       * Surface sketch with `$L` as the label placeholder.
       * Computational apply() may implement a subset.
       */
      rewrite: {
          before: string;
          after: string;
      };
      /** Inverse rule id when reversible */
      inverse?: string;
      status: RuleStatus;
      /**
       * Pure source rewrite when implemented.
       * Returns null if preconditions fail (label missing / pattern mismatch).
       */
      apply?: (source: string, label: string) => string | null;
      /** Geometric class of motion */
      motion: 'ingress' | 'egress' | 'orbit' | 'promote' | 'demote' | 'project' | 'fold' | 'unfold' | 'rehost';
      /** Axes this rule serves */
      axes: readonly string[];
  }
  export const MOBILITY_RULES: readonly MobilityRule[];
  export function mobilityRule(id: string): MobilityRule | undefined;
  export function rulesFrom(pos: LabelPosition): MobilityRule[];
  export function rulesTo(pos: LabelPosition): MobilityRule[];
  export function rulesByMotion(motion: MobilityRule['motion']): MobilityRule[];
  export function rulesByStatus(status: RuleStatus): MobilityRule[];
  /**
   * Apply a mobility rule computationally when implemented/partial.
   */
  export function applyMobilityRule(ruleId: string, source: string, label: string): MobilityApplication;
  /** Current mobility labels are identifier surfaces, not arbitrary source. */
  export function isFormLabel(label: string): boolean;
  /**
   * Canonical compositional reference progression:
   * how a name becomes increasingly addressable.
   */
  export interface ReferenceProgression {
      id: string;
      name: string;
      description: string;
      /** Ordered positions (geometric waypoints) */
      waypoints: LabelPosition[];
      /** Rule ids that move between consecutive waypoints when available */
      rulePath: string[];
      status: RuleStatus;
  }
  export const REFERENCE_PROGRESSIONS: readonly ReferenceProgression[];
  /**
   * Walk a reference progression computationally as far as rules allow.
   */
  export function walkReferenceProgression(progressionId: string, label: string, startSource?: string): {
      progression: ReferenceProgression;
      steps: Array<{
          ruleId: string;
          ok: boolean;
          before: string;
          after?: string;
          reason?: string;
          receipt?: MobilityApplicationReceipt;
      }>;
      source: string;
      completed: boolean;
  } | undefined;
  /**
   * A higher-order form is a named composition of mobility rules
   * (and optional boundary ladder ids) describing a reusable geometric program.
   */
  export interface HigherOrderForm {
      id: string;
      name: string;
      description: string;
      /** Ordered rule ids */
      program: string[];
      /** Optional paired-boundary ladder anchors. */
      boundaries?: BoundaryLadderId[];
      /**
       * Algebraic sketch — composition of motions, not executable Spw.
       * Example: ingress ∘ project ∘ promote
       */
      composition: string;
      status: RuleStatus;
      /** What liminal shapes the program traverses */
      liminalPath: LiminalShape[];
  }
  export const HIGHER_ORDER_FORMS: readonly HigherOrderForm[];
  /**
   * Run a higher-order form program on a label/source.
   */
  export function runHigherOrderForm(formId: string, label: string, startSource?: string): {
      form: HigherOrderForm;
      steps: Array<{
          ruleId: string;
          ok: boolean;
          before: string;
          after?: string;
          reason?: string;
          receipt?: MobilityApplicationReceipt;
      }>;
      source: string;
      completed: boolean;
  } | undefined;
  export interface SiteEdge {
      from: LabelSite;
      to: LabelSite;
      ruleIds: string[];
      motions: MobilityRule['motion'][];
  }
  /** Derived directed graph of label sites via mobility rules (coarse). */
  export function labelSiteGraph(): SiteEdge[];
  export function formatSiteGraph(): string;
  export function formatHigherOrderForms(): string;
  export function formatMobilityRules(status?: RuleStatus): string;
  /** List rule ids that are computationally runnable today. */
  export function computationalRuleIds(): string[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-ladders" {
  /**
   * Form enrichment ladders — paired boundaries first, then operators.
   *
   * Two sequence families (both use meta-arrow `=>`, neither is file mutation):
   *
   * 1. **Boundary ladders** — each Bound suggests an operational progression:
   *    empty → inhabited → labeled/selected → path/ref → ground/fold
   *
   * 2. **Operator ladders** — each Act composes with observed Bounds and products
   *    (`#[…]`, `.{…}`, `@(…)`, wrap, annotate) without inventing physical law.
   *
   * Vocabulary is structural: hole `_`, void empty form, selection, path, ref,
   * label, ground, fold. Capacitance / "_cap" is not canonical here.
   *
   * @see docs/theory/spw/form-ladders.spw
   * @see docs/theory/spw/operator-brace-composition.spw
   * @see docs/theory/spw/coupling-constructors.spw
   */
  import type { OperatorKind } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  import type { CouplingKind } from "spw-release:2026.12.27/workbench/spw-seed/src/types/coupling";
  import { type TopographySnapshot } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/topography-probe";
  /**
   * Conceptual operation of a ladder step (not an effect.l* ceiling).
   */
  export type EnrichmentRole = 'empty' | 'inhabit' | 'multi' | 'select' | 'materialize' | 'hold' | 'membrane' | 'channel' | 'range' | 'label' | 'path' | 'ref' | 'ground' | 'fold' | 'seed' | 'wrap' | 'product' | 'annotate' | 'defer' | 'collapse' | 'integrate' | 'couple' | 'open';
  export type LadderArrow = '=>';
  export type LadderKind = 'boundary' | 'operator';
  export type BoundaryLadderId = 'frame' | 'body' | 'scope' | 'capsule' | 'stream' | 'nrange';
  export interface LadderStep {
      id: string;
      surface: string;
      role: EnrichmentRole;
      implies: string;
      parseExpectation: 'structured' | 'conceptual';
  }
  export interface FormLadder {
      id: string;
      kind: LadderKind;
      /** Display name */
      name: string;
      essence: string;
      /**
       * What this ladder is for operationally (selection, path, ground, …).
       * Multiple axes may apply; first is primary.
       */
      axes: readonly FormAxis[];
      arrow: LadderArrow;
      steps: LadderStep[];
      notation: string;
  }
  /** Cross-cutting interpretive axes paired boundaries and Acts may participate in. */
  export type FormAxis = 'selection' | 'reference' | 'path' | 'label' | 'ground' | 'fold' | 'flow' | 'interface' | 'material' | 'potential';
  export interface BoundaryLadder extends FormLadder {
      kind: 'boundary';
      boundary: BoundaryLadderId;
      couplingKind: CouplingKind;
      /** Empty surface glyph */
      emptySurface: string;
      /** Portable structure of an empty boundary; this is not a runtime unit value. */
      emptyState: Readonly<{
          occupancy: 'empty';
          payload: 'void';
      }>;
  }
  /**
   * Evidence posture for this catalog. The axes are hypotheses for probing and
   * teaching; the parser observations in a ladder probe are measured separately.
   * The included set is explicit because local "brace" vocabularies may exclude
   * angle boundaries even though Seed's paired-boundary model includes Capsule.
   */
  export const FORM_LADDER_PROFILE: {
      readonly id: "Spw.Form.Ladders";
      readonly revision: "0.3";
      readonly status: "interpretive";
      readonly includedBoundaryKinds: readonly [
          "frame",
          "body",
          "scope",
          "capsule",
          "stream",
          "nrange"
      ];
  };
  export interface OperatorLadder extends FormLadder {
      kind: 'operator';
      operator: OperatorKind;
      preferredBoundary: BoundaryLadderId | 'void' | 'none';
      preferredProduct?: string;
  }
  export type ResolvedFormLadder = BoundaryLadder | OperatorLadder;
  /**
   * Paired-boundary operational hypotheses.
   *
   * A Bound kind suggests which axes may be worth probing — selection, path,
   * reference, label, ground, fold — without asserting runtime physics.
   */
  export const BOUNDARY_LADDERS: Record<BoundaryLadderId, BoundaryLadder>;
  /**
   * Operator ladders use boundary products and interpretive roles.
   * Terminals prefer ground / fold / ref — not capacitance metaphors.
   */
  export const OPERATOR_LADDERS: Record<OperatorKind, OperatorLadder>;
  export interface BoundaryAxisImplication {
      boundary: BoundaryLadderId;
      axis: FormAxis;
      /** Why this boundary may open this axis under this profile */
      implies: string;
      /** Entry surfaces on that axis */
      surfaces: string[];
  }
  /**
   * Boundary → operational-axis hypothesis table.
   */
  export const BOUNDARY_AXIS_IMPLICATIONS: BoundaryAxisImplication[];
  export function boundaryLadder(id: BoundaryLadderId | string): BoundaryLadder | undefined;
  export function operatorLadder(op: OperatorKind | string): OperatorLadder | undefined;
  export function listBoundaryLadders(): BoundaryLadder[];
  export function listOperatorLadders(): OperatorLadder[];
  export function listFormLadders(): ResolvedFormLadder[];
  export function implicationsForBoundary(boundary: BoundaryLadderId): BoundaryAxisImplication[];
  export function implicationsForAxis(axis: FormAxis): BoundaryAxisImplication[];
  export interface LadderStepProbe {
      step: LadderStep;
      index: number;
      parseSuccess: boolean;
      parseHealth: TopographySnapshot['parseHealth'];
      proseFallback: boolean;
      onf: {
          sigil?: string;
          reg?: string;
          couplingKind?: string;
          occupancy?: string;
          payload?: string;
          arity?: number;
      } | null;
      topography: TopographySnapshot;
      expectationMet: boolean;
  }
  export interface FormLadderProbe {
      ladder: FormLadder;
      steps: LadderStepProbe[];
      structuredHits: number;
      conceptualSlots: number;
      findings: string[];
  }
  /** Probe either discriminated ladder kind without erasing its identity. */
  export function probeFormLadder(ladder: ResolvedFormLadder): FormLadderProbe;
  export function probeBoundaryLadder(id: BoundaryLadderId | string): FormLadderProbe | undefined;
  export function probeOperatorLadder(op: OperatorKind | string): FormLadderProbe | undefined;
  /** Resolve a boundary name, glyph, operator, or catalog selector. */
  export function resolveLadderQuery(query: string): {
      mode: 'all' | 'boundaries' | 'ops' | 'one';
      ladder?: ResolvedFormLadder;
      legacyAlias?: 'brace';
  };
  export function formatBoundaryAxisTable(): string;
  export function formatAllLadderNotations(): string;
  export type OperatorLadderProbe = FormLadderProbe;
  export function operatorLadderTable(): Array<{
      operator: OperatorKind;
      name: string;
      notation: string;
      preferredBoundary: string;
  }>;
  export function boundaryLadderTable(): Array<{
      boundary: BoundaryLadderId;
      name: string;
      notation: string;
      axes: string;
  }>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-sequence" {
  /**
   * Form sequences — wrap / reduce / label / annotate algebra on surfaces.
   *
   * Distinct from mutation automata (file text rewrite under effect grades):
   * these steps are *interpretive form enrichment*, notation:
   *
   *   &  =>  {&}  =>  {&[#label]}  =>  {&<#tag>_label}
   *
   * Masks project which sequence steps or surface regions remain visible
   * (pair with form-contour reduce policies; no claim of semantic identity).
   *
   * @see form-ladders.ts op:& wrap → select → annotate
   * @see prompts/sagas/macros.spw holes: & / {&}
   * @see docs/theory/spw/form-ladders.spw
   */
  import { type EnrichmentRole, type LadderStep } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-ladders";
  export type FormSequenceOp = 'seed' | 'wrap' | 'select' | 'label' | 'annotate' | 'reduce' | 'ground' | 'membrane' | 'fold';
  export interface FormSequenceStep {
      /** Original surface text for this step */
      surface: string;
      op: FormSequenceOp;
      role?: EnrichmentRole;
      /** Extracted label if present (_label, #label, "label") */
      label?: string;
      /** Capsule/tag interior when &<#tag> style */
      tag?: string;
      /** Selection arms when &[a,b] or {&[#…]} */
      selection?: string[];
  }
  export interface FormSequence {
      version: 'spw.form.seq/1';
      arrow: '=>';
      steps: FormSequenceStep[];
      /** Compact notation joined by => */
      notation: string;
      /** Last surface in the chain */
      terminal: string;
  }
  export interface FormMask {
      id: string;
      description: string;
      /** Keep only steps whose op is in this set (empty = all) */
      ops?: FormSequenceOp[];
      /** Drop labels matching these substrings */
      excludeLabels?: string[];
      /** Keep only steps with labels matching (if set) */
      includeLabels?: string[];
      /** Collapse intermediate steps — keep seed + terminal only */
      endpointsOnly?: boolean;
  }
  export interface FormSequenceApplyResult {
      sequence: FormSequence;
      masked?: FormSequence;
      /** Text after applying terminal wrap to seed if seed was bare */
      product: string;
      ops: FormSequenceOp[];
  }
  /** Builtin confluence enrichment chain (machine-backed preferred product). */
  export const CONFLUENCE_WRAP_SEQUENCE = "& => {&} => {&[#label]} => {&<#tag>_label}";
  /** Builtin body inhabit reduce (reverse of wrap — conceptual fold). */
  export const CONFLUENCE_REDUCE_SEQUENCE = "{&<#tag>_label} => {&[#label]} => {&} => &";
  /**
   * Parse a form sequence string into structured steps.
   * Accepts unicode or ascii arrows already normalized to => by caller.
   */
  export function parseFormSequence(notation: string): FormSequence;
  /**
   * Classify a single surface fragment into op + label/tag/selection.
   */
  export function classifySurface(surface: string): FormSequenceStep;
  /** Apply a mask to a sequence (projection; not semantic equivalence). */
  export function applyFormMask(seq: FormSequence, mask: FormMask): FormSequence;
  export const BUILTIN_FORM_MASKS: FormMask[];
  /**
   * Advance one enrichment step from a surface (confluence family default).
   * Deterministic string transforms — does not parse Spw AST.
   */
  export function advanceFormSurface(surface: string, op: FormSequenceOp, opts?: {
      label?: string;
      tag?: string;
      arms?: string[];
  }): string;
  /**
   * Run a full sequence from a seed, producing each intermediate surface.
   * If `notation` provided, parse it; else use confluence wrap catalog.
   */
  export function runFormSequence(notation?: string, opts?: {
      maskId?: string;
      mask?: FormMask;
      seed?: string;
  }): FormSequenceApplyResult;
  /** Catalog steps for op:& ladder from form-ladders (authoritative). */
  export function confluenceLadderCatalog(): LadderStep[];
  /**
   * Label a selection: attach #label or _label to a seed surface under a process.
   * selection labeling process (not file mutation).
   */
  export function labelSelection(seed: string, label: string, style?: 'hash' | 'underscore' | 'membrane'): FormSequence;
  export function formatFormSequence(seq: FormSequence, opts?: {
      numbered?: boolean;
  }): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/format-pulses" {
  /**
   * Format pulses — a formatting profile read as a diffable transformation
   * sequence rather than one opaque rewrite.
   *
   * `canonicalize` applies its capabilities in a fixed order, each gated by a
   * boolean. A pulse re-runs the real formatter with a growing prefix of that
   * order, so step *n* is exactly what the formatter produces with the first *n*
   * capabilities enabled, and the last step is exactly a full format. Nothing is
   * reimplemented here, so the sequence cannot drift from the formatter it
   * describes.
   *
   * @see canonicalize.ts for the capability order this mirrors
   */
  import { type CanonicalOptions, type FormatProfileId } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/canonicalize";
  /** Capabilities that rewrite text, in the order `canonicalize` applies them. */
  export const FORMAT_CAPABILITIES: readonly [
      "normalizeNewlines",
      "trimTrailingWhitespace",
      "migrateSlashComments",
      "reflowProse",
      "indentBraces",
      "alignComments",
      "blankLineBetweenFrames",
      "collapseBlankLines",
      "ensureFinalNewline"
  ];
  export type FormatCapability = (typeof FORMAT_CAPABILITIES)[number];
  export interface FormatPulse {
      capability: FormatCapability;
      label: string;
      /** Text entering this step (the previous step's output). */
      before: string;
      /** Text leaving this step. */
      after: string;
      changed: boolean;
      /** Lines that differ between before and after. */
      linesChanged: number;
  }
  export interface FormatPulseSequence {
      version: 'spw.format.pulse/1';
      profile: string;
      options: CanonicalOptions;
      /** Only the capabilities this profile enables, in application order. */
      pulses: FormatPulse[];
      original: string;
      formatted: string;
      /** Pulses that actually rewrote something. */
      changedCount: number;
  }
  /**
   * Run a profile as a sequence of pulses over `input`.
   *
   * Capabilities the profile leaves off are skipped rather than reported as
   * no-ops — the sequence describes what this profile does, not what it declines.
   */
  export function formatPulses(input: string, profile?: FormatProfileId | string, overrides?: Partial<CanonicalOptions>): FormatPulseSequence;
  export interface DiffLine {
      kind: 'context' | 'add' | 'remove';
      text: string;
      /** 1-indexed line in the side this line belongs to. */
      line: number;
  }
  /**
   * Line diff with `context` lines of surrounding text.
   *
   * A common-prefix/suffix trim, not a minimal edit script: formatting changes
   * are overwhelmingly line-local, and this keeps the output readable without
   * pulling in a diff algorithm the parser package does not otherwise need.
   */
  export function diffLines(before: string, after: string, context?: number): DiffLine[];
  export interface ProfileComparison {
      profile: string;
      formatted: string;
      changed: boolean;
      linesChanged: number;
      /** Capabilities this profile enables, in application order. */
      capabilities: FormatCapability[];
  }
  /**
   * Read one surface under several rule sets at once.
   *
   * Each entry is measured against the *original*, not against the previous
   * profile, so the numbers compare rule sets rather than compose them.
   */
  export function compareFormatProfiles(input: string, profiles: (FormatProfileId | string)[], overrides?: Partial<CanonicalOptions>): ProfileComparison[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometric-resonance" {
  /**
   * Geometric resonance — coupling inferred from form geometry and adjacency,
   * not only substrate event logs.
   *
   * Complements packages/spw-runtime detectResonances (event-log).
   *
   * ## Layers (portable, pure)
   *
   * 1. **GeometryBytecode** — content-hash keyed intermediate: dense counts
   *    suitable for cache keys, later VM/bytecode opts, and multi-file merge.
   * 2. **ResonanceDetector** — pure feature extractors over a shared context.
   * 3. **WeightScheme** — named multipliers so agent/corpus tuning is explicit
   *    (no scattered magic floors).
   * 4. **GeometryField** — workspace / thematic aggregation of surface cards.
   *
   * Agent corpus loop: bytecode → resonances (scheme) → field strands →
   * inspectable sense cycle / measure — never host write from this module.
   *
   * @see docs/theory/spw/flow-protocol-sigils.spw
   * @see packages/spw-seed/src/ir/slices.ts FormIR / ResonanceIR
   */
  import { type GeometryReport } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometry-inspect";
  import { type FlowProtocolModule, type FlowUnit } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/flow-protocol";
  export type GeometricResonanceType = 'op-cooccur' | 'phrase-adjacent' | 'depth-band' | 'schedule-slot' | 'bias-pole' | 'probe-measure';
  export interface GeometricResonance {
      type: GeometricResonanceType;
      /** Endpoint labels (sigils, phrase ids, axes). */
      ends: [
          string,
          string
      ];
      /** Final weight after scheme (0..ceiling). */
      strength: number;
      evidence: string;
      line?: number;
      /**
       * Named raw features before scheme multiply — agents/opt passes can reweight
       * without re-scanning source.
       */
      features?: Record<string, number>;
      /** Uri when produced under a multi-surface field. */
      uri?: string;
  }
  export interface GeometricResonanceReport {
      version: 'spw.geometry.resonance/1';
      geometry: Pick<GeometryReport, 'version' | 'lessons'> & {
          braceKinds: string[];
          topOps: Array<{
              op: string;
              count: number;
          }>;
          maxDepth: number;
      };
      flow: FlowProtocolModule;
      bytecode: GeometryBytecode;
      scheme: string;
      resonances: GeometricResonance[];
  }
  /**
   * Compact intermediate geometry — not full AST.
   * Designed so later optimizers can:
   * - cache by contentHash across HotSession / agent turns
   * - merge histograms across a workspace without re-tokenizing
   * - treat op/brace/role vectors as “form bytecode” for similarity
   */
  export interface GeometryBytecode {
      version: 'spw.geometry.bc/1';
      contentHash: string;
      /** Dense operator counts keyed by sigil (only non-zero). */
      opCounts: Record<string, number>;
      /** Ordered vector over SIGIL_CHARS for cosine-style compares. */
      opVector: number[];
      braceKinds: Record<string, number>;
      maxDepth: number;
      deepLines: number;
      flowRoles: Record<string, number>;
      unitCount: number;
      scheduleCount: number;
      biasAxisCount: number;
      /** Optional surface uri when known. */
      uri?: string;
  }
  export interface ResonanceFeatureGains {
      /** Co-occurrence frequency contribution. */
      frequency: number;
      /** Inverse gap / proximity for adjacent units. */
      proximity: number;
      /** Same schedule membership. */
      schedule: number;
      /** Nesting depth band. */
      depth: number;
      /** Probe↔measure coupling. */
      probeMeasure: number;
      /** Bias pole default. */
      bias: number;
  }
  export interface ResonanceWeightScheme {
      id: string;
      description: string;
      /** Per-type multipliers after feature fold. */
      typeWeights: Partial<Record<GeometricResonanceType, number>>;
      features: ResonanceFeatureGains;
      /** Drop edges below this post-scheme strength. */
      floor: number;
      /** Clamp post-scheme strength. */
      ceiling: number;
      /** Max edges retained after dedup/sort. */
      limit: number;
  }
  /** Balanced defaults for general corpus read. */
  export const WEIGHT_SCHEME_DEFAULT: ResonanceWeightScheme;
  /**
   * Agent-oriented: amplify probe↔measure and schedule (hypothesis loops),
   * soft-pedal pure op co-occurrence noise in large surfaces.
   */
  export const WEIGHT_SCHEME_AGENT: ResonanceWeightScheme;
  /**
   * Thrift / measure-kernel: emphasize measure adjacency and depth cost.
   */
  export const WEIGHT_SCHEME_THRIFT: ResonanceWeightScheme;
  export const WEIGHT_SCHEMES: Record<string, ResonanceWeightScheme>;
  export function resolveWeightScheme(id?: string | ResonanceWeightScheme): ResonanceWeightScheme;
  export interface ResonanceDetectionContext {
      source: string;
      uri?: string;
      geometry: GeometryReport;
      flow: FlowProtocolModule;
      bytecode: GeometryBytecode;
      tops: Array<{
          op: string;
          count: number;
      }>;
      units: FlowUnit[];
      scheme: ResonanceWeightScheme;
  }
  /** A single resonance detector — pure function over context (pre-scheme fold). */
  export type ResonanceDetector = (ctx: ResonanceDetectionContext) => GeometricResonance[];
  /**
   * Compile surface text (+ optional precomputed geometry/flow) into intermediate bytecode.
   */
  export function compileGeometryBytecode(source: string, options?: {
      uri?: string;
      geometry?: GeometryReport;
      flow?: FlowProtocolModule;
  }): GeometryBytecode;
  /** Cosine similarity on op vectors (0..1); cheap thematic proximity. */
  export function bytecodeOpSimilarity(a: GeometryBytecode, b: GeometryBytecode): number;
  /** Operators that frequently co-occur in the same nesting neighborhood. */
  export function detectOpCooccur(ctx: ResonanceDetectionContext): GeometricResonance[];
  /** Flow units that appear within 80 characters of each other. */
  export function detectPhraseAdjacent(ctx: ResonanceDetectionContext): GeometricResonance[];
  /** Units that share a `<<>>` schedule slot. */
  export function detectScheduleSlot(ctx: ResonanceDetectionContext): GeometricResonance[];
  /** A probe unit appearing near a measure unit (gap < 120 chars). */
  export function detectProbeMeasure(ctx: ResonanceDetectionContext): GeometricResonance[];
  /** Each bias axis contributes a pole coupling. */
  export function detectBiasPole(ctx: ResonanceDetectionContext): GeometricResonance[];
  /** High brace nesting depth registers as a soft depth-band resonance. */
  export function detectDepthBand(ctx: ResonanceDetectionContext): GeometricResonance[];
  /** Default full registry — all built-in detectors in application order. */
  export const DEFAULT_RESONANCE_DETECTORS: ResonanceDetector[];
  /**
   * Build a detection context from raw source text.
   * Call once, then pass to `runResonanceDetectors` with any detector set / scheme.
   */
  export function buildResonanceContext(source: string, options?: {
      uri?: string;
      scheme?: string | ResonanceWeightScheme;
      geometry?: GeometryReport;
      flow?: FlowProtocolModule;
  }): ResonanceDetectionContext;
  /**
   * Run detectors, apply weight scheme, dedup, limit.
   */
  export function runResonanceDetectors(ctx: ResonanceDetectionContext, detectors?: ResonanceDetector[], scheme?: ResonanceWeightScheme): GeometricResonance[];
  /**
   * Detect geometric resonances from source text using the default detector registry.
   */
  export function detectGeometricResonances(source: string, options?: {
      uri?: string;
      scheme?: string | ResonanceWeightScheme;
  }): GeometricResonanceReport;
  export interface GeometrySurfaceCard {
      uri: string;
      contentHash: string;
      bytecode: GeometryBytecode;
      topOps: Array<{
          op: string;
          count: number;
      }>;
      maxDepth: number;
      resonanceCount: number;
      /** Dominant flow roles (count > 0). */
      roles: Record<string, number>;
  }
  export interface GeometryStrand {
      type: GeometricResonanceType | 'op-similarity';
      ends: [
          string,
          string
      ];
      /** Aggregated weight across contributing surfaces. */
      weight: number;
      surfaces: string[];
      evidence: string;
  }
  export interface GeometryField {
      version: 'spw.geometry.field/1';
      scheme: string;
      surfaces: GeometrySurfaceCard[];
      strands: GeometryStrand[];
      /** Global op histogram merge. */
      fieldOps: Array<{
          op: string;
          count: number;
      }>;
      /** Optional thematic filter that produced this field. */
      theme?: string;
  }
  export interface BuildGeometryFieldOptions {
      scheme?: string | ResonanceWeightScheme;
      /** Include per-surface resonances into strands. */
      resonance?: boolean;
      /** Drop strands below this weight. */
      floor?: number;
      /** Max strands. */
      limit?: number;
      /**
       * Thematic sense filter: keep surfaces whose flow role or resonance type
       * matches (e.g. "probe", "measure", "schedule-slot").
       */
      theme?: string;
      /** Pairwise op-vector similarity threshold for cross-surface strands. */
      similarityFloor?: number;
  }
  /**
   * Aggregate many surfaces into a geometry field — the multi-file “semantic space”
   * sketch for agents navigating a .spw corpus.
   */
  export function buildGeometryField(surfaces: Array<{
      uri: string;
      text: string;
  }>, options?: BuildGeometryFieldOptions): GeometryField;
  export function formatResonanceSummary(report: GeometricResonanceReport): string;
  export function formatGeometryFieldSummary(field: GeometryField): string;
  /**
   * Spw-native resonance card — dual-read for agents/humans.
   * Prefer this over host JSON envelopes when the consumer already speaks Spw.
   */
  export function formatResonanceAsSpw(report: GeometricResonanceReport, uri?: string): string;
  /**
   * Spw-native geometry field — workspace strands as dual-read surfaces.
   */
  export function formatGeometryFieldAsSpw(field: GeometryField): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometry-inspect-position" {
  /**
   * Geometry position utilities — map offsets to structural nodes.
   */
  import type { ASTNode, Position } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Find the path to the most specific (deepest) node containing the given offset.
   * Returns [root, ..., leaf].
   */
  export function findNodePathAtOffset(node: ASTNode, offset: number): ASTNode[];
  /**
   * Find the most specific (deepest) node containing the given offset.
   */
  export function findNodeAtOffset(node: ASTNode, offset: number): ASTNode | null;
  /**
   * Convert 0-based line/character (LSP-style) to a source offset.
   */
  export function positionToOffset(source: string, pos: {
      line: number;
      character: number;
  }): number;
  /**
   * Convert a source offset to 0-based line/character (LSP-style).
   */
  export function offsetToPosition(source: string, offset: number): {
      line: number;
      character: number;
  };
  export type { Position };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometry-inspect" {
  /**
   * Geometry inspect — learn brace + operator geometry from a surface.
   *
   * Combines brace projection (paired bounds) with a cheap sigil census and
   * simple nesting depth so humans/agents can *see* form without full analysis.
   *
   * @see brace-projection.ts
   * @see form-ladders.ts
   */
  import { type BraceProjection } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/brace-projection";
  export interface OperatorGeometryEntry {
      sigil: string;
      count: number;
      percent: number;
      role: string;
  }
  export interface BraceNestingStats {
      maxDepth: number;
      openBalance: number;
      /** heuristic: lines with depth ≥ 2 */
      deepLines: number;
  }
  /**
   * A place where structured parsing gave up and the surface degraded to prose.
   *
   * The fallback is intended — a documentation language must not hard-fail — but
   * it must not be silent either. Reporting the stall point turns "my expression
   * did nothing" into a line number and a token.
   */
  export interface ProseDegradation {
      line: number;
      column: number;
      /** Token type parsing stopped on, e.g. `ARROW`, `CAPSULE_CLOSE`. */
      found?: string;
      message: string;
  }
  export interface GeometryReport {
      version: 'spw.geometry/1';
      braces: BraceProjection;
      operators: OperatorGeometryEntry[];
      nesting: BraceNestingStats;
      /** Surfaces that fell back to prose, with the token that stopped the parse. */
      degradations: ProseDegradation[];
      /** short teaching lines */
      lessons: string[];
  }
  /**
   * Inspect brace kinds + operator rhythm + nesting depth of source text.
   */
  export function inspectGeometry(source: string): GeometryReport;
  export function formatGeometryReport(r: GeometryReport): string;
  /**
   * Spw-native form-geometry card obeying the Card Law (parses back with 0 errors).
   */
  export function formatGeometrySpw(r: GeometryReport, uri?: string): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometry-resolver" {
  /**
   * Geometry resolver — map AST paths to structural label sites and surfaces.
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LabelPosition, LabelSite, LiminalShape } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-geometry";
  import type { BoundaryLadderId } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-ladders";
  export interface LabelSurfaceSpan {
      start: number;
      end: number;
  }
  export interface ResolvedLabelContext {
      label: string | null;
      position: LabelPosition;
      /** Inclusive-exclusive source span of the mobility surface for this label site. */
      surface: LabelSurfaceSpan | null;
      /** Deepest structural node used for the resolution. */
      node: ASTNode | null;
      path: ASTNode[];
  }
  /**
   * Resolve the structural position of an AST node given its parent chain.
   * Parents are ordered root → immediate parent (excludes `node` itself).
   */
  export function resolveLabelPosition(node: ASTNode, parents: ASTNode[]): LabelPosition;
  /**
   * Resolve label site, surface span, and name at a node path.
   */
  export function resolveLabelContext(path: ASTNode[], source: string): ResolvedLabelContext;
  /**
   * Convenience: resolve label position only (legacy signature).
   */
  export type { LabelSite, LiminalShape, BoundaryLadderId };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/index-config" {
  /**
   * Indexing configuration handles — acknowledge performance ↔ completeness tradeoffs.
   *
   * Not a full search engine: knobs for LSP/ServerIndex and CLI corpus scans so
   * agents and hosts can dial geometry/annotation/ref indexing without code edits.
   *
   * Dimensional handles (labels, bias axes, dialect column, bytecode hash) let
   * familiarity grow: experts query by axis; learners start with pathRefs only.
   */
  export type IndexDepth = 'minimal' | 'standard' | 'full';
  export interface IndexConfig {
      version: 'spw.index/1';
      depth: IndexDepth;
      /** Index path refs (~"…" / @root) — needed for navigation; cheap */
      pathRefs: boolean;
      /** Index # annotations — concepts tree; medium cost */
      annotations: boolean;
      /** Index brace geometry signatures per file — expensive on huge trees */
      braceGeometry: boolean;
      /** Index operator histograms — cheap text scan */
      operatorCensus: boolean;
      /** Index form-ladder product regs (set/facet/select) from ONF — needs parse */
      onfProducts: boolean;
      /** Index stream sinks + foldReady — needs parse */
      streamMeta: boolean;
      /**
       * Record dialect + dialectSource on each row — primary subject for
       * dialect-partitioned walks and cache keys.
       */
      dialectColumn: boolean;
      /** Geometry bytecode contentHash when available — dimensional form handle. */
      bytecodeHash: boolean;
      /** Pipe/frame label anchors — label_opt expertise surface. */
      labels: boolean;
      /** =bias axes — bias_rank opt handle. */
      biasAxes: boolean;
      /** Skip derived `*.expanded.spw` and `.spw/gen/**` (always recommended). */
      skipDerivedAndGen: boolean;
      /** Max files for full-depth scans (0 = unlimited) */
      maxFiles: number;
      /** Concurrent parse workers for corpus (1 = sequential) */
      concurrency: number;
      /** Skip paths matching these substrings */
      excludeSubstrings: string[];
  }
  export const INDEX_PRESETS: Record<IndexDepth, IndexConfig>;
  /** Design notes for hosts choosing a preset. */
  export const INDEX_TRADEOFFS: {
      readonly minimal: "Navigation-only: pathRefs + dialect column. Misses concepts, labels, geometry.";
      readonly standard: "Default: path refs, annotations, op census, bytecode hash, labels, bias axes. No full ONF.";
      readonly full: "Parse-heavy: brace signatures, ONF products, stream meta. Audits / offline invent.";
  };
  export function resolveIndexConfig(depthOrPartial?: IndexDepth | Partial<IndexConfig>): IndexConfig;
  /**
   * Merge dialect runtime bias into an index config (host may call after
   * resolving SurfaceProfileStack.dialect).
   */
  export function applyDialectIndexBias(config: IndexConfig, bias: IndexDepth | undefined): IndexConfig;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/index" {
  /**
   * Canonicalization, source differentials, and mutation automata.
   *
   * @see docs/theory/spw/operational-topography.spw
   * @see docs/theory/spw/mutation-automata.spw
   */
  export { canonicalize, hashString, reflowProseBlocks, wrapWords, isProseCommentLine, isSlashLineComment, migrateSlashCommentsToHash, resolveFormatProfile, FORMAT_PROFILES, type CanonicalOptions, type CanonicalResult, type FormatProfileId, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/canonicalize";
  export { readAuthorityDeclarations, reconcileAuthority, AUTHORITY_FACETS, type AuthorityKind, type AuthorityClaim, type AuthorityDeclaration, type ObservedAuthority, type AuthorityVerdict, type AuthorityFinding, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/authority";
  export { readMassDeclarations, measureMass, reconcileMass, applyMassCorrections, MEASURABLE_KEYS, type MassDeclaration, type MeasuredMass, type MassReconciliation, type MassVerdict, type MeasurableKey, type DeclaredMeasure, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/self-mass";
  export { CORE_SNIPPETS, SPW_SNIPPET_VERSION, getSnippet, listSnippets, snippetSource, hydrateSnippet, toVscodeSnippets, formatVscodeSnippetsJson, parseBindings, type SpwSnippet, type SnippetFamily, type SnippetBindings, type HydrateResult, type VscodeSnippetMap, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/snippet";
  export { bootstrapMeasureRegistry, loadMeasureContextFromSpw, resolveFamily, reconcileMetric, reconcileFamily, contextForFamily, MASS_FAMILY, THRIFT_FILE_ALGORITHM, BUILTIN_FAMILIES, BUILTIN_ALGORITHMS, defaultScheme, type EvalSchemeId, type EvalScheme, type MeasureVerdict, type AttentionalScopeKind, type AttentionalScope, type PerceptivePlane, type RepresentationalForm, type MeasureFamilyDef, type MeasureAlgorithmDef, type DeclaredMetric, type MeasureDeclaration, type ObservedMetric, type MeasureReconciliation, type MeasureContextRegistry, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/measure-protocol";
  export { formatPulses, compareFormatProfiles, diffLines, FORMAT_CAPABILITIES, type FormatCapability, type FormatPulse, type FormatPulseSequence, type ProfileComparison, type DiffLine, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/format-pulses";
  export { applyEdits, differentialFromSources, effectGradeAtMost, mergeVectors, zeroVector, EVIDENCE_BASES, EVIDENCE_DOMAINS, EVIDENCE_ROLES, EFFECT_GRADE_ORDER, type DerivedEvidenceContribution, type DerivedEvidenceProvenance, type DifferentialStratum, type EvidenceArtifactRef, type EvidenceBasis, type EvidenceContribution, type EvidenceDomain, type EvidenceMethod, type EvidenceProducer, type EvidenceReporter, type EvidenceRole, type EvidenceUncertainty, type EffectGrade, type MutationVector, type ObservedEvidenceContribution, type ObservedEvidenceProvenance, type ReportedEvidenceContribution, type ReportedEvidenceProvenance, type SourceDifferential, type SourceEdit, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  export { BUILTIN_MUTATION_RULES, MUTATION_PROFILES, applyEquivScriptTransforms, collectPlannedEdits, planMutation, planMutationPass, planRuleDifferential, resolveMutationRules, runMutationAutomata, type MutationAutomataConfig, type MutationContext, type MutationProfileId, type MutationRule, type MutationRunResult, type MutationStep, type MutationStopReason, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/mutation-automata";
  export { probeMutationTopography, snapshotTopography, topographyDelta, type PairedContainerCounts, type ParseHealth, type TopographyDelta, type TopographyMutationProbe, type TopographySnapshot, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/topography-probe";
  export { extractBraceProjection, braceProjectionDelta, classifyMutationUsefulness, type BraceKind, type BraceKindCounts, type BracePlacement, type BraceProjection, type BraceProjectionDelta, type BraceDeltaSeverity, type MutationUseClass, type MutationUsefulness, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/brace-projection";
  /** Unit-cell apposition lattice — parse-free readings for granules / pattern ecology. */
  export { APPOSITION_SCAN_VERSION, scanAppositions, appositionSpectrum, appositionMasksEqual, diffAppositionLattices, type AppositionSpan, type AppositionCell, type AppositionForm, type AppositionLattice, type AppositionSpectrum, type AppositionLatticeDelta, type ScanAppositionsOptions, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/apposition-scan";
  export { FINGERPRINT_VERSION, fingerprintSource, formatFingerprintSignature, type FormFingerprint, type FingerprintSourceOptions, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/fingerprint";
  export { CITATION_RESOLVE_VERSION, classifyCitation, sourceDeclaresAnchor, type CitationKind, type ClassifiedCitation, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/resolve-citation";
  export { ANNOTATION_LINT_VERSION, scanMalformedAxes, type MalformedAxisFinding, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/annotation-lint";
  /** Dual-read Spw card helpers — nested-frame disclosure. */
  export { formatSpwCard, formatSpwCards, facet, type SpwFacet, type SpwGroup, type SpwCardPart, type SpwFacetValue, type FormatSpwCardOptions, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/spw-card";
  /** Lex + brace ChangeReport — two-revision narrative (path-match v1). */
  export { CHANGE_REPORT_VERSION, compareLex, compareAst, buildChangeReport, formatChangeReportSpw, type LexOpKind, type LexTokenKey, type LexOp, type LexChangeReport, type AstChangeReport, type ChangeReport, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/change-report";
  /** Nest-path form clusters — alphabet <>(){}[]; labels for delta. */
  export { NEST_PATH_VERSION, NEST_PATH_ALPHABET, scanNestPaths, nestPathDelta, nestPathSpectrum, formatNestPathSpw, type NestPathKind, type NestPathGlyph, type NestPathNode, type NestPathLattice, type NestPathDelta, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/nest-path";
  /** Stencil — replan transfer program + form mask (cutout for mutate --from). */
  export { STENCIL_VERSION, STENCIL_SCHEMA, buildStencilMask, cutStencil, gateStencilMask, stencilToAutomataConfig, applyStencil, formatStencilSpw, type StencilMask, type Stencil, type StencilMaskMode, type StencilMaskGate, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/stencil";
  /** Geometric composition forms (conceptual probe, act→consequence). */
  export { COMPOSITION_FORM_VERSION, recognizeCompositionSequence, recognizeCompositionSource, compositionToProduct, formatCompositionSpw, hostLabel, actBodySketch, type CompositionKind, type ConceptualProbeForm, type ActConsequenceForm, type CompositionForm, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/composition-forms";
  /** Corpus / population / topography dual-read (formatSpwCard). */
  export { formatPopulationSpw, formatTopographySpw, formatCorpusProductSpw, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/corpus-disclosure";
  /** Patch — selection → differential → store → apply (file|files|nodes). */
  export { PATCH_VERSION, PATCH_SCHEMA, PATCH_PRODUCER, selectionFromSource, buildPatch, buildPatchFromEdits, filterEditsForSelection, applyPatch, applyPatchToFiles, PatchMemoryBank, formatPatchSpw, type PatchStore, type ApplyTargetKind, type AstSelection, type PatchNarrative, type Patch, type BuildPatchOptions, type ApplyPatchResult, type FilePatchTarget, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/patch";
  export { inspectGeometry, formatGeometryReport, formatGeometrySpw, type GeometryReport, type OperatorGeometryEntry, type BraceNestingStats, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometry-inspect";
  export { scanFlowProtocol, formatFlowProtocolSummary, type FlowRole, type FlowFixity, type FlowUnit, type FlowProtocolModule, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/flow-protocol";
  export { detectGeometricResonances, buildResonanceContext, runResonanceDetectors, compileGeometryBytecode, bytecodeOpSimilarity, buildGeometryField, resolveWeightScheme, formatResonanceSummary, formatGeometryFieldSummary, formatResonanceAsSpw, formatGeometryFieldAsSpw, DEFAULT_RESONANCE_DETECTORS, WEIGHT_SCHEME_DEFAULT, WEIGHT_SCHEME_AGENT, WEIGHT_SCHEME_THRIFT, WEIGHT_SCHEMES, detectOpCooccur, detectPhraseAdjacent, detectScheduleSlot, detectProbeMeasure, detectBiasPole, detectDepthBand, type GeometricResonanceType, type GeometricResonance, type GeometricResonanceReport, type GeometryBytecode, type ResonanceDetectionContext, type ResonanceDetector, type ResonanceWeightScheme, type ResonanceFeatureGains, type GeometrySurfaceCard, type GeometryStrand, type GeometryField, type BuildGeometryFieldOptions, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometric-resonance";
  export { findNodeAtOffset, findNodePathAtOffset, positionToOffset, offsetToPosition, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometry-inspect-position";
  export { resolveLabelPosition, resolveLabelContext, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometry-resolver";
  export type { ResolvedLabelContext, LabelSurfaceSpan } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometry-resolver";
  export { transformEdit, transformEditList, foldEdits, foldTransforms, composeEditLists, composeSequence, editLengthDelta, vectorToArray, vectorFromArray, scaleVector, dotVectors, vectorMagnitude, matrixFromVectors, matrixByStratum, matrixAdd, matrixVectorMul, matrixTranspose, formatMatrix, runOperationalSequence, sequenceContextFromMap, emptySequenceContext, OPERATIONAL_SEQUENCES, MUTATION_VECTOR_AXES, STRATUM_ORDER, type TransformResult, type TransformConflict, type MutationMatrix, type LabeledMatrix, type TransposedMutationMatrix, type MutationVectorAxis, type SequenceStep, type SequenceStepKind, type OperationalSequence, type SequenceRunResult, type ResolveStepContext, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/operational-transform";
  export { mutationRulesAsSequenceContext } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/mutation-automata";
  export { BOUNDARY_LADDERS, OPERATOR_LADDERS, BOUNDARY_AXIS_IMPLICATIONS, FORM_LADDER_PROFILE, boundaryLadder, operatorLadder, listBoundaryLadders, listOperatorLadders, listFormLadders, implicationsForBoundary, implicationsForAxis, probeBoundaryLadder, probeFormLadder, probeOperatorLadder, resolveLadderQuery, formatBoundaryAxisTable, formatAllLadderNotations, operatorLadderTable, boundaryLadderTable, type EnrichmentRole, type LadderStep, type FormLadder, type BoundaryLadder, type OperatorLadder, type ResolvedFormLadder, type FormAxis, type BoundaryLadderId, type FormLadderProbe, type OperatorLadderProbe, type LadderStepProbe, type BoundaryAxisImplication, type LadderArrow, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-ladders";
  export { MOBILITY_RULES, REFERENCE_PROGRESSIONS, HIGHER_ORDER_FORMS, REGISTER_LIMINALITY_ORDER, LIMINAL_SHAPE_TO_REGISTER, FORM_GEOMETRY_PROFILE, FORM_MOBILITY_APPLICATION_PROFILE, mobilityRule, rulesFrom, rulesTo, rulesByMotion, rulesByStatus, applyMobilityRule, isFormLabel, walkReferenceProgression, runHigherOrderForm, labelSiteGraph, formatSiteGraph, formatHigherOrderForms, formatMobilityRules, computationalRuleIds, type LabelSite, type LiminalShape, type RegisterLiminality, type LabelPosition, type LabelPositionPattern, type MobilityRule, type MobilityApplication, type MobilityApplicationReceipt, type RuleStatus, type ReferenceProgression, type HigherOrderForm, type SiteEdge, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-geometry";
  export { contourFormLadder, reduceFormContour, expandFormContour, restoreFormContour, formatFormContour, type FormContourView, type FormContourEvidence, type FormContourPoint, type FormContourDimensions, type FormContour, type FormReductionPolicy, type FormContourReduction, type FormContourExpansion, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-contours";
  export { CONFLUENCE_WRAP_SEQUENCE, CONFLUENCE_REDUCE_SEQUENCE, BUILTIN_FORM_MASKS, parseFormSequence, classifySurface, applyFormMask, advanceFormSurface, runFormSequence, confluenceLadderCatalog, labelSelection, formatFormSequence, type FormSequenceOp, type FormSequenceStep, type FormSequence, type FormMask, type FormSequenceApplyResult, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/form-sequence";
  export { contentHash, parseRangeFragment, splitPathFragment, spanToOffsets, resolveRange, planSpanTransform, applyRangePlan, formatRangePlan, type RangeEncoding, type SourcePosition, type SourceSpan, type ResolvedRange, type SpanTransformId, type SpanTransformOptions, type RangePlan, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/range-transform";
  export { INDEX_PRESETS, INDEX_TRADEOFFS, resolveIndexConfig, applyDialectIndexBias, type IndexDepth, type IndexConfig, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/index-config";
  export { DREAM_SCHEDULE_SOFT, DREAM_SCHEDULE_PLAY, DREAM_SCHEDULE_DEEP, DREAM_SCHEDULES, createDreamRunner, dreamTick, dreamPeek, listDreamSchedules, type DreamPhaseId, type DreamPhaseEffect, type DreamPhase, type DreamSchedule, type DreamTick, type DreamRunnerState, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/dream-schedule";
  export { readBias, type BiasEdge, type BiasTarget, type BiasSign, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/read-bias";
  export { particleBindings, deixisTable, particleMix, particleMixTotal, type ParticleBinding, type ParticleMix, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particles";
  export { resolveFragment, type ResolvedFragment, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/resolve-fragment";
  export { planSemanticEdits, applySemanticPlan, renameMark, renameParticle, type SemanticRule, type SemanticRewrite, type SemanticEdit, type SemanticConflict, type SemanticPlan, type SemanticPlanOptions, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/semantic-edit";
  export { renamePaths, rewriteCitationForMoves, mayCitePathMoves, mapThroughMoves, type PathMove, type PathRenameContext, type CitationForm, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/path-rename";
  export { deriveMark, countOps, latestTimestamp, type MarkDeriver, type DeriveContext, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/derived-marks";
  export { MEDIAL_CAPSULE_CHANNELS, VALENCE_PARTICLES, TEMPLATE_SLOTS, SIGIL_SNIPPET_CATALOG, type MedialChannelDef, type ValenceParticleDef, type TemplateSlotDef, type SigilSnippetDef, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/catalog";
  export { SCENE_KINEMATICS_SCHEMA, measureSceneKinematics, formatSceneKinematicsSpw, auditXPostReadiness, type KinematicRegime, type SceneBeatMetrics, type XPostChannelReadiness, type MidjourneyChannelReadiness, type ModelBriefReadiness, type SceneChannelReadiness, type SceneKinematicsReport, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/scene-kinematics";
  export { PARTICLE_AIM_NAMES, type ParticleAimGlyph, type ParticleAimName, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particles";
  export { ancestryAtOffset, collectContainers, containerTokens, indexTokenBrackets, readActChain, type ASTAncestry, type ActChainStep, type ActChainView, type BracketSide, type ContainerTokenEdges, type IndexedContainer, type SelectionStep, type TokenBracketIndex, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/ast-affordances";
  export { CONTAINER_BOUNDARIES, asUniformContainer, fillTypedHole, invertPermutation, isContainerNode, permuteShells, readPairedShells, readShellStack, reverseShells, type ContainerBoundaryDescriptor, type ContainerCloseDelimiter, type ContainerJoinSpan, type ContainerNode, type ContainerOpenDelimiter, type ExplicitSpanTarget, type PairedShellsView, type ShellStack, type ShellTextEdit, type ShellTransformResult, type UniformContainer, type UniformContainerKind, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/uniform-container";
  export { PARTICLE_FIELD_SCHEMA, PARTICLE_ECOLOGY_SCHEMA, analyzeParticleField, analyzeCorpusParticles, formatParticleFieldSpw, formatParticleEcologySpw, type ParticleSlot, type ParticleStance, type StanceMark, type ParticleCouplet, type ParticleRun, type ParticleHazardKind, type ParticleHazard, type ParticleFieldReport, type LensValueMetrics, type ParticleLiftEdge, type EmergentSignatureCluster, type CorpusParticleEcology, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particle-theory";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/measure-protocol" {
  /**
   * Generalized measure protocol — %mass is one thrift family, not the kernel.
   *
   * A surface declares measurements under a **family** (mass, authority density,
   * form density, …) with an optional **scheme** (exact, band, tol, …).
   * What “file-level syntactic context” means is defined in Spw registries
   * (operator + identifier + subject binding), not hard-coded forever as
   * @self + lines/bytes.
   *
   * Host extractors (fs, graph, form scan) stay at the edge. Seed stays portable:
   * read declarations, apply schemes, disclose unmeasurable keys.
   *
   * @see .spw/registries/measure-context.spw
   * @see docs/theory/spw/measure-context-kernel.spw
   * @see packages/spw-seed/src/canonical/self-mass.ts  (thrift specialization)
   */
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export type EvalSchemeId = 'exact' | 'band' | 'tol' | 'ratio' | 'profile' | 'prior' | string;
  export interface EvalScheme {
      id: EvalSchemeId;
      /** Absolute tolerance (tol scheme). */
      abs?: number;
      /** Relative tolerance 0–1 (tol scheme). */
      rel?: number;
      lo?: number;
      hi?: number;
      profile?: string;
      prior?: string;
  }
  export type MeasureVerdict = 'match' | 'drift' | 'band_ok' | 'soft_miss' | 'undeclared' | 'unmeasurable' | 'scheme_mismatch';
  /**
   * What slice of the world a measure algorithm attends to.
   * Selected before observation — the “where” of measurement.
   */
  export type AttentionalScopeKind = 'subject_file' | 'surface' | 'selection' | 'ego' | 'window' | 'corpus' | 'register' | string;
  export interface AttentionalScope {
      kind: AttentionalScopeKind;
      /** Path, uri, or opaque id. */
      target?: string;
      depth?: number;
      /** Lens id when scope is lens-relative. */
      lensId?: string;
  }
  /**
   * How the algorithm “sees” — which perceptive plane.
   * Orthogonal to scope (same file, different planes).
   */
  export type PerceptivePlane = 'thrift' | 'syntax' | 'graph' | 'flow' | 'authority' | 'probe' | 'valence' | 'runtime' | string;
  /**
   * Representational form the algorithm produces or consumes.
   * Aligns with IR kinds when projected into the interconnect graph.
   */
  export type RepresentationalForm = 'scalar' | 'vector' | 'table' | 'graph' | 'stream' | 'envelope' | 'ir_slice' | string;
  /**
   * A measure family is named by operator+identifier product in Spw
   * (e.g. `%` + `mass` → thrift family), not by a closed TS enum.
   */
  export interface MeasureFamilyDef {
      /** Family id: mass, density, authority, … */
      id: string;
      /** Operator sigil that opens the declaration (usually %). */
      operator: string;
      /** Identifier after operator in surface grammar (%mass, %density). */
      identifier: string;
      /** Default plane for this family. */
      plane: PerceptivePlane;
      /** Default attentional scope kind. */
      scopeKind: AttentionalScopeKind;
      /** How subject is bound on the surface (self, path, focus, …). */
      subjectBind: 'self' | 'path' | 'focus' | 'selection' | 'none' | string;
      /** Keys this family knows (extensible via registry). */
      keys: string[];
      /** Default evaluation scheme. */
      defaultScheme: EvalSchemeId;
      /** Algorithm id (host or Spw-described). */
      algorithm: string;
      /** Representational form of observations. */
      form: RepresentationalForm;
      note?: string;
  }
  /** Algorithm recipe — may be host-implemented or Spw-described steps. */
  export interface MeasureAlgorithmDef {
      id: string;
      plane: PerceptivePlane;
      scopeKind: AttentionalScopeKind;
      form: RepresentationalForm;
      /** Ordered steps (Spw can list these as strings / refs). */
      steps: string[];
      /** IR kinds produced/consumed when linked into interconnect. */
      ir?: {
          consumes?: string[];
          produces?: string[];
      };
      host?: string;
      note?: string;
  }
  export interface DeclaredMetric {
      key: string;
      value: number;
      span?: Span;
      scheme?: EvalScheme;
  }
  /**
   * One declared measure block on a surface — generalized from MassDeclaration.
   */
  export interface MeasureDeclaration {
      family: string;
      operator: string;
      identifier: string;
      /** Subject as written (e.g. @self path). */
      subject?: string;
      subjectSpan?: Span;
      metrics: Record<string, DeclaredMetric>;
      otherKeys: string[];
      facetSpan?: Span;
      /** File-level context assumed from family def. */
      context: {
          scope: AttentionalScope;
          plane: PerceptivePlane;
          form: RepresentationalForm;
          algorithm: string;
      };
  }
  export interface ObservedMetric {
      key: string;
      value?: number;
      unmeasurable?: boolean;
      note?: string;
  }
  export interface MeasureReconciliation {
      family: string;
      key: string;
      declared?: number;
      observed?: number;
      scheme: EvalScheme;
      verdict: MeasureVerdict;
      span?: Span;
  }
  /** Bootstrap family: %mass — thrift plane, subject_file scope, @self bind. */
  export const MASS_FAMILY: MeasureFamilyDef;
  export const THRIFT_FILE_ALGORITHM: MeasureAlgorithmDef;
  export const BUILTIN_FAMILIES: readonly MeasureFamilyDef[];
  export const BUILTIN_ALGORITHMS: readonly MeasureAlgorithmDef[];
  export function defaultScheme(id?: EvalSchemeId): EvalScheme;
  /**
   * Reconcile one declared metric against observation under a scheme.
   */
  export function reconcileMetric(declared: DeclaredMetric | undefined, observed: ObservedMetric | undefined, scheme?: EvalScheme): MeasureReconciliation;
  export function reconcileFamily(family: string, metrics: Record<string, DeclaredMetric>, observations: Record<string, ObservedMetric>, scheme?: EvalScheme, knownKeys?: readonly string[]): MeasureReconciliation[];
  export interface MeasureContextRegistry {
      families: MeasureFamilyDef[];
      algorithms: MeasureAlgorithmDef[];
      /** Operator+identifier → family id. */
      byProduct: Record<string, string>;
  }
  /**
   * Bootstrap registry (TS). Spw definition surfaces *override/extend* via
   * {@link loadMeasureContextFromSpw}.
   */
  export function bootstrapMeasureRegistry(): MeasureContextRegistry;
  /**
   * Load / merge measure-context definitions from a Spw registry source.
   *
   * Recognizes frames shaped like:
   *
   *   ^["family"]{ id: mass , operator: "%" , identifier: mass , plane: thrift , ... }
   *   ^["algorithm"]{ id: thrift.file_physics , plane: thrift , steps: #[ ... ] }
   *
   * Loose reader: string/identifier literals; missing fields keep defaults from mass-like template.
   */
  export function loadMeasureContextFromSpw(source: string, base?: MeasureContextRegistry): MeasureContextRegistry;
  export function resolveFamily(registry: MeasureContextRegistry, operator: string, identifier: string): MeasureFamilyDef | undefined;
  /**
   * File-level syntactic context assumed when seeing `%mass` (or other family)
   * on a surface — from registry definition, not ad-hoc CLI knowledge.
   */
  export function contextForFamily(family: MeasureFamilyDef, subject?: string): MeasureDeclaration['context'];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/mutation-automata" {
  /**
   * Configurable operational mutation automata.
   *
   * Scripts and layout rewrites plan **differentials** (ordered SourceEdit[]),
   * then optionally apply in memory (effect.l1.memory) or under workspace write authority (effect.l2.workspace).
   * The automaton iterates until a fixed point or a named stop reason.
   *
   * @see docs/theory/spw/operational-topography.spw — indentation_pulse, mutation_profile
   * @see docs/theory/spw/mutation-automata.spw
   */
  import { type CanonicalOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/canonicalize";
  import { applyEdits, differentialFromSources, type DifferentialStratum, type EffectGrade, type MutationVector, type SourceDifferential, type SourceEdit } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  export type MutationStopReason = 'fixed_point' | 'idempotence_failure' | 'budget_exhausted' | 'authority_failure' | 'conflict' | 'cancellation' | 'rule_error';
  export interface MutationRule {
      id: string;
      description: string;
      stratum: DifferentialStratum;
      /** Minimum effect grade to *apply* this rule to workspace (plan is always effect.l0.measure / effect.l1.memory) */
      effectGrade: EffectGrade;
      /** Pure transform: source → source */
      transform: (source: string, ctx: MutationContext) => string;
  }
  export interface MutationContext {
      step: number;
      options: CanonicalOptions;
      /** Extra free-form config bag for custom rules */
      params: Record<string, unknown>;
  }
  export interface MutationAutomataConfig {
      /**
       * Named profile: layout_canonical | layout_full | equiv_scripts | measure_only
       * Combined with enabledRules / disabledRules.
       */
      profile?: MutationProfileId | string;
      /** Enable only these rule ids (intersect with profile when both set) */
      enabledRules?: string[];
      /** Disable rule ids after profile resolution */
      disabledRules?: string[];
      /** Max automaton steps (each step may run multiple rules in order) */
      maxSteps?: number;
      /**
       * After one full pipeline pass, require a second pass to be identity
       * (idempotence check). Default true for layout profiles.
       */
      requireIdempotence?: boolean;
      /**
       * Maximum effect grade allowed for application.
       * Planning always runs; apply is skipped when dryRun or ceiling is effect.l0.measure.
       * Default effect.l1.memory (in-memory only).
       */
      effectCeiling?: EffectGrade;
      /**
       * When true, plan differentials but never rewrite the returned source
       * (effect.l0.measure). When false and ceiling ≥ effect.l1.memory, apply in memory.
       */
      dryRun?: boolean;
      /** Options forwarded to canonicalize-based rules */
      canonicalOptions?: Partial<CanonicalOptions>;
      /** Extra rules registered for this run */
      customRules?: MutationRule[];
      /** Free-form params for custom rules */
      params?: Record<string, unknown>;
  }
  export type MutationProfileId = 'layout_canonical' | 'layout_full' | 'equiv_scripts' | 'measure_only';
  export interface MutationStep {
      step: number;
      ruleId: string;
      differential: SourceDifferential;
      applied: boolean;
      skippedReason?: string;
  }
  export interface MutationRunResult {
      /** Source after in-memory apply (equals input when dryRun or no edits) */
      source: string;
      /** Virtual fixed-point source produced by the plan, whether or not it applied. */
      plannedSource: string;
      inputHash: string;
      outputHash: string;
      plannedOutputHash: string;
      changed: boolean;
      wouldChange: boolean;
      /** One coordinate-stable differential from input to plannedSource. */
      plannedDifferential: SourceDifferential;
      stopReason: MutationStopReason;
      steps: MutationStep[];
      vector: MutationVector;
      profile: string;
      /** Resolved profile rules before authority evaluation. */
      rulesResolved: string[];
      /** Rules evaluated to produce the plan. */
      rulesPlanned: string[];
      /** Rules that produced at least one applied, non-identity step. */
      rulesApplied: string[];
      /** Rules preventing atomic application under the requested ceiling. */
      rulesBlocked: Array<{
          ruleId: string;
          effectGrade: EffectGrade;
      }>;
      /** @deprecated Use rulesPlanned; retained for transport compatibility. */
      rulesRun: string[];
      effectCeiling: EffectGrade;
      dryRun: boolean;
      /** True when output would require effect.l2.workspace write to persist */
      requiresWriteAuthority: boolean;
  }
  /** Equiv script rewrites (from CLI format --mode equiv). */
  export function applyEquivScriptTransforms(source: string): {
      source: string;
      counts: {
          seqAliasToLs: number;
          dotPostfixNormalized: number;
          wildcardExpanded: number;
      };
  };
  export const BUILTIN_MUTATION_RULES: readonly MutationRule[];
  export const MUTATION_PROFILES: Record<MutationProfileId, {
      rules: string[];
      effectCeiling: EffectGrade;
      dryRun?: boolean;
      requireIdempotence?: boolean;
  }>;
  export function resolveMutationRules(config?: MutationAutomataConfig): MutationRule[];
  /**
   * Plan a single rule differential without applying.
   */
  export function planRuleDifferential(source: string, rule: MutationRule, ctx: MutationContext): SourceDifferential;
  /**
   * Plan one pipeline pass: sequential rules, each planned against the
   * post-apply virtual source of the previous rule (compose transforms).
   * Returns composed edits relative to the original source when possible;
   * for multi-rule passes we re-diff original → final for a single compact plan.
   */
  export function planMutationPass(source: string, rules: readonly MutationRule[], ctx: MutationContext): {
      intermediate: MutationStep[];
      finalSource: string;
      composed: SourceDifferential;
      vector: MutationVector;
  };
  /**
   * Run the mutation automaton to a fixed point or stop reason.
   *
   * - dryRun / effectCeiling effect.l0.measure: plan only; returned source equals input
   * - effectCeiling ≥ effect.l1.memory: apply in memory (effect.l1.memory)
   * - requiresWriteAuthority: true when changed and caller must persist (effect.l2.workspace)
   */
  export function runMutationAutomata(source: string, config?: MutationAutomataConfig): MutationRunResult;
  /**
   * Plan-only convenience: same as measure_only profile / dryRun.
   */
  export function planMutation(source: string, config?: MutationAutomataConfig): MutationRunResult;
  /**
   * Collect all non-identity edits from a run (for LSP TextEdit mapping).
   */
  export function collectPlannedEdits(result: MutationRunResult): SourceEdit[];
  export { applyEdits, differentialFromSources };
  export type { SourceEdit, SourceDifferential, MutationVector, DifferentialStratum, EffectGrade };
  /**
   * Build operational-sequence context from builtin (+ optional custom) rules.
   * Used by runOperationalSequence / pulse --sequence.
   */
  export function mutationRulesAsSequenceContext(config?: MutationAutomataConfig): {
      rules: Map<string, (source: string) => string>;
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/nest-path" {
  /**
   * Nest-path form clusters — ordered container geometry over alphabet <>(){}[].
   *
   * Focus: nest paths (`{[]}` ≠ `[]{}`), not brace-count histograms.
   * Labels (open/close, scope name, capsule channel, simple frame params) ride on
   * paths for delta when present — content out of cluster keys for unlabeled form.
   *
   * Couple digraph `<>` and capsule shell share surface glyph `<>` in the alphabet;
   * kind is retained for tooling without teaching the split as original doctrine.
   *
   * @see .agents/plans/canon-rewrite-v2/PLAN.md phase 4b
   * @see packages/spw-seed/src/canonical/brace-projection.ts
   * @see packages/spw-seed/src/types/coupling.ts
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  export const NEST_PATH_VERSION: "spw.nest_path/1";
  /** Encode order for the paired-boundary alphabet (phase 4b). */
  export const NEST_PATH_ALPHABET: "<>(){}[]";
  export type NestPathKind = 'frame' | 'body' | 'scope' | 'capsule' | 'stream' | 'nrange' | 'couple';
  export type NestPathGlyph = '[]' | '{}' | '()' | '<>' | '<<>>' | '(())';
  export interface NestPathNode {
      kind: NestPathKind;
      glyph: NestPathGlyph;
      /** Container label when known (openLabel, name, tag/channel, simple frame param). */
      label?: string;
      children: NestPathNode[];
  }
  export interface NestPathLattice {
      version: typeof NEST_PATH_VERSION;
      /** Top-level container forest (document order). */
      roots: NestPathNode[];
      /** Unlabeled tree skeleton — form cluster without labels. */
      skeleton: string;
      /** Skeleton with labels interpolated where present. */
      labeledSkeleton: string;
      /** Root-to-node path species (unlabeled), multiset order = preorder. */
      paths: string[];
      /** Same paths with labels when present. */
      labeledPaths: string[];
      /** Sorted unique labels (for delta multiset). */
      labels: string[];
      /** Unlabeled form cluster key (content-stable). */
      clusterKey: string;
      /** Labeled form key — changes when container labels rename. */
      labeledClusterKey: string;
      parseOk: boolean;
  }
  export interface NestPathDelta {
      skeletonEqual: boolean;
      labeledEqual: boolean;
      labelsEqual: boolean;
      labelsAdded: string[];
      labelsRemoved: string[];
      beforeSkeleton: string;
      afterSkeleton: string;
      beforeLabeled: string;
      afterLabeled: string;
      findings: string[];
  }
  const KIND_GLYPH: Record<NestPathKind, NestPathGlyph>;
  /** Scan nest-path forest from source (or AST). */
  export function scanNestPaths(sourceOrAst: string | ASTNode | null | undefined): NestPathLattice;
  /** Compare two nest-path lattices for delta / layout claims. */
  export function nestPathDelta(before: NestPathLattice, after: NestPathLattice): NestPathDelta;
  /** Spectrum of path species for corpus sense (collate). */
  export function nestPathSpectrum(lattices: readonly NestPathLattice[], top?: number): Array<{
      path: string;
      count: number;
  }>;
  export function formatNestPathSpw(lat: NestPathLattice): string;
  export { KIND_GLYPH };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/operational-transform" {
  /**
   * Operational transformation, folding, matrix operations, and sequencing.
   *
   * Layered on SourceEdit differentials (not collaborative multi-user OT protocol —
   * single-document edit algebra for mutation automata, pulse, and probes).
   *
   * | Primitive   | Role |
   * |-------------|------|
   * | transform   | Rebase one edit against another already applied (offset OT) |
   * | compose     | Sequential A then B → single differential from base |
   * | fold        | Reduce edit lists / transform pipelines to compact form |
   * | matrix      | Stratum × metric tables from mutation vectors |
   * | sequence    | Named ordered pipelines of rules/profiles |
   *
   * @see packages/spw-seed/src/canonical/differential.ts
   * @see packages/spw-seed/src/canonical/mutation-automata.ts
   * @see docs/theory/spw/operational-transform.spw
   */
  import { type DifferentialStratum, type MutationVector, type SourceDifferential, type SourceEdit } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  /** Net document length change produced by an edit. */
  export function editLengthDelta(edit: SourceEdit): number;
  export type TransformConflict = 'overlap' | 'contained' | 'identical' | 'out_of_order';
  export interface TransformResult {
      /** Rebased edit, or null if op is fully absorbed / no-op after against */
      edit: SourceEdit | null;
      conflict?: TransformConflict;
  }
  /**
   * Operational transform: rebase `op` so it applies *after* `against`,
   * both originally planned against the same base document.
   *
   * Non-overlapping case adjusts offsets by length delta of `against`.
   * Overlap is reported as conflict (no silent merge of structure edits).
   */
  export function transformEdit(op: SourceEdit, against: SourceEdit): TransformResult;
  /**
   * Transform a list of ops against an already-applied list (in order).
   * Ops that conflict are dropped and recorded.
   */
  export function transformEditList(ops: readonly SourceEdit[], againstList: readonly SourceEdit[]): {
      edits: SourceEdit[];
      conflicts: Array<{
          op: SourceEdit;
          conflict: TransformConflict;
      }>;
  };
  /**
   * Fold adjacent non-overlapping edits: merge only when end-to-end abut
   * and same ruleId+stratum (optional compaction). Default: sort + identity.
   */
  export function foldEdits(edits: readonly SourceEdit[], options?: {
      mergeAdjacent?: boolean;
  }): SourceEdit[];
  /**
   * Fold left a pure transform pipeline: source → T1 → T2 → … → Tn.
   * Returns intermediate sources and per-step differentials vs previous.
   */
  export function foldTransforms(source: string, transforms: readonly {
      id: string;
      stratum: DifferentialStratum;
      apply: (s: string) => string;
  }[]): {
      source: string;
      steps: Array<{
          id: string;
          differential: SourceDifferential;
          source: string;
      }>;
      folded: SourceDifferential;
      vector: MutationVector;
  };
  /**
   * Compose two edit lists planned on the same base: apply A, then rebase B
   * against A, then concatenate. Conflicts drop B edits.
   */
  export function composeEditLists(base: string, first: readonly SourceEdit[], second: readonly SourceEdit[]): {
      edits: SourceEdit[];
      source: string;
      conflicts: ReturnType<typeof transformEditList>['conflicts'];
  };
  /**
   * Sequential composition of differentials against one base source.
   * Applies each transform function in order (fold), returns folded differential.
   */
  export function composeSequence(base: string, stages: readonly {
      id: string;
      stratum: DifferentialStratum;
      apply: (s: string) => string;
  }[]): ReturnType<typeof foldTransforms>;
  export const MUTATION_VECTOR_AXES: readonly [
      "layout_delta",
      "token_delta",
      "structure_delta",
      "label_delta",
      "reference_delta",
      "script_delta",
      "edit_count",
      "bytes_delta"
  ];
  export type MutationVectorAxis = (typeof MUTATION_VECTOR_AXES)[number];
  export const STRATUM_ORDER: readonly DifferentialStratum[];
  /** Dense numeric matrix whose label domains remain explicit after transforms. */
  export interface LabeledMatrix<RowLabel extends string = string, ColLabel extends string = string> {
      rows: RowLabel[];
      cols: readonly ColLabel[];
      /** row-major data[row][col] */
      data: number[][];
  }
  /** Step/stratum rows by mutation-vector-axis columns. */
  export type MutationMatrix = LabeledMatrix<string, MutationVectorAxis>;
  /** Axis rows by original step/stratum columns. Not vector-multipliable. */
  export type TransposedMutationMatrix = LabeledMatrix<MutationVectorAxis, string>;
  export function vectorToArray(v: MutationVector): number[];
  export function vectorFromArray(values: readonly number[]): MutationVector;
  export function scaleVector(v: MutationVector, k: number): MutationVector;
  export function dotVectors(a: MutationVector, b: MutationVector): number;
  /** L1 magnitude of non-byte axes (rough “mutation mass”). */
  export function vectorMagnitude(v: MutationVector): number;
  /**
   * Build a matrix from labeled vectors (one row each).
   * Missing axes default to 0.
   */
  export function matrixFromVectors(rows: readonly {
      id: string;
      vector: MutationVector;
  }[]): MutationMatrix;
  /** Aggregate vectors by stratum (sum). */
  export function matrixByStratum(entries: readonly {
      stratum: DifferentialStratum;
      vector: MutationVector;
  }[]): MutationMatrix;
  export function matrixAdd(a: MutationMatrix, b: MutationMatrix): MutationMatrix;
  /** Matrix-vector multiply treating v as a column aligned with cols. */
  export function matrixVectorMul(m: MutationMatrix, v: MutationVector): number[];
  /** Transpose for display/query views without falsifying vector-axis compatibility. */
  export function matrixTranspose(m: MutationMatrix): TransposedMutationMatrix;
  export function formatMatrix(m: LabeledMatrix, precision?: number): string;
  export type SequenceStepKind = 'rule' | 'profile' | 'fold' | 'custom';
  export interface SequenceStep {
      id: string;
      kind: SequenceStepKind;
      /** rule id or profile id when kind is rule/profile */
      target?: string;
      stratum?: DifferentialStratum;
      /** Custom pure transform when kind is custom */
      apply?: (source: string) => string;
  }
  export interface OperationalSequence {
      id: string;
      description: string;
      /** serial: each step sees previous output; parallel_plan: each plans on base then OT-compose */
      mode: 'serial' | 'parallel_plan';
      steps: SequenceStep[];
  }
  export interface SequenceRunResult {
      sequenceId: string;
      mode: 'serial' | 'parallel_plan';
      source: string;
      inputHash: string;
      outputHash: string;
      changed: boolean;
      steps: Array<{
          id: string;
          differential: SourceDifferential;
          source: string;
      }>;
      folded: SourceDifferential;
      vector: MutationVector;
      matrix: MutationMatrix;
      conflicts: Array<{
          op: SourceEdit;
          conflict: TransformConflict;
      }>;
  }
  /** Built-in operational sequences for pulse / automata. */
  export const OPERATIONAL_SEQUENCES: Record<string, OperationalSequence>;
  export interface ResolveStepContext {
      /** Map rule id → pure transform */
      rules: Map<string, (source: string) => string>;
  }
  /**
   * Run a named or inline operational sequence.
   * Serial mode folds transforms; parallel_plan mode OT-composes edit lists.
   */
  export function runOperationalSequence(source: string, sequence: OperationalSequence | string, ctx: ResolveStepContext): SequenceRunResult;
  /**
   * Build ResolveStepContext from pure (source) => source maps or rule id pairs.
   */
  export function sequenceContextFromMap(rules: Iterable<readonly [
      string,
      (source: string) => string
  ]>): ResolveStepContext;
  /** Empty context — all missing rules no-op. */
  export function emptySequenceContext(): ResolveStepContext;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particle-theory" {
  /**
   * Particle Theory — Lattice Runs, Couplets, Stances, Hazards, & Shannon Ecology
   *
   * Keeps the portable seed word-mindful: zero hardcoded domain or genre names.
   * Operates strictly on the `⟨stance⟩#⟨aim⟩name` lattice (`anchor` `#>` ·
   * `lens` `#:` · `focus` `#!` · `field` `~#` · `reading` `~#(...)`), AST
   * adjacency/containment, and information theory (`bits` entropy, `lift` PMI,
   * and emergent `#:lens #!focus` signature clusters).
   *
   * @spw:portable:seed - Zero DOM, fs, or runtime dependencies
   */
  import { parse } from "spw-release:2026.12.27/workbench/spw-seed/src/parser";
  import { type ParticleAimGlyph, type ParticleAimName } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particles";
  export const PARTICLE_FIELD_SCHEMA: "spw.particles/1";
  export const PARTICLE_ECOLOGY_SCHEMA: "spw.particle.ecology/1";
  /** Placement of a particle run within its surface. */
  export type ParticleSlot = 'header' | 'frame_head' | 'body' | 'tail';
  /** Prefix operator entering the `#` resonance plane (`⟨stance⟩#...`). */
  export type ParticleStance = '' | '~' | '$' | '=' | '@' | '?' | '^' | '!' | '&' | '*' | '%';
  export interface StanceMark {
      stance: ParticleStance;
      aim: ParticleAimGlyph | 'field' | 'reading' | 'tag';
      name: string;
      raw: string;
      line: number;
      column: number;
  }
  /** Paired `#:lens #!focus` couplet, plus any adjacent `~#lens(...)` reading on the same line/run. */
  export interface ParticleCouplet {
      lens: string;
      focus: string;
      reading: string | null;
      slot: ParticleSlot;
      line: number;
  }
  export interface ParticleRun {
      particles: Array<{
          aim: ParticleAimGlyph;
          role: ParticleAimName;
          name: string;
          line: number;
          column: number;
      }>;
      slot: ParticleSlot;
      /** Forward-bound AST node (`null` when trailing at end of sequence). */
      boundKind: string | null;
      boundLabel: string | null;
      boundLine: number | null;
      /** Enclosing frame/container label when the run sits inside `{ ... }`. */
      enclosingLabel: string | null;
      enclosingLine: number | null;
      couplets: ParticleCouplet[];
  }
  export type ParticleHazardKind = 'duplicate_anchor' | 'unbound_particle' | 'digit_particle' | 'unpaired_focus';
  export interface ParticleHazard {
      kind: ParticleHazardKind;
      raw: string;
      line: number;
      column: number;
      detail: string;
  }
  export interface ParticleFieldReport {
      schema: typeof PARTICLE_FIELD_SCHEMA;
      uri: string;
      counts: {
          anchor: number;
          lens: number;
          focus: number;
          field: number;
          reading: number;
          tag: number;
          exoticStance: number;
      };
      runs: ParticleRun[];
      couplets: ParticleCouplet[];
      stances: StanceMark[];
      hazards: ParticleHazard[];
      /** Compact `lens=focus` signature sorted from header + frame_head couplets. */
      signature: string[];
  }
  export interface LensValueMetrics {
      lens: string;
      uses: number;
      files: number;
      distinctFocuses: number;
      /** Shannon entropy H(focus | lens) in bits. */
      bits: number;
      topFocus: string | null;
      topShare: number;
      bySlot: Record<ParticleSlot, {
          uses: number;
          bits: number;
      }>;
  }
  export interface ParticleLiftEdge {
      left: string;
      right: string;
      coFiles: number;
      lift: number;
  }
  export interface EmergentSignatureCluster {
      signature: string[];
      surfaceCount: number;
      uris: string[];
  }
  export interface CorpusParticleEcology {
      schema: typeof PARTICLE_ECOLOGY_SCHEMA;
      surfaceCount: number;
      totals: {
          anchor: number;
          lens: number;
          focus: number;
          field: number;
          reading: number;
          hazards: number;
      };
      lenses: LensValueMetrics[];
      liftEdges: ParticleLiftEdge[];
      clusters: EmergentSignatureCluster[];
  }
  /**
   * Analyze the complete particle lattice of a single Spw surface from its parse/tokens.
   */
  export function analyzeParticleField(source: string, options?: {
      uri?: string;
      parsed?: ReturnType<typeof parse> | null;
  }): ParticleFieldReport;
  /**
   * Compute Shannon information value (`bits`), PMI `lift` co-occurrence, and
   * emergent `#:lens #!focus` signature clusters across a collection of surfaces.
   */
  export function analyzeCorpusParticles(fields: readonly ParticleFieldReport[]): CorpusParticleEcology;
  /** Render a single surface's ParticleFieldReport as a 0-error parseable Spw card. */
  export function formatParticleFieldSpw(report: ParticleFieldReport): string;
  /** Render a multi-surface CorpusParticleEcology as a 0-error parseable Spw card. */
  export function formatParticleEcologySpw(ecology: CorpusParticleEcology): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particles" {
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  import type { ParticleNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/nodes";
  import type { Token } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  /** Settled reader names for the three lexed particle aims (directive-lattice 2026-10-12). */
  export const PARTICLE_AIM_NAMES: Readonly<{
      readonly '>': "anchor";
      readonly ':': "lens";
      readonly '!': "focus";
  }>;
  export type ParticleAimGlyph = keyof typeof PARTICLE_AIM_NAMES;
  export type ParticleAimName = (typeof PARTICLE_AIM_NAMES)[ParticleAimGlyph];
  export interface ParticleBinding {
      particle: ParticleNode;
      /** First content node after the particle's run; null at tail. */
      bound: ASTNode | null;
  }
  /** Collect every particle binding under a root (walks sequences and prose). */
  export function particleBindings(root: ASTNode): ParticleBinding[];
  /**
   * How many marks of each aim a surface carries — its dialect signature.
   *
   * The four aims measure different things about a surface, so the mix reads as
   * a profile rather than a score: deixis is navigability (how addressable it
   * is), case is queryability, mood is assertion richness, and aspect is
   * volatility — `~#` marks are deferred state, so a surface dense in them is
   * one whose content expires.
   *
   * Aspect still lives on the legacy Annotation node rather than the particle
   * family, so it is counted from the source. Pass the source to include it.
   */
  export interface ParticleMix {
      deixis: number;
      case: number;
      mood: number;
      aspect: number;
      /** `~#name(...)` / `~#(...)` readings — separated from `~#field` aspect so lens readings do not inflate volatility. */
      reading?: number;
  }
  export function particleMix(root: ASTNode | null, source?: string, tokens?: readonly Token[]): ParticleMix;
  /** Total marks in a mix — the denominator for density questions. */
  export function particleMixTotal(mix: ParticleMix): number;
  /** The deixis (anchor) table of a tree: name → binding, first wins per name. */
  export function deixisTable(root: ASTNode): Map<string, ParticleBinding>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/patch" {
  /**
   * Patch — selection-addressed, cacheable apply product.
   *
   * Vocabulary split:
   *   delta  — sense/collate narrative between two cuts (ChangeReport, spw delta)
   *   patch  — frozen apply unit (edits + selection + ceiling + IrRef)
   *
   * Pipeline (collate → optional discharge):
   *   1. AstSelection  — file span, query selector, nest path, or whole surface
   *   2. Delta         — SourceDifferential and/or ChangeReport narrative
   *   3. Patch         — IrRef product; store in memory, IR graph, or file
   *   4. Apply         — target: one file | many files | node selection
   *
   * Retention (memory/file) never enters product identity — only contentHash,
   * schema, producer, uri, selection mask, channel.
   *
   * @see packages/spw-seed/src/canonical/change-report.ts
   * @see packages/spw-seed/src/canonical/semantic-edit.ts
   * @see packages/spw-seed/src/ir/ref.ts
   * @see docs/theory/spw/operational-field.spw
   */
  import type { SpwPattern } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  import { type IrRef } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/ref";
  import { type EffectGrade, type SourceDifferential, type SourceEdit } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  import { type ChangeReport } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/change-report";
  export const PATCH_VERSION: "spw.patch/1";
  export const PATCH_SCHEMA: "spw.patch/1";
  export const PATCH_PRODUCER: "seed.patch";
  /** Where a Patch may be held (retention only — not product identity). */
  export type PatchStore = 'memory' | 'ir' | 'file';
  /** What apply aims at. */
  export type ApplyTargetKind = 'file' | 'files' | 'nodes';
  /**
   * AST / surface selection that scopes patch production and apply.
   * Whole-file when only uri (or nothing) is set.
   */
  export interface AstSelection {
      /** Repo-relative or opaque surface id. */
      uri?: string;
      /** Content hash of the selected surface (or region when known). */
      contentHash?: string;
      /** Byte span into the surface source. */
      span?: {
          start: number;
          end: number;
      };
      /**
       * Query selector (SpwPattern object or opaque selector id string).
       * Node apply uses object form; string form is citation-only until resolved.
       */
      selector?: SpwPattern | string;
      /** Nest-path skeleton pin (form geometry). */
      nestSkeleton?: string;
      /** Optional nest labeled skeleton. */
      nestLabeled?: string;
      /** Matched node types when selection was AST-driven. */
      nodeTypes?: string[];
  }
  /** Compact dual-read narrative (full ChangeReport optional). */
  export interface PatchNarrative {
      identity: boolean;
      layoutOnly: boolean;
      pathMatch: boolean;
      nestSkeletonEqual: boolean;
      labelsEqual: boolean;
      braceSeverity: string;
      note: string;
  }
  /**
   * Frozen patch product — collate until apply under channel ceiling.
   */
  export interface Patch {
      version: typeof PATCH_VERSION;
      schema: typeof PATCH_SCHEMA;
      /** Product address (kind patch; retention store is separate). */
      ref: IrRef;
      selection: AstSelection;
      /** before → after differential (apply payload). */
      differential: SourceDifferential;
      /** Optional full narrative from two-revision compare (sense delta). */
      report?: ChangeReport;
      /** Compact narrative when full report is dropped for thrift. */
      narrative: PatchNarrative;
      effectCeiling: EffectGrade;
      /** Intended apply shape. */
      applyTarget: ApplyTargetKind;
      /** Where this instance was last stored (not in irRefKey). */
      store: PatchStore;
      /** ISO or beat stamp for human/session — not product identity. */
      stampedAt?: string;
  }
  export interface BuildPatchOptions {
      uri?: string;
      channel?: string;
      dialect?: string;
      selection?: AstSelection;
      effectCeiling?: EffectGrade;
      applyTarget?: ApplyTargetKind;
      store?: PatchStore;
      /** Include full ChangeReport (heavier). Default true. */
      includeReport?: boolean;
      ruleId?: string;
  }
  export interface ApplyPatchResult {
      ok: boolean;
      source: string;
      applied: number;
      skipped: number;
      reason?: string;
      /** after content hash when ok */
      afterHash?: string;
  }
  export interface FilePatchTarget {
      uri: string;
      source: string;
  }
  /** Build selection envelope from source (+ optional overrides). */
  export function selectionFromSource(source: string, options?: AstSelection): AstSelection;
  /**
   * Two-revision Patch — primary path from spw delta / compare freeze.
   * Collate-only product until apply*.
   */
  export function buildPatch(before: string, after: string, options?: BuildPatchOptions): Patch;
  /** Patch from an already-planned edit list (semantic plan / range plan). */
  export function buildPatchFromEdits(before: string, edits: readonly SourceEdit[], options?: BuildPatchOptions): Patch;
  /**
   * Restrict differential edits to a selection (span and/or selector nodes).
   * Whole-file selection returns all edits.
   */
  export function filterEditsForSelection(source: string, edits: readonly SourceEdit[], selection: AstSelection, ast?: ASTNode | null): SourceEdit[];
  /**
   * Apply Patch to one source string.
   * When selection is node/span scoped, only intersecting edits apply.
   */
  export function applyPatch(source: string, patch: Patch, options?: {
      /** Re-check beforeHash against source (default true). */
      requireHashMatch?: boolean;
      /** Override selection for this apply. */
      selection?: AstSelection;
      ast?: ASTNode | null;
  }): ApplyPatchResult;
  /**
   * Apply one Patch shape onto many files independently (hash check per source).
   */
  export function applyPatchToFiles(targets: readonly FilePatchTarget[], patch: Patch, options?: {
      requireHashMatch?: boolean;
  }): Array<ApplyPatchResult & {
      uri: string;
  }>;
  /** In-memory patch bank keyed by irRefKey (session / host). */
  export class PatchMemoryBank {
      private readonly map;
      set(patch: Patch, store?: PatchStore): Patch;
      get(ref: IrRef | string): Patch | undefined;
      delete(ref: IrRef | string): boolean;
      list(): Patch[];
      clear(): void;
  }
  /**
   * Spw dual-read disclosure of a Patch.
   * Nested frames = product / payload / selection groups.
   */
  export function formatPatchSpw(patch: Patch): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/path-rename" {
  /**
   * Path rename — re-aim citations when a file or directory moves.
   *
   * A move is the refactor that breaks the most links at once: every `~"…"`
   * that reached the old place now dangles, and every relative link inside a
   * moved directory may now climb the wrong number of `../`. Consumers have
   * rewritten these by hand with scripts that grep text; this rule instead
   * walks the parser's PathRefs, so prose that merely looks like a path is
   * never touched.
   *
   * For each citation it decides where the citation lands today, where that
   * target will be after the move, and where the citing surface itself will
   * sit, then writes the shortest text in the citation's own form — `./` or
   * `../` relative, bare, root-relative, or `/route` — keeping its `#fragment`
   * and its quotes. A citation that already reaches its target from where it
   * will sit is left alone, which is what makes a second run a no-op.
   *
   * Paths here are absolute and `/`-separated; hosts convert at their edge.
   * Existence is an oracle the host supplies, so the rule stays portable.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { PathRefNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  import type { SemanticRule, SemanticRewrite } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/semantic-edit";
  /** One move, `from` → `to`, as absolute `/`-separated paths. */
  export interface PathMove {
      from: string;
      to: string;
  }
  export interface PathRenameContext {
      /** Consumer root. Bare citations fall back to it, as `spw resolve` and the LSP do. */
      consumerRoot: string;
      /** The surface being planned, where it sits now (before any move). */
      citingFile: string;
      /** Whether a path exists now. Files and directories both count. */
      exists(absPath: string): boolean;
  }
  /** How a citation names its target; a rewrite keeps the form it found. */
  export type CitationForm = 'relative' | 'bare' | 'route';
  export function normalizePath(p: string): string;
  export function relativePath(fromDir: string, to: string): string;
  /** Where `p` sits once every move has happened. */
  export function mapThroughMoves(p: string, moves: readonly PathMove[]): string;
  /**
   * Plan one citation's rewrite under a set of moves, or null when it already
   * reaches its target from where its surface will sit (or is not ours).
   */
  export function rewriteCitationForMoves(node: PathRefNode, source: string, moves: readonly PathMove[], context: PathRenameContext): SemanticRewrite | null;
  /**
   * A rule that re-aims every citation in one surface under a set of moves.
   *
   * Built per citing surface, since where a citation lands depends on where it
   * is written. All moves share one rule so a citation is edited once even when
   * both its target and its own surface move.
   */
  export function renamePaths(moves: readonly PathMove[], context: PathRenameContext): SemanticRule;
  /**
   * Cheap gate before parsing: a surface can only owe an edit if it moves, or if
   * its text names the last segment of a moved path — every citation that
   * reaches into a moved path from outside it has to spell that segment.
   */
  export function mayCitePathMoves(source: string, citingFile: string, moves: readonly PathMove[]): boolean;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/range-transform" {
  /**
   * Range address + span transforms — L2 source spans with hash preconditions.
   *
   * Implements the tooling path from docs/theory/spw/range-transform.spw:
   *   resolve fragment → plan SourceEdit[] → apply under effect.l*
   *
   * Document line ranges use path fragments (`#:L12-L28`), not n-range `((…))`.
   *
   * @see differential.ts, operational-transform.ts, mutation-automata.ts
   */
  import { type EffectGrade, type SourceEdit, type SourceDifferential } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  export type RangeEncoding = 'utf16' | 'utf8';
  export interface SourcePosition {
      /** 1-based line */
      line: number;
      /** 0-based column (code units in encoding) */
      column: number;
  }
  export interface SourceSpan {
      start: SourcePosition;
      end: SourcePosition;
      /** Inclusive end line when only line range (columns default full lines) */
      lineOnly?: boolean;
  }
  export interface ResolvedRange {
      uri: string;
      source: string;
      contentHash: string;
      encoding: RangeEncoding;
      /** UTF-16 code unit offsets into full source (JS string indexing) */
      startOffset: number;
      endOffset: number;
      span: SourceSpan;
      fragment: string;
  }
  export type SpanTransformId = 'indent_lines' | 'outdent_lines' | 'trim_lines';
  export interface SpanTransformOptions {
      size?: number;
      effectCeiling?: EffectGrade;
  }
  export interface RangePlan {
      version: 'spw.range/1';
      resolved: ResolvedRange;
      transform: SpanTransformId;
      options: SpanTransformOptions;
      edits: SourceEdit[];
      /** After applying edits to resolved.source */
      plannedSource: string;
      effectCeiling: EffectGrade;
      writeSafe: boolean;
  }
  /**
   * Content hash for write preconditions (stable hex, not crypto-grade secret).
   */
  export function contentHash(source: string): string;
  /**
   * Parse a pathref-style fragment (without the path).
   * Examples: `#:L12-L28`, `#:L12`, `#:L12C0-L28C4`, `#@offset=10..80`
   */
  export function parseRangeFragment(fragment: string): SourceSpan | {
      offsetStart: number;
      offsetEnd: number;
  } | null;
  /**
   * Split pathref `path#fragment` or `path` + separate fragment.
   */
  export function splitPathFragment(ref: string): {
      path: string;
      fragment: string;
  };
  /** Convert 1-based line/col span to UTF-16 offsets. */
  export function spanToOffsets(source: string, span: SourceSpan): {
      start: number;
      end: number;
  };
  export function resolveRange(input: {
      uri: string;
      source: string;
      fragment: string;
      encoding?: RangeEncoding;
  }): ResolvedRange;
  /**
   * Plan span transforms as SourceEdits (layout-first).
   */
  export function planSpanTransform(resolved: ResolvedRange, transform: SpanTransformId, options?: SpanTransformOptions): RangePlan;
  /** Apply plan when contentHash still matches (S2 gate). */
  export function applyRangePlan(currentSource: string, plan: RangePlan, opts?: {
      expectedHash?: string;
      force?: boolean;
  }): {
      source: string;
      differential: SourceDifferential;
  };
  export function formatRangePlan(plan: RangePlan): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/read-bias" {
  /**
   * readBias — the verb-neutral reader for the `bias` product.
   *
   * A bias edge is written `=[axis] anchor { targets }`. This reads the edge off
   * the AST *without interpreting it*: no consumer word (resolve / rewrite /
   * template) lives here. mount, mutate, and expand each read the same BiasEdge
   * and decide the verb. That separation is the whole point — see
   * `.spw/registries/bias-product.spw`.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  /** A pole of a bias edge, tagged by how it was written so consumers can route it. */
  export interface BiasTarget {
      /** The pole as written, including any `#fragment`. */
      value: string;
      kind: 'path' | 'ref' | 'name' | 'literal';
      /**
       * The `#anchor` sub-address of a path pole, when present. A fragment names a
       * deixis anchor inside the target surface — the granular part, not the file.
       */
      fragment?: string;
  }
  /** Direction of the edge. boon → forward, bane → inverse. Verb-neutral by design. */
  export type BiasSign = 'forward' | 'inverse';
  /** The verb-neutral bias edge: anchor → targets, along an axis, with a sign. */
  export interface BiasEdge {
      /** From-pole. Undefined = elided = the enclosing node (reflexive bias). */
      anchor?: BiasTarget;
      /** Biased register (frame identifier). Undefined = the node's default axis. */
      axis?: string;
      /** Toward-poles in body order — first is strongest (ranked). */
      targets: BiasTarget[];
      /** boon → forward, bane → inverse, otherwise forward. Raw pentad in `valence`. */
      sign: BiasSign;
      /** Valence markers exactly as written, for consumers wanting the full pentad. */
      valence: string[];
  }
  /**
   * Read a bias edge off an AST node, or null if the node is not a bias product.
   * Verb-neutral: it reports the edge; it never acts on it.
   */
  export function readBias(node: ASTNode): BiasEdge | null;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/register-stamp" {
  /**
   * Register stamps: the `[reg=name]` a writer sets after a closing bracket.
   *
   * A stamp is read from tokens, so one inside a string or a phrase is not a
   * stamp. Each stamp is compared with the shape its bracket already says: a
   * brace closes a facet, a square bracket a set, a stream a stream, a paren a
   * scope, an angle a capsule (the same words the normal form uses, onf.ts). A
   * stamp that names that shape restates it; any other stamp informs, and is the
   * only kind a reader can learn something from.
   *
   * What an informing register means (a voice, a sink, a phase, an authority) is
   * an open trial: interpretation-trials, wonder_trial_register. This module
   * reads stamps and tells the two kinds apart; it gives no register a meaning.
   */
  export const REGISTER_STAMP_CONTRACT = "register.stamp/1";
  /** The bracket a stamp sits against, or null when it follows something else. */
  export type StampedCloser = '}' | ']' | ')' | '>' | '>>';
  /** The shape each closing bracket already says, in the normal form's words. */
  export const REGISTER_OF_CLOSER: Readonly<Record<StampedCloser, string>>;
  export interface RegisterStamp {
      /** The register named: facet in `[reg=facet]`. */
      name: string;
      /** The closing bracket the stamp is written against, if any. */
      closes: StampedCloser | null;
      /** The shape that bracket already says, if any. */
      shape: string | null;
      /** Whether the stamp only repeats its bracket's shape. */
      restates: boolean;
      /** Other pairs in the same stamp: tier in `[reg=facet, tier=warm]`. */
      also: Record<string, string>;
      /** 1-based line of the stamp's opening bracket. */
      line: number;
      /** Offsets of the stamp in the source, brackets included. */
      start: number;
      end: number;
  }
  export interface RegisterStampSummary {
      contract: typeof REGISTER_STAMP_CONTRACT;
      total: number;
      restating: number;
      informing: number;
      /** How many stamps name each register, restating or not. */
      names: Record<string, number>;
      /** How many informing stamps name each register. */
      informingNames: Record<string, number>;
      /** Stamps that follow no closing bracket. */
      detached: number;
  }
  /** Every register stamp in `source`, in order. Total: text that does not lex yields no stamps. */
  export function readRegisterStamps(source: string): RegisterStamp[];
  export function summarizeRegisterStamps(stamps: ReadonlyArray<RegisterStamp>): RegisterStampSummary;
  /**
   * The source with every restating stamp removed and every other byte as written.
   * Informing and detached stamps stay. Removing twice removes nothing more.
   */
  export function withoutRestatingStamps(source: string): {
      text: string;
      removed: number;
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/resolve-citation" {
  /**
   * Resolved citation — split, classify, and (optionally) check a pathRef target.
   *
   * The parser decides what a citation *is*. This module decides how to name the
   * target so consumers do not re-split `./file.spw#anchor` with a regex.
   */
  export const CITATION_RESOLVE_VERSION: "spw.citation/1";
  export type CitationKind = 'file' | 'route' | 'directory' | 'external' | 'malformed';
  export interface ClassifiedCitation {
      version: typeof CITATION_RESOLVE_VERSION;
      raw: string;
      targetPath: string;
      fragment: string | null;
      kind: CitationKind;
  }
  /** Classify a parser-extracted pathRef target. Does not touch the filesystem. */
  export function classifyCitation(raw: string): ClassifiedCitation;
  /**
   * Whether `source` declares `fragment` as an addressable handle.
   * Matches the declaration forms in active use: `#>` deixis, `^"name"{`,
   * `^["name"]`, `^name[…]`, and top-level `name:` / `name =`.
   */
  export function sourceDeclaresAnchor(source: string, fragment: string): boolean;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/resolve-fragment" {
  /**
   * Fragment resolution — `~"file#anchor"` addresses a node, not a file.
   *
   * The fragment names a deixis anchor inside the target surface; resolution
   * returns that anchor's binding (the particle and the node it points at), or
   * a dangling verdict with the anchors that do exist — so consumers can
   * diagnose and suggest instead of failing blind. Pure tree-level: file IO and
   * path resolution stay with the consumers (mount, expand, LSP).
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  import { type ParticleBinding } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particles";
  export interface ResolvedFragment {
      fragment: string;
      /** The anchor's binding, or null when the fragment dangles. */
      binding: ParticleBinding | null;
      /** Every anchor the surface offers — the suggestion surface for danglers. */
      available: string[];
  }
  /** Resolve one fragment against a parsed surface. */
  export function resolveFragment(root: ASTNode, fragment: string): ResolvedFragment;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/scene-kinematics" {
  /**
   * Scene-seed in-place kinematics & marketable channel projections.
   *
   * Interprets expressive Spw scene seeds in place — single standalone spells,
   * multi-beat sequences, or multi-frame worlds — to measure the linguistic
   * inertia (anchored structural commitments) and velocity (open affordances,
   * active discharges, and beat-to-beat slot displacement) of a semantic space,
   * alongside portability audits for X/Twitter posts, Midjourney depiction
   * scenes, and cross-model handoff briefs.
   */
  export const SCENE_KINEMATICS_SCHEMA: "spw.kinematics/1";
  export type KinematicRegime = 'poised' | 'ballistic' | 'orbital' | 'crystallized';
  export interface SceneBeatMetrics {
      index: number;
      label: string;
      concepts: string[];
      scenes: string[];
      modes: string[];
      materials: string[];
      bindings: number;
      chosen: number;
      measured: number;
      derived: number;
      collapsed: number;
      substrate: number;
      potentials: number;
      wonders: number;
      discharges: number;
      postfixActs: number;
      casts: number;
      holes: number;
      closedBounds: number;
      openIons: number;
  }
  export interface XPostChannelReadiness {
      charCount: number;
      fits280: boolean;
      hashtags: string[];
      cashtags: string[];
      mentions: string[];
      replyHoles: number;
      clean: boolean;
      notes: string[];
  }
  export interface MidjourneyChannelReadiness {
      ready: boolean;
      concepts: string[];
      scenes: string[];
      modes: string[];
      materials: string[];
      enclosures: {
          basinBody: number;
          apertureFrame: number;
          bellScope: number;
          conduitCapsule: number;
          sluiceStream: number;
          openIons: number;
      };
      axes: Record<string, string>;
  }
  export interface ModelBriefReadiness {
      parseClean: boolean;
      cardLawHolds: boolean;
      errors: number;
      warnings: number;
      proseFallback: boolean;
      openWonders: number;
      openHoles: number;
  }
  export interface SceneChannelReadiness {
      xPost: XPostChannelReadiness;
      midjourney: MidjourneyChannelReadiness;
      modelBrief: ModelBriefReadiness;
  }
  export interface SceneKinematicsReport {
      schema: typeof SCENE_KINEMATICS_SCHEMA;
      uri?: string;
      beatCount: number;
      inertia: number;
      velocity: number;
      momentum: number;
      anchorMass: number;
      driveForce: number;
      beatDisplacement: number;
      slotPersistence: number;
      regime: KinematicRegime;
      beats: SceneBeatMetrics[];
      channels: SceneChannelReadiness;
      pivots: string[];
  }
  export function auditXPostReadiness(source: string, holesCount: number): XPostChannelReadiness;
  /**
   * Interpret a `.spw` scene seed in place to measure its semantic inertia,
   * velocity, regime, and marketable channel readiness.
   */
  export function measureSceneKinematics(source: string, options?: {
      uri?: string;
  }): SceneKinematicsReport;
  /**
   * Emit a self-contained, parseable Spw intermediate card for `SceneKinematicsReport`.
   */
  export function formatSceneKinematicsSpw(report: SceneKinematicsReport): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/self-mass" {
  /**
   * Self-mass — thrift specialization of the measure protocol.
   *
   * **Not the measure kernel.** Kernel vocabulary (families, schemes, scopes,
   * planes, algorithms) lives in `measure-protocol.ts` and
   * `.spw/registries/measure-context.spw`. This module implements one family:
   *
   *   operator `%` + identifier `mass` → plane thrift, scope subject_file,
   *   subject bind `@self`, algorithm `thrift.file_physics`, keys lines/bytes.
   *
   *   ^["module"]{
   *     @self: ~"../js/kernel/dom-contracts.js"
   *     %mass{ lines: 2315, bytes: 69219 }
   *   }
   *
   * Hand-probed numbers rot: the file changes, the facet does not, and nothing
   * says so. This reads the declaration and the subject so the two can be
   * compared, and returns spans so a reconciler can rewrite the numbers in place
   * without reformatting the surface around them.
   *
   * Measurement only — resolving `@self` against a filesystem belongs to the
   * caller, which keeps this module portable.
   *
   * @see measure-protocol.ts
   * @see .spw/registries/measure-context.spw
   */
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /** A number this surface declares about its subject. */
  export interface DeclaredMeasure {
      key: string;
      value: number;
      /** Span of the literal alone, so a rewrite touches only the digits. */
      span: Span;
  }
  export interface MassDeclaration {
      /** Path from `@self`, exactly as written (still relative to the surface). */
      self: string;
      selfSpan: Span;
      /** Numeric entries of the `%mass` facet, keyed by name. */
      measures: Record<string, DeclaredMeasure>;
      /** Non-numeric entries (`eager: #yes`), carried through untouched. */
      otherKeys: string[];
      massSpan?: Span;
  }
  /** What a subject file actually measures. */
  export interface MeasuredMass {
      lines: number;
      bytes: number;
  }
  export type MassVerdict = 'match' | 'drift' | 'undeclared' | 'unmeasurable';
  export interface MassReconciliation {
      key: string;
      declared?: number;
      measured?: number;
      verdict: MassVerdict;
      span?: Span;
  }
  /** Keys this module knows how to measure. Others are reported, never rewritten. */
  export const MEASURABLE_KEYS: readonly [
      "lines",
      "bytes"
  ];
  export type MeasurableKey = (typeof MEASURABLE_KEYS)[number];
  /**
   * Read every `@self` + `%mass` pairing in `source`.
   *
   * Pairs are matched by containing frame: a surface may describe several
   * modules, and a `%mass` belongs to the `@self` it shares a body with.
   */
  export function readMassDeclarations(source: string): MassDeclaration[];
  /**
   * Measure subject text.
   *
   * `lines` counts newline-terminated lines the way `wc -l` does, so a declared
   * number probed by hand at a shell agrees with this one.
   */
  export function measureMass(text: string): MeasuredMass;
  /**
   * Compare what a surface claims against what its subject measures.
   *
   * Keys outside {@link MEASURABLE_KEYS} come back as `unmeasurable` rather than
   * being dropped: the surface said something this probe cannot check, and
   * silence would read as agreement.
   */
  export function reconcileMass(declaration: MassDeclaration, measured: MeasuredMass): MassReconciliation[];
  /**
   * Rewrite drifted numbers in place.
   *
   * Edits are applied back-to-front so earlier spans stay valid, and only the
   * digits of a drifted literal are touched — the surface around them, including
   * whatever formatting profile it follows, is left exactly as written.
   */
  export function applyMassCorrections(source: string, entries: MassReconciliation[]): {
      source: string;
      applied: number;
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/semantic-edit" {
  /**
   * Semantic edits — patches addressed by what a node *is*, not by where its
   * text happens to sit.
   *
   * The mutation rules that came before take a whole document and return a whole
   * document. That contract has a ceiling: a rule cannot say "the value of the
   * mark named `status` inside the cache frame", so every rule that can be
   * written safely is a layout rule. It also makes the operational-transform
   * suite next door unreachable — composing and rebasing patches is meaningless
   * when each rule returns a new document and the last writer wins.
   *
   * A semantic rule instead names a *selector* — the same vocabulary `spw query`
   * uses — and returns edits. Three things follow:
   *
   *   - Rules become data. A selector can be read, explained, and authored by
   *     something other than the person who compiled the tool, which is what a
   *     consuming repository or a coding agent needs in order to propose a
   *     refactor rather than merely run one.
   *   - Patches become values. An edit list can be composed with another,
   *     rebased over a surface that moved, stored, or reviewed before it lands.
   *   - Edits carry their reason and their cost. Every edit says why it exists
   *     and what effect grade it demands, so applying a patch is a decision with
   *     evidence rather than a leap.
   *
   * Where the replacement text comes from is deliberately not this module's
   * business. A rewriter may compute it from the tree, evaluate it through the
   * runtime, or receive it from an agent; the selector locates, the rewriter
   * decides.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  import type { SpwPattern } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  import { type DifferentialStratum, type EffectGrade, type SourceEdit } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  /** A replacement a rule proposes for one matched node. */
  export interface SemanticRewrite {
      /** Byte range to replace. Defaults to the matched node's own span. */
      range?: {
          start: number;
          end: number;
      };
      newText: string;
      /** Why this edit exists — carried into the plan for review. */
      reason: string;
  }
  /** What a rule targets, what it costs, and how it rewrites. */
  export interface SemanticRule {
      id: string;
      description: string;
      /** Selector in the vocabulary `spw query` already speaks. */
      select: SpwPattern;
      /** Which layer the edit moves — shared with the differential vocabulary. */
      stratum: DifferentialStratum;
      /** The permission this patch demands to touch a workspace. */
      effectGrade: EffectGrade;
      /**
       * Return a replacement for a matched node, or null to leave it alone.
       *
       * `root` is the whole parsed surface, so a rule that summarizes the document
       * (a derived mark) can reach past the node it landed on to its siblings.
       */
      rewrite(node: ASTNode, source: string, root: ASTNode): SemanticRewrite | null;
  }
  export interface SemanticEdit extends SourceEdit {
      reason: string;
      nodeType: string;
      effectGrade: EffectGrade;
  }
  /** Edits that claim overlapping ground; withheld rather than silently ordered. */
  export interface SemanticConflict {
      reason: string;
      edits: SemanticEdit[];
  }
  export interface SemanticPlan {
      /** Non-overlapping, ordered, safe to apply together. */
      edits: SemanticEdit[];
      /** Overlapping claims, excluded from `edits` and reported instead. */
      conflicts: SemanticConflict[];
      /** Rules whose effect grade exceeds what the caller allowed. */
      withheld: Array<{
          ruleId: string;
          effectGrade: EffectGrade;
          reason: string;
      }>;
      /** Nodes matched by any selector, whether or not they produced an edit. */
      matched: number;
  }
  export interface SemanticPlanOptions {
      /**
       * Highest effect grade permitted. Rules above it are withheld with a reason
       * rather than dropped, so a plan shows what it declined to do.
       */
      ceiling?: EffectGrade;
      /** Reuse an already-parsed tree instead of parsing again. */
      ast?: ASTNode | null;
  }
  /**
   * Plan the edits a set of rules would make to one surface.
   *
   * Planning never writes and never throws on conflict: two rules claiming the
   * same ground is information about the rules, so it is reported. The returned
   * `edits` are always safe to apply together.
   */
  export function planSemanticEdits(source: string, rules: readonly SemanticRule[], options?: SemanticPlanOptions): SemanticPlan;
  /** Apply a plan's safe edits. Conflicts and withheld rules are not applied. */
  export function applySemanticPlan(source: string, plan: SemanticPlan): string;
  /**
   * Rename an annotation mark — `~#from` becomes `~#to` — wherever it appears.
   *
   * The stance prefix is preserved rather than rewritten, so `~#goal` and
   * `$#goal` both keep their stance through a rename of the name.
   */
  export function renameMark(from: string, to: string): SemanticRule;
  /**
   * Rename a particle of one aim — `#>from` becomes `#>to`.
   *
   * Scoped by aim so a deixis anchor and a case mark that happen to share a name
   * are not renamed together; they are different words that look alike.
   */
  export function renameParticle(aim: '>' | ':' | '!', from: string, to: string): SemanticRule;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/slot-hash" {
  /**
   * A slot hash: one hash component per slot of a line, under a seed.
   *
   * Two lines that share a word share the word's component, so a layout that
   * maps components to dimensions puts shared ground near itself; a new seed
   * moves every component at once, so a seed is a whole arrangement. Each
   * component is a prefix of SHA-256 over the seed, the slot's key and its text
   * (content-hash.ts, the one hash home), so the same line under the same seed
   * hashes alike in node and in a browser.
   *
   * How a slot hash is written (positional, #-led, or shaped like its line) is an
   * open trial: interpretation-trials, wonder_trial_hash_format. A join hashes
   * its own slots, which are empty; hash its sides through reading.compound.
   */
  import { type SlotReading } from "spw-release:2026.12.27/workbench/spw-seed/src/line/read";
  import { type SlotKey } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
  export interface SlotHashOptions {
      /** A static seed keeps an arrangement; a random one varies it. */
      seed?: string;
      /** Hex characters per component (at least 8 are hashed, for the unit value). */
      length?: number;
  }
  export interface SlotHash {
      seed: string;
      /** The slots in the order the line wrote them. */
      order: SlotKey[];
      /** Each written slot's component; null where the line has no such slot. */
      components: Record<SlotKey, string | null>;
      /** Each component's first 32 bits as a number in [0, 1). */
      unit: Record<SlotKey, number | null>;
      /** Units in the fixed order word, mode, body, scene, concept; 0.5 where a slot is absent. */
      vector: number[];
  }
  export function slotHash(input: SlotReading | string, options?: SlotHashOptions): SlotHash;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/snippet" {
  /**
   * Spw snippet generation and hydration.
   *
   * A **snippet** is a tagged, instantiable seed (operator + structure + holes).
   * **Generate** materializes catalog entries for editors (VS Code) or stdout.
   * **Hydrate** fills `${name=default}` / `${name}` slots without mutating the
   * catalog definition (expand ≠ mutate; hydrate ≠ interpret `!` register).
   *
   * @see .spw/patterns/literate-ui.spw  snippet_economy
   * @see packages/spw-cli/src/emit/template-fill.ts  related expand path
   */
  export const SPW_SNIPPET_VERSION: "spw.snippet/1";
  export type SnippetFamily = 'form' | 'sense' | 'measure' | 'flow' | 'dialect' | 'plan' | 'nav' | 'wonder' | 'general';
  export interface SpwSnippet {
      /** Stable id (catalog / CLI). */
      id: string;
      /** Editor trigger prefix. */
      prefix: string;
      /** Body lines (VS Code tabstops ${1:name} or hydrate ${name=default}). */
      body: string[];
      description: string;
      family: SnippetFamily;
      /** Optional dialect product surface. */
      dialect?: string;
      /** Catalog / theory reference. */
      docs?: string;
  }
  export type SnippetBindings = Record<string, string>;
  export interface HydrateOptions {
      applyDefaults?: boolean;
      strict?: boolean;
  }
  export interface HydrateResult {
      version: typeof SPW_SNIPPET_VERSION;
      id: string;
      text: string;
      filled: string[];
      defaultsUsed: string[];
      open: string[];
      complete: boolean;
  }
  /**
   * Core catalog — sense renames, measure kernel, flow schedules, dual-read.
   * Keep portable; editors generate from this.
   */
  export const CORE_SNIPPETS: readonly SpwSnippet[];
  export function getSnippet(id: string): SpwSnippet | undefined;
  export function listSnippets(filter?: {
      family?: SnippetFamily;
      prefix?: string;
      dialect?: string;
  }): SpwSnippet[];
  /** Join body lines for hydrate / stdout. */
  export function snippetSource(snippet: SpwSnippet): string;
  /**
   * Hydrate named slots. Leaves VS Code `${1:tab}` tabstops intact when they
   * start with a digit; fills `${name}` / `${name=default}` hydrate slots.
   */
  export function hydrateSnippet(snippet: SpwSnippet | string, bindings?: SnippetBindings, opts?: HydrateOptions): HydrateResult;
  /** VS Code snippets.json shape. */
  export type VscodeSnippetMap = Record<string, {
      prefix: string;
      body: string[];
      description: string;
  }>;
  /**
   * Emit VS Code snippet map. Converts hydrate `${name=default}` to tabstops
   * `${n:default}` for the editor; keeps `$0` cursor.
   */
  export function toVscodeSnippets(snippets?: readonly SpwSnippet[]): VscodeSnippetMap;
  export function formatVscodeSnippetsJson(snippets?: readonly SpwSnippet[]): string;
  /** Parse `k=v` pairs from CLI. */
  export function parseBindings(pairs: string[]): SnippetBindings;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/spw-card" {
  /**
   * Spw dual-read card serialization — nested frames as groups.
   *
   * Doctrine: docs/theory/spw/representational-disclosure.spw
   *   product  → typed field material
   *   disclosure → Spw under context (this module)
   *   groups     → nested ^["name"]{…}, not // pads as semantic law
   *
   * Optional key alignment is presentation only (default off).
   */
  export type SpwFacetValue = string | number | boolean | null | undefined | readonly string[];
  export interface SpwFacet {
      /** Apposition name without ~# prefix */
      key: string;
      value: SpwFacetValue;
      as?: 'flag' | 'state' | 'string' | 'path' | 'list' | 'atom' | 'raw';
  }
  /** Nested disclosure group — Spw frame, not a host section header. */
  export interface SpwGroup {
      group: string;
      parts: readonly SpwCardPart[];
  }
  export type SpwCardPart = SpwFacet | SpwGroup | {
      blank: true;
  };
  export interface FormatSpwCardOptions {
      /** Spaces per nest level (default 2). */
      indent?: number;
      /** Pad ~#keys within a frame (default false — structure is the alignment). */
      align?: boolean;
      maxKeyPad?: number;
      /** Base indent for nested emission (internal). */
      baseIndent?: number;
      /** When true, omit outer title wrapper (emit only body parts). */
      bodyOnly?: boolean;
  }
  /**
   * Format a dual-read card. Groups become nested Spw frames.
   */
  export function formatSpwCard(title: string, parts: readonly SpwCardPart[], options?: FormatSpwCardOptions): string;
  /** Compose several cards with a blank line between (disclosure thrift). */
  export function formatSpwCards(cards: readonly string[]): string;
  export const facet: {
      flag: (key: string, v: boolean) => SpwFacet;
      state: (key: string, v: "eq" | "moved" | boolean) => SpwFacet;
      atom: (key: string, v: SpwFacetValue) => SpwFacet;
      str: (key: string, v: string | undefined | null) => SpwFacet;
      path: (key: string, v: string | undefined | null) => SpwFacet;
      list: (key: string, items: readonly string[]) => SpwFacet;
      raw: (key: string, v: string) => SpwFacet;
      blank: () => {
          blank: true;
      };
      group: (name: string, parts: readonly SpwCardPart[]) => SpwGroup;
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/stencil" {
  /**
   * Stencil — portable plan program for re-plan transfer across surfaces.
   *
   * Fixes the island flaw: pulse / mutate / session cache share one product
   * instead of opaque after-bytes or one-shot CLI memory.
   *
   * Metaphor: a stencil is a cutout — it carries form, never content. Pulse
   * --cut cuts one from a plan and banks it; mutate --from presses it onto
   * another surface, which re-plans rather than replaying donor bytes.
   *
   * Transfer law (v1):
   *   transfer = 'replan' — re-run mutation automata with stencil.profile/rules
   *   on the target; never apply source A's byte offsets to B.
   *   mask gates which surfaces get the same program (brace + nest form family).
   *
   * Write-by-default is never implied — stencil is collate until mutate/apply.
   *
   * @see docs/runtime/md/pulse-mutate-beat.md
   * @see docs/theory/spw/representational-disclosure.spw
   * @see packages/spw-seed/src/canonical/patch.ts
   */
  import { type MutationAutomataConfig, type MutationRunResult } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/mutation-automata";
  import type { EffectGrade } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  export const STENCIL_VERSION: "spw.stencil/1";
  export const STENCIL_SCHEMA: "spw.stencil/1";
  /** Form fingerprint that decides transfer candidacy (not product identity alone). */
  export interface StencilMask {
      /** Nest-path skeleton (bound forest, content out). */
      nestSkeleton: string;
      /** Brace projection signature (kinds + couple + medials + channels). */
      braceSignature: string;
      /** Whether the donor plan claimed layout-only evidence. */
      layoutOnlyCandidate: boolean;
      /** Dialect of the donor cut when known. */
      dialect?: string;
  }
  /**
   * Portable stencil product — program + mask + hashes.
   * Retention (where stored) is outside this type.
   */
  export interface Stencil {
      version: typeof STENCIL_VERSION;
      schema: typeof STENCIL_SCHEMA;
      /** Short content-addressed id for session cache. */
      id: string;
      /** Mutation profile id (layout_canonical, …). */
      profile: string;
      /** Optional operational sequence id. */
      sequence?: string | null;
      /** Optional rule restriction (subset of profile). */
      rules?: string[];
      /** Channel wall at plan time (advisory). */
      channel?: string;
      /** Form mask for transfer gate. */
      mask: StencilMask;
      /** Donor uri / path label (not identity). */
      sourceUri?: string;
      inputHash: string;
      plannedHash: string;
      /**
       * How to apply on another surface.
       * replan = only v1 mode — re-run automata under stencil program.
       */
      transfer: 'replan';
      /** Ceiling at plan time (usually effect.l0.measure or l1.memory). */
      planCeiling: EffectGrade;
      note: string;
  }
  export type StencilMaskMode = 'off' | 'soft' | 'strict';
  export interface StencilMaskGate {
      ok: boolean;
      mode: StencilMaskMode;
      findings: string[];
      targetMask: StencilMask;
  }
  /** Cut the form mask from a surface (parse-backed brace + nest). */
  export function buildStencilMask(source: string, options?: {
      layoutOnlyCandidate?: boolean;
      dialect?: string;
  }): StencilMask;
  /**
   * Cut a stencil from a completed mutation plan (donor surface).
   * Does not embed after-bytes — only program + mask + hashes.
   */
  export function cutStencil(input: {
      profile: string;
      sequence?: string | null;
      rules?: string[];
      channel?: string;
      sourceUri?: string;
      source: string;
      result: Pick<MutationRunResult, 'inputHash' | 'plannedOutputHash' | 'plannedSource' | 'changed' | 'rulesPlanned'>;
      layoutOnlyCandidate?: boolean;
      dialect?: string;
      planCeiling?: EffectGrade;
      note?: string;
  }): Stencil;
  /**
   * Gate: may this stencil's program run against target source?
   * - off: always ok (still replan)
   * - soft: brace OR nest match
   * - strict: brace AND nest match; layoutOnly donor requires layout-ish target plan later
   */
  export function gateStencilMask(stencil: Stencil, targetSource: string, mode?: StencilMaskMode): StencilMaskGate;
  /** Config for replan transfer from a stencil. */
  export function stencilToAutomataConfig(stencil: Stencil, options?: {
      dryRun?: boolean;
      effectCeiling?: EffectGrade;
  }): MutationAutomataConfig;
  /**
   * Apply stencil to a target surface by replan (v1).
   * Byte offsets from the donor are never reused.
   */
  export function applyStencil(targetSource: string, stencil: Stencil, options?: {
      maskMode?: StencilMaskMode;
      dryRun?: boolean;
      effectCeiling?: EffectGrade;
  }): {
      ok: boolean;
      refused?: string;
      gate: StencilMaskGate;
      result?: MutationRunResult;
  };
  /** Nested-frame dual-read disclosure of a stencil. */
  export function formatStencilSpw(stencil: Stencil): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/topography-probe" {
  /**
   * Topographical mutation probes.
   *
   * Measure operational topography *before* and *after* a mutation automata
   * pass so layout/script rewrites can be falsified against parse health,
   * paired-container depth, and container counts — not only string hashes.
   *
   * Pulse stop reasons and mutation vectors come from the automata; this module
   * adds a derived topographic delta with a named parse path.
   *
   * @see docs/theory/spw/operational-topography.spw
   * @see packages/spw-seed/src/canonical/mutation-automata.ts
   */
  import { type MutationAutomataConfig, type MutationRunResult } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/mutation-automata";
  import type { MutationVector } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  import { type BraceProjection, type BraceProjectionDelta, type MutationUsefulness } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/brace-projection";
  export type ParseHealth = 'complete_structured' | 'recovered' | 'invalid';
  export interface PairedContainerCounts {
      scope: number;
      frame: number;
      body: number;
      capsule: number;
      stream: number;
      nrange: number;
  }
  /** Compact topography snapshot for one source revision. */
  export interface TopographySnapshot {
      parseHealth: ParseHealth;
      parserSuccess: boolean;
      proseFallback: boolean;
      /** Whether quoted and phrase tokens close under lexer rules. */
      lexemesClosed: boolean;
      tokenCount: number;
      significantTokens: number;
      maxAstDepth: number | null;
      maxPairedContainerDepth: number | null;
      recognizedPairedContainers: PairedContainerCounts | null;
      explicitCoupleOperations: number | null;
      /** Declared brace semantic surface (kinds, medials, channels). */
      braceProjection: BraceProjection;
      reasons: string[];
      sourceLength: number;
  }
  /** Numeric / categorical delta across two snapshots. */
  export interface TopographyDelta {
      parseHealthChanged: boolean;
      parseHealthBefore: ParseHealth;
      parseHealthAfter: ParseHealth;
      /** True when after is worse than before (structured → recovered/invalid, etc.) */
      healthRegressed: boolean;
      maxAstDepthDelta: number | null;
      maxPairedContainerDepthDelta: number | null;
      tokenCountDelta: number;
      significantTokenDelta: number;
      coupleOpsDelta: number | null;
      containerDeltas: PairedContainerCounts | null;
      sourceLengthDelta: number;
      /** True when structure metrics moved (depth, containers, brace projection) */
      structureMoved: boolean;
      /** True when only layout-ish surface metrics moved and brace projection is stable */
      layoutOnlyCandidate: boolean;
      /** Brace projection equality + kind/channel/placement findings */
      brace: BraceProjectionDelta;
      /** Agent-oriented next action from this delta (set when mutation context available) */
      usefulness?: MutationUsefulness;
  }
  export interface TopographyMutationProbe {
      /** Mutation automata result (plan or apply per config) */
      mutation: MutationRunResult;
      before: TopographySnapshot;
      /** Snapshot of mutated source when applied; equals before when dry-run with no apply */
      after: TopographySnapshot;
      /** Topography of the *planned* output even when dry-run (virtual after) */
      plannedAfter: TopographySnapshot;
      delta: TopographyDelta;
      /** Planned vs input delta (always uses virtual post-mutation source) */
      plannedDelta: TopographyDelta;
      vector: MutationVector;
      /** Human-oriented summary lines for CLI */
      findings: string[];
  }
  /**
   * Snapshot operational topography for a source string.
   *
   * Fields read from parser output are observed syntax/structure evidence for
   * this source revision; classifications computed here are derived evidence.
   */
  export function snapshotTopography(source: string): TopographySnapshot;
  /**
   * Stratified delta between two topography snapshots.
   */
  export function topographyDelta(before: TopographySnapshot, after: TopographySnapshot): TopographyDelta;
  /**
   * Run mutation automata and probe topography before / after (and planned).
   *
   * Default config is dry-run layout_canonical so CLI pulses are effect.l0.measure-safe.
   */
  export function probeMutationTopography(source: string, config?: MutationAutomataConfig): TopographyMutationProbe;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/canonical/uniform-container" {
  /**
   * Uniform container view, boundary descriptors, and reversible shell turns.
   *
   * Bridges the four AST container shapes (`Capsule.interior`, `Scope.sequence`,
   * `Body.sequence`, and `Frame.content`) behind one read-only contract with
   * ordered children, half-open UTF-16 join spans, and native `Frame` parameter
   * metadata preserved as a derived view.
   *
   * Design boundaries:
   * - Pure syntax facts only: never carries hover, camera, or visit salience.
   * - Static `boundary` descriptors report delimiter side/membrane metadata only;
   *   interactive `aperture` (`open` | `quiet` | `close`), `ChargePacket`,
   *   `forces.charge`, and `boon..honk` valence remain strictly separate.
   * - Reversible shell reversal, explicit permutations (e.g. `3421`), and
   *   explicit typed-hole fills (`&` stays a binding unless targeted) are three
   *   distinct operations that return exact UTF-16 edit spans for round-tripping.
   * - Zero DOM and zero Node imports so dated browser bundles and `.d.ts` files
   *   can expose the exact same shapes.
   */
  import type { ASTNode, BodyNode, CapsuleNode, ExpressionNode, FrameNode, ScopeNode, SequenceNode, Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export type ContainerNode = CapsuleNode | ScopeNode | BodyNode | FrameNode;
  export type UniformContainerKind = 'capsule' | 'scope' | 'body' | 'frame';
  export type ContainerOpenDelimiter = '<' | '(' | '{' | '[';
  export type ContainerCloseDelimiter = '>' | ')' | '}' | ']';
  /**
   * Static delimiter membrane metadata derived solely from brace pair kind.
   * Kept orthogonal to interactive `aperture`, `ChargePacket`, `forces.charge`,
   * and `boon..honk` valence.
   */
  export interface ContainerBoundaryDescriptor {
      delimiter: '<>' | '()' | '{}' | '[]';
      slotKind: 'concept' | 'scene' | 'definition' | 'mode';
      openSide: 'inward';
      closeSide: 'outward';
      adhesion: 'projective_conduit' | 'elastic_sleeve' | 'selective_chamber' | 'rigid_collar';
  }
  export interface ContainerJoinSpan {
      value: string;
      span: Span;
  }
  export interface UniformContainer {
      kind: UniformContainerKind;
      open: ContainerOpenDelimiter;
      close: ContainerCloseDelimiter;
      openLabel?: string;
      closeLabel?: string;
      span: Span;
      /** Ordered child AST nodes inside this container, independent of backing field. */
      children: ASTNode[];
      /** Written separator tokens aligned to gaps between `children`. */
      joinSpans: Array<ContainerJoinSpan | undefined>;
      /** Trailing separator after the last child, when written. */
      trailingJoin?: ContainerJoinSpan;
      /** Derived view preserving native `Frame` parameter/pattern/condition sugar. */
      frameParameters?: FrameNode['content'];
      /** Static delimiter-side and membrane metadata. */
      boundary: ContainerBoundaryDescriptor;
      /** The underlying untouched AST node. */
      sourceNode: ContainerNode;
  }
  export interface ShellStack {
      /** Concentric single-child container shells, outermost first. */
      shells: UniformContainer[];
      /** Innermost non-container nucleus inside `shells`, when present. */
      nucleus?: ASTNode;
      /** Half-open UTF-16 span covering the full peer expression. */
      span: Span;
  }
  export interface PairedShellsView {
      peers: ShellStack[];
      /** Written separators between adjacent peers, e.g. `,` at UTF-16 `[9, 10)`. */
      joinSpans: Array<ContainerJoinSpan | undefined>;
      trailingJoin?: ContainerJoinSpan;
  }
  export interface ShellTextEdit {
      /** Half-open UTF-16 start offset in `before`. */
      start: number;
      /** Half-open UTF-16 end offset in `before`. */
      end: number;
      text: string;
  }
  export interface ShellTransformResult {
      kind: 'reverse' | 'permute' | 'fill';
      before: string;
      after: string;
      edit: ShellTextEdit;
      /** Peer index affected in `before`. */
      peerIndex: number;
      /** For `permute`, the 1-indexed inverse permutation that restores `before`. */
      inverse?: number[];
  }
  export interface ExplicitSpanTarget {
      peerIndex: number;
      /** Half-open UTF-16 offset pair `[start, end)` in the exact `source` string. */
      span: {
          start: number;
          end: number;
      };
  }
  export const CONTAINER_BOUNDARIES: Readonly<Record<UniformContainerKind, ContainerBoundaryDescriptor>>;
  export function isContainerNode(node: ASTNode | undefined): node is ContainerNode;
  /**
   * Project any of the four Spw container AST nodes (`Capsule`, `Scope`, `Body`,
   * `Frame`) onto a single uniform view without mutating the AST.
   */
  export function asUniformContainer(node: ContainerNode): UniformContainer;
  /**
   * Walk concentric single-child container shells from outermost to innermost.
   * Stops when a container holds 0 or >1 children, or when a non-container nucleus
   * is reached.
   */
  export function readShellStack(expr: ExpressionNode): ShellStack;
  /**
   * Read peer expressions and their written join spans from a `SequenceNode`.
   */
  export function readPairedShells(sequence: SequenceNode): PairedShellsView;
  /**
   * Invert a 1-indexed permutation: for `[3, 4, 2, 1]`, returns `[4, 3, 1, 2]`.
   */
  export function invertPermutation(permutation: readonly number[]): number[];
  /**
   * Reverse the concentric shell order of one peer while preserving all other
   * peers and join bytes verbatim. Applying twice recovers the exact source.
   */
  export function reverseShells(source: string, sequence: SequenceNode, peerIndex: number): ShellTransformResult | null;
  /**
   * Apply an explicit 1-indexed shell permutation (e.g. `[3, 4, 2, 1]`,
   * distinct from dihedral reversal `[4, 3, 2, 1]`) to one peer.
   */
  export function permuteShells(source: string, sequence: SequenceNode, peerIndex: number, permutation: readonly number[]): ShellTransformResult | null;
  /**
   * Preview an explicit typed-hole fill: replaces only `target.span` with the
   * text at `donor.span` while keeping the donor intact. Leaves `&` as a binding
   * unless a caller explicitly selects it as `target`.
   */
  export function fillTypedHole(source: string, target: ExplicitSpanTarget, donor: ExplicitSpanTarget): ShellTransformResult | null;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/combinators/composition" {
  /**
   * Composition Combinators
   *
   * sequence(), choice(), many(), many1(), optional()
   */
  import type { Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  type UnwrapParsers<T extends Parser<unknown>[]> = {
      [K in keyof T]: T[K] extends Parser<infer U> ? U : never;
  };
  /**
   * Match a sequence of parsers, all must succeed
   */
  export function sequence<T extends Parser<unknown>[]>(...parsers: T): Parser<UnwrapParsers<T>>;
  /**
   * Try each parser in order, return first success
   */
  export function choice<T>(...parsers: Parser<T>[]): Parser<T>;
  /**
   * Match zero or more occurrences
   */
  export function many<T>(parser: Parser<T>): Parser<T[]>;
  /**
   * Match one or more occurrences
   */
  export function many1<T>(parser: Parser<T>): Parser<T[]>;
  /**
   * Match zero or one occurrence
   */
  export function optional<T>(parser: Parser<T>): Parser<T | undefined>;
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index" {
  /**
   * Spw Parser Combinators
   *
   * Composable generator-based parsing primitives.
   * Each combinator yields ParseEvents and returns ParseResult.
   */
  import type { ParseEvent, ParseResult, ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { TokenStream } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/stream";
  export type Parser<T = ASTNode> = (stream: TokenStream, depth: number) => Generator<ParseEvent, ParseResult<T>, void>;
  export { type TokenStream, type ParseStop, type OpenHole, createTokenStream, current, peek, advance, isAtEnd, mark, unmark, reset, getPosition, readStop, describeStop, owedCloses, describeMeeting, type OwedClose, } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/stream";
  export { token, tokenOneOf, literal } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/primitives";
  export { sequence, choice, many, many1, optional } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/composition";
  export { map, sepBy, sepByOptional, sepByOptionalKept, between } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/transform";
  export type { KeptSeparation } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/transform";
  export { lazy, named, skipWhitespace, lexeme } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/utilities";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/combinators/primitives" {
  /**
   * Primitive Combinators
   *
   * Basic token matching: token(), tokenOneOf(), literal()
   */
  import type { Token, TokenType } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Match a specific token type
   */
  export function token<T extends TokenType>(expectedType: T, expectedKind?: string): Parser<Token<T>>;
  /**
   * Match one of several token types
   */
  export function tokenOneOf<T extends TokenType>(...types: T[]): Parser<Token<T>>;
  /**
   * Match a token with a specific value
   */
  export function literal(value: string): Parser<Token>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/combinators/stream" {
  /**
   * Token Stream
   *
   * State management for the token stream with mark/reset for backtracking.
   */
  import type { Token, Position } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /** Where a structured read gave up: the token nothing could take, and the form it was inside. */
  export interface ParseStop {
      position: Position;
      found: string;
      value: string;
      /** The top-level form the read fell back from. */
      opener: {
          position: Position;
          found: string;
          value: string;
      };
      /** Where the read stopped at the end, or at a close that belongs to an outer bracket: the innermost bracket still owed its own. */
      unclosed?: {
          position: Position;
          value: string;
      };
  }
  /**
   * A bracket with no close of its own, read as a hole: the reader supplies the
   * owed close so the words around it stay structure, and reports the spot the
   * close would fill. In `spwashi[29` the hole is the `[` headed by `spwashi`,
   * holding `29`, owing `]` at the end. In `{ a(one, b }` it is the `(` headed
   * by `a`, owing `)` just before the `}` that holds it.
   */
  export interface OpenHole {
      /** The open as written, and where it stands. */
      open: {
          value: string;
          position: Position;
      };
      /** The close the reader supplied. */
      close: string;
      /** Where the close is owed: just before the close of the bracket that holds it, or the end of the surface. */
      at: Position;
      /** The outer close it ran into (`}` in `{ a(one, b }`). Absent when the surface ended first. */
      met?: string;
      /** The name written tight before the open (`spwashi` in `spwashi[`, `^door` in `^door{`), or null. */
      head: string | null;
      /** What stands inside the open so far, read from its tokens with single spaces at gaps; '' when nothing does. */
      body: string;
      /** The source the hole spans, from just after its open to where its close is owed. */
      inside: {
          start: Position;
          end: Position;
      };
      /** How many brackets hold it, 0 at the top. Holes are listed as they open, so of those owed at one place the last is the innermost. */
      depth: number;
  }
  export interface TokenStream {
      tokens: Token[];
      position: number;
      marks: number[];
      contextMode: 'low' | 'high';
      /**
       * Open `<<` bounds enclosing the cursor. Zero means a `>>` at the start of a
       * line closes nothing and is a stream-entry marker instead.
       */
      streamDepth: number;
      /**
       * The furthest index any branch reached. Backtracking rewinds `position` but
       * never this, so it names the token nothing could take.
       */
      furthest: number;
      /** True while the cursor reads the body of a capsule-led block, `~<rationale>{…}`, where prose may stand. */
      proseGround: boolean;
      /** Set when a structured read falls back to prose, or meets a bracket still open. */
      stop?: ParseStop;
      /** Set when brackets had no close of their own and the surface was read as structure with their closes supplied. */
      holes?: OpenHole[];
      /**
       * When false, combinators build no rule-trace events. Errors and warnings
       * still yield. The parse sets this from its event policy so a parser stays
       * `(stream, depth)`.
       */
      keepRuleTrace: boolean;
  }
  export function createTokenStream(tokens: Token[], contextMode?: 'low' | 'high', keepRuleTrace?: boolean): TokenStream;
  export function current(stream: TokenStream): Token;
  export function peek(stream: TokenStream, offset?: number): Token | undefined;
  export function advance(stream: TokenStream): Token;
  export function isAtEnd(stream: TokenStream): boolean;
  export function mark(stream: TokenStream): void;
  export function unmark(stream: TokenStream): void;
  export function reset(stream: TokenStream): void;
  export function getPosition(stream: TokenStream): Position;
  /** A bracket the source never closes, and the place its close is owed. */
  export interface OwedClose {
      open: Token;
      /** Index of the token its close is owed before: the close of a bracket holding it, or the end of the surface. */
      before: number;
      /** How many brackets hold it. */
      depth: number;
  }
  /**
   * The brackets still owed a close, in the order they open. A close that
   * belongs to an outer bracket ends every bracket still open inside it, so in
   * `{ a(one, b }` the `(` is owed its close before the `}`. A close with no
   * open of its own is passed over.
   */
  export function owedCloses(tokens: readonly Token[]): OwedClose[];
  /** Read where structured parsing stopped, from the furthest any branch reached. */
  export function readStop(stream: TokenStream, stall: Token): ParseStop;
  /** What a read ran into with a bracket still open: the close of the bracket holding it, or the end of the surface. */
  export function describeMeeting(met: string | undefined, at: Position): string;
  /** A stop in words, for the warning a writer reads. */
  export function describeStop(stop: ParseStop, subject: string): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/combinators/transform" {
  /**
   * Transform Combinators
   *
   * map(), sepBy(), between()
   */
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Transform the result of a parser
   */
  export function map<T, U>(parser: Parser<T>, fn: (value: T, span: Span) => U): Parser<U>;
  /**
   * Match items separated by a delimiter
   */
  export function sepBy<T, S>(item: Parser<T>, separator: Parser<S>): Parser<T[]>;
  /**
   * Match items with an *optional* delimiter between them.
   *
   * Same shape as {@link sepBy}, except juxtaposition also separates: `[a, b]`
   * and `[a b]` (including across newlines) both yield two items. Sequences
   * already read this way — separators mark a boundary rather than create it —
   * so bracketed content stays consistent with sequence content.
   */
  export function sepByOptional<T, S>(item: Parser<T>, separator: Parser<S>): Parser<T[]>;
  /**
   * Items and the separators written after them, as {@link sepByOptional} reads
   * them: `separators[i]` is the separator written after `items[i]`, or
   * undefined where the next item was juxtaposed, so the last entry is a
   * trailing separator when one was written (`[a, b,]`).
   */
  export interface KeptSeparation<T, S> {
      items: T[];
      separators: (S | undefined)[];
  }
  export function sepByOptionalKept<T, S>(item: Parser<T>, separator: Parser<S>): Parser<KeptSeparation<T, S>>;
  /**
   * Match content between opening and closing delimiters
   */
  export function between<O, C, T>(open: Parser<O>, close: Parser<C>, content: Parser<T>): Parser<T>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/combinators/utilities" {
  /**
   * Utility Combinators
   *
   * lazy(), named(), skipWhitespace(), lexeme()
   */
  import type { TokenStream } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/stream";
  import type { Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Defer parser creation for recursive grammars
   */
  export function lazy<T>(fn: () => Parser<T>): Parser<T>;
  /**
   * Give a parser a name for traces and error messages, and hold it to one law:
   * a rule that fails leaves the cursor where it found it. A caller that tries
   * an optional slot can then go on as if it had not looked. Without the law,
   * the `(one, b` in `{ a(one, b }` failed with the cursor on the `}`, and the
   * body closed over words nobody had read.
   *
   * When the stream is not keeping a rule trace, the name adds no events.
   */
  export function named<T>(name: string, parser: Parser<T>): Parser<T>;
  /**
   * Skip whitespace tokens
   */
  export function skipWhitespace(stream: TokenStream): number;
  /**
   * Wrap parser to skip leading whitespace
   */
  export function lexeme<T>(parser: Parser<T>): Parser<T>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/derived-surface" {
  /**
   * Derived .spw surfaces and gen-root conventions — not authored canon.
   *
   * ## Derived (double-suffix)
   * A derived surface names its transform in a `.<kind>.spw` double-suffix, e.g.
   * `dialect.expanded.spw` from `dialect.spw`. Tooling recognizes these so it can
   * (a) skip them in canon scans — lint, mount resolve, audit — and (b) recover
   * the authored source they came from.
   *
   * Why exclusion matters: a derived artifact is not guaranteed to re-parse as
   * canon. `spw expand` frames foreign content in `<< … >>` streams that need not
   * round-trip the parser, so a scanner that walked `x.expanded.spw` as a source
   * would fail or double-count. Derived surfaces are outputs, not inputs.
   *
   * The set of kinds is small and explicit rather than a broad `*.*.spw` pattern,
   * so an authored file with an incidental dotted stem is never mistaken for one.
   *
   * ## Gen root (`.spw/gen/`)
   * Host and intermediate artifacts that are not Spw-shaped projections live under
   * `.spw/gen/` (atlas HTML, field dumps, session precipitates). Never invent/map
   * them as roots. Prefer Spw dual-read cards on stdout when teaching; gen is for
   * durable offline receipts agents may re-open.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  /** Registered derived-artifact kinds (Spw-shaped projections of a source). */
  export const DERIVED_SPW_KINDS: readonly [
      "expanded"
  ];
  export type DerivedSpwKind = (typeof DERIVED_SPW_KINDS)[number];
  /** Workspace-relative gen root for non-canon intermediates. */
  export const SPW_GEN_ROOT = ".spw/gen";
  /** Named gen subtrees — inspectable layout, not a second language. */
  export const SPW_GEN_KINDS: readonly [
      "atlas",
      "geometry",
      "field",
      "resonance",
      "cycle",
      "session",
      "index"
  ];
  export type SpwGenKind = (typeof SPW_GEN_KINDS)[number];
  /** True when a path or basename is a derived .spw artifact (e.g. `x.expanded.spw`). */
  export function isDerivedSurface(name: string): boolean;
  /** The authored source a derived surface came from, or null when not derived. */
  export function sourceSurfaceOf(name: string): string | null;
  /** Build the derived surface name for a source and transform kind. */
  export function derivedSurfaceName(source: string, kind: DerivedSpwKind): string;
  /** True when path is under `.spw/gen/` (any separator). */
  export function isGenPath(name: string): boolean;
  /**
   * Build a gen-relative path for a kind + stem.
   * Example: genSurfacePath('field', 'prompts') → `.spw/gen/field/prompts.spw`
   * Stem may already include an extension; default is `.spw` for dual-read dumps.
   */
  export function genSurfacePath(kind: SpwGenKind | string, stem: string, ext?: string): string;
  /** Skip in corpus walks: derived double-suffix or gen root. */
  export function shouldSkipCorpusSurface(name: string): boolean;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/dialect/detect" {
  /**
   * Detect Spw dialect markers from source text (header / pragma).
   * Path-based defaults live in syntax-stack.ts.
   */
  import { type DialectDetection, type DialectId } from "spw-release:2026.12.27/workbench/spw-seed/src/dialect/types";
  /**
   * Detect dialect from source. Header/pragma win; else default Spw.b.
   * Does not consult filesystem paths — use resolveSurfaceProfile for stacks.
   */
  export function detectDialect(source: string): DialectDetection;
  /** True when string is a known DialectId. */
  export function isDialectId(value: string): value is DialectId;
  /** Fold layout in line and query dialects while preserving quoted payloads verbatim. */
  export function applyDialectPreprocess(source: string, dialect: DialectId, newlineAsSpace: boolean): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/dialect/index" {
  export type { DialectId, DialectSource, DialectDetection, DialectGeometry, DialectBoundaryMode, DialectProseGround, DialectEnvelope, ReviewProfileId, FormatProfileId, MutationFamilyId, ReadingProfileId, DomainPackId, SurfaceProfileStack, MetasyntaxFlags, } from "spw-release:2026.12.27/workbench/spw-seed/src/dialect/types";
  export { DEFAULT_DIALECT, DIALECT_IDS } from "spw-release:2026.12.27/workbench/spw-seed/src/dialect/types";
  export { detectDialect, isDialectId, applyDialectPreprocess } from "spw-release:2026.12.27/workbench/spw-seed/src/dialect/detect";
  export { DIALECT_ENVELOPES, getDialectEnvelope, resolveSurfaceProfile, detectReviewProfile, detectDialectFromPath, collectMachineLintWarnings, type ResolveProfileOptions, } from "spw-release:2026.12.27/workbench/spw-seed/src/dialect/syntax-stack";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/dialect/syntax-stack" {
  /**
   * Resolve multi-axis SurfaceProfileStack from path + source + options.
   */
  import { type DialectEnvelope, type DialectId, type DomainPackId, type FormatProfileId, type MutationFamilyId, type ReadingProfileId, type ReviewProfileId, type SurfaceProfileStack } from "spw-release:2026.12.27/workbench/spw-seed/src/dialect/types";
  export const DIALECT_ENVELOPES: Readonly<Record<DialectId, DialectEnvelope>>;
  export function getDialectEnvelope(id: DialectId): DialectEnvelope;
  export interface ResolveProfileOptions {
      /** Explicit dialect overrides detection. */
      dialect?: DialectId;
      /** Repo-relative or absolute path for review/path defaults. */
      path?: string;
      /** Override format axis. */
      format?: FormatProfileId;
      /** Override review axis. */
      review?: ReviewProfileId;
      /** Override reading axis. */
      reading?: ReadingProfileId;
      /** Override mutation family. */
      mutation?: MutationFamilyId;
      /** Override domain pack. */
      domain?: DomainPackId;
  }
  /** Path → review profile (commit-review compatible + extensions). */
  export function detectReviewProfile(normalizedPath: string): ReviewProfileId;
  /** Path-only dialect default when header absent. */
  export function detectDialectFromPath(normalizedPath: string): DialectId | undefined;
  /**
   * Resolve full stack for a surface.
   */
  export function resolveSurfaceProfile(source: string, options?: ResolveProfileOptions): SurfaceProfileStack;
  /** Machine-lint soft warnings for Spw.m (source scan; not parse errors). */
  export function collectMachineLintWarnings(source: string): string[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/dialect/types" {
  /**
   * Dialect ids and multi-axis surface profile stack.
   *
   * Dialects govern parse-time geometry / metasyntax.
   * Review / format / mutation / reading are orthogonal policy axes.
   *
   * @see .spw/registries/dialect-spec.spw
   * @see docs/theory/spw/syntax-profile-stack.spw
   */
  /** Core + extended dialect markers (Spw.<id>). */
  export type DialectId = 'Spw.b' | 'Spw.l' | 'Spw.m' | 'Spw.x' | 'Spw.q' | 'Spw.f' | 'Spw.p' | 'Spw.t';
  export type DialectSource = 'header' | 'pragma' | 'path' | 'option' | 'default';
  export interface DialectDetection {
      id: DialectId;
      source: DialectSource;
      /** Raw marker as written, when present. */
      raw?: string;
      /** Header / pragma slice for tooling. */
      spanHint?: {
          start: number;
          end: number;
      };
  }
  export type ReviewProfileId = 'historical' | 'agent_surface' | 'runtime_state' | 'canon_surface' | 'narrative_surface' | 'strict_surface' | 'flow_surface' | 'query_surface' | 'plan_surface';
  export type FormatProfileId = 'canonical' | 'pretty' | 'layout' | 'prose' | 'culture' | 'wide';
  export type MutationFamilyId = 'none' | 'hygiene' | 'measure' | 'explore' | 'stabilize';
  export type ReadingProfileId = 'author' | 'prompt' | 'research' | 'creative';
  export type DomainPackId = 'general' | 'flow' | 'query' | 'plan' | 'gfx' | 'materials' | 'canon';
  export type DialectGeometry = 'block' | 'line' | 'machine' | 'executable' | 'query' | 'flow' | 'plan' | 'template';
  export type DialectBoundaryMode = 'newline' | 'space' | 'stream' | 'schedule';
  export type DialectProseGround = 'capsule' | 'stream' | 'strict';
  /**
   * Structural rendering & interpretation envelope for a dialect.
   * Names only parse/projection physics (boundary, contextMode, proseGround,
   * default product depth, event policy, deterministic cache-key axes).
   */
  export interface DialectEnvelope {
      id: DialectId;
      geometry: DialectGeometry;
      boundary: DialectBoundaryMode;
      contextMode: 'low' | 'high';
      proseGround: DialectProseGround;
      defaultDepth: 'tokens' | 'structure' | 'trace';
      defaultEventPolicy: 'none' | 'diagnostics' | 'trace';
      cacheKeyAxes: readonly ('content' | 'dialect' | 'contextMode')[];
  }
  /**
   * Multi-axis profile stack for one surface.
   * Resolve once; consume from parse, format, review, LSP, pulse.
   */
  export interface SurfaceProfileStack {
      dialect: DialectId;
      dialectSource: DialectSource;
      review: ReviewProfileId;
      format: FormatProfileId;
      /** Lex profile id passed to resolveLexProfile */
      lex: string;
      mutation: MutationFamilyId;
      reading: ReadingProfileId;
      domain: DomainPackId;
      /** Parse contextMode */
      contextMode: 'low' | 'high';
      /** Metasyntax flags enabled for this stack */
      metasyntax: MetasyntaxFlags;
      /** Rendering and interpretation physics for this dialect */
      envelope: DialectEnvelope;
  }
  export interface MetasyntaxFlags {
      /** Collapse newlines to spaces before lex (Spw.l / Spw.q). */
      newlineAsSpace: boolean;
      /** Prefer unknown-as-text (narrative / prose). */
      unknownAsText: boolean;
      /** Allow high-context sugar when parser supports it. */
      highContext: boolean;
      /** Emit soft warnings for forms discouraged in Spw.m. */
      machineLint: boolean;
      /** Recognize flow CA glyphs as first-class authoring (docs + future lower). */
      flowGlyphs: boolean;
      /** Plan-file idioms: commit refs. Line-start >> entries read in every dialect. */
      planStream: boolean;
  }
  export const DEFAULT_DIALECT: DialectId;
  export const DIALECT_IDS: readonly DialectId[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/address" {
  /**
   * The address of an offset: the nearest #> anchor above it and the names of the
   * pairs holding it, outermost first (docs/theory/spw/wayfinding.spw).
   *
   *   pairIdentifier   A pair's written name: its explicit label, or the word or
   *                    quoted key right before its open (chapter[16] for a
   *                    numeric frame). Null when nothing names it.
   *   resolvePairName  The name a pair is said by: its label, the head before it,
   *                    or its kind and place ("body 2 of 3").
   *   addressAt        One function from an offset to its anchor and holders.
   *
   * Structure only. A breadcrumb, a screen reader's announcement, an editor's
   * pinned path, a comparison of named containers (container-relations.ts) and the
   * sound voices (sound/wayfind.ts) all read these same names. A scan's nesting is
   * read once and kept with the scan, so naming every pair of a long file stays
   * linear in its pairs. Browser-safe.
   */
  import { type BraceKind, type BracePair, type PairLabelScan } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  export const ADDRESS_SCHEMA: "spw.address/1";
  export interface AddressSegment {
      name: string;
      kind: BraceKind;
      depth: number;
      /** 1-based position among siblings of the same parent. */
      index: number;
      /** Total sibling pairs under the same parent. */
      of: number;
      openAt: number;
      closeAt: number;
      labeled: boolean;
  }
  export interface SurfaceAddress {
      schema: typeof ADDRESS_SCHEMA;
      offset: number;
      line: number;
      /** Nearest #> anchor at or above offset, without the #> prefix; null if none. */
      anchor: string | null;
      /** Enclosing pairs at offset, outermost first. */
      containers: AddressSegment[];
      /** Anchor (prefixed with #>) followed by each container name. */
      path: string[];
      /** Human-readable address joined by ' › '. */
      text: string;
  }
  /** The head written before `openAt` on its line: its acts, name, frames, and a closing : or ground act (^door, =bias[axis], spw_quest: .). */
  export function writtenHead(source: string, openAt: number): string;
  /** Explicit pair label or the nearest written head. Positional speech labels are not identifiers. */
  export function pairIdentifier(source: string, pair: BracePair): string | null;
  /** Resolve a spoken name for a pair of `scan`: explicit label, preceding identifier/key, or kind + sibling index. */
  export function resolvePairName(source: string, scan: PairLabelScan, pair: BracePair): {
      name: string;
      index: number;
      of: number;
  };
  /** Every `#>` anchor line in `source`, sorted by its line-start offset. */
  export function scanAnchorOffsets(source: string): Array<{
      offset: number;
      anchor: string;
  }>;
  /** Nearest `#>` anchor at or before `offset` from a sorted `scanAnchorOffsets` table, or null. */
  export function anchorAtOffset(anchors: ReadonlyArray<{
      offset: number;
      anchor: string;
  }>, offset: number): string | null;
  /** One function from an offset to the nearest anchor and the names of the pairs holding it. */
  export function addressAt(source: string, offset: number, scan?: PairLabelScan): SurfaceAddress;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/columns-bytes" {
  /**
   * Parse columns as bytes: one buffer a cache can write and read without the
   * parser, and a worker or a GPU buffer can take whole.
   *
   * The JSON form (columnsToJson) turns every typed array into a list of numbers
   * and back. This form keeps each column as the bytes it already is: a short
   * JSON header (schema, counts, the kind and glyph tables, the receipt), then
   * each column in COLUMN_NAMES order and the two band arrays, every one starting
   * on a four-byte boundary so it can be viewed in place. Reading a file back is
   * copying its columns out, not parsing its text.
   *
   * Layout (spw.parse-columns-bytes/1), little-endian:
   *   0  'SPWC'            magic
   *   4  u32 1             layout version
   *   8  u32 header bytes  then the header as UTF-8 JSON, padded to four bytes
   *   …  columns           each padded to four bytes
   *
   * A reader refuses a buffer whose magic, version, schema or byte order it does
   * not know, and one whose length does not match its header.
   */
  import { type ParseColumns } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  export const COLUMNS_BYTES_SCHEMA: "spw.parse-columns-bytes/1";
  /** The columns as one buffer. */
  export function columnsToBytes(tree: ParseColumns): Uint8Array;
  /** Columns read back from a buffer written by columnsToBytes. Every column is copied out, so the buffer may be reused. */
  export function columnsFromBytes(bytes: Uint8Array): ParseColumns;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/gpu-pack" {
  /**
   * Spw for the GPU: a settings line packed as a uniform buffer, and parse columns
   * packed as rows a shader can read.
   *
   * A settings line (settings-line.ts) already gives typed, range-checked values:
   *
   *   ^shader{ %zoom[1.5] %hue[0.2] =palette[dusk] }
   *
   * uniformLayout lays a vocabulary out as a WGSL struct of scalars, a number as
   * f32 and a choice as the u32 index of the chosen word, each four bytes and
   * four-aligned, the struct's size rounded to sixteen as a uniform buffer needs;
   * packUniforms writes a line's values into that layout, a word the line leaves
   * out taking its default. wgslStruct writes the struct's WGSL declaration, so
   * the shader and the buffer are made from one table.
   *
   * columnsToGpu widens the columns a shader needs into one u32 array of fixed
   * rows (kind, glyph, parent, depth, size, start, end, word: eight u32, thirty-two
   * bytes), the form a WGSL storage buffer of array<Row> reads; kind and glyph are
   * stored narrower on the CPU (u8, u16) and WGSL storage has no such types.
   * Bands stay their own array: a band is one dispatch, deepest first.
   *
   * A value inside a settings line's brackets is read from its text, not from
   * the lexer's tokens, so %offset[-0.5] keeps its sign here even though the
   * lexer drops a minus before a number elsewhere (the open minus-sign question
   * in syntax-hardware-alignment).
   *
   * Experimental (spw.gpu-pack/1).
   */
  import type { ParseColumns } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  import type { SettingsLine, SettingsVocabulary } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/settings-line";
  export const GPU_PACK_SCHEMA: "spw.gpu-pack/1";
  export interface UniformField {
      word: string;
      type: 'f32' | 'u32';
      /** Byte offset in the struct. */
      offset: number;
      /** The value used when a line leaves the word out. */
      fallback: number;
  }
  export interface UniformLayout {
      fields: UniformField[];
      /** Bytes, rounded up to a multiple of sixteen. */
      size: number;
  }
  /**
   * Lay a vocabulary out as uniform scalars, in the vocabulary's order. Text words
   * are left out, since a shader has nowhere to put them. defaults gives a word's
   * value when a line leaves it out: a number, or a choice's word; otherwise a
   * number takes the low end of its range and a choice its first word.
   */
  export function uniformLayout(vocabulary: SettingsVocabulary, defaults?: Readonly<Record<string, number | string>>): UniformLayout;
  /** The struct's WGSL declaration, members in buffer order. */
  export function wgslStruct(name: string, layout: UniformLayout): string;
  /** A line's values written into the layout; a word the line leaves out, or could not use, takes its fallback. */
  export function packUniforms(line: Pick<SettingsLine, 'values'>, layout: UniformLayout, vocabulary: SettingsVocabulary): ArrayBuffer;
  /** The u32 words of one row, in order. */
  export const GPU_ROW_FIELDS: readonly [
      "kind",
      "glyph",
      "parent",
      "depth",
      "size",
      "start",
      "end",
      "word"
  ];
  export const GPU_ROW_WORDS: 8;
  /** WGSL for one row; parent is i32 so the root's -1 survives. */
  export const WGSL_ROW = "struct Row {\n  kind: u32,\n  glyph: u32,\n  parent: i32,\n  depth: u32,\n  size: u32,\n  start: u32,\n  end: u32,\n  word: u32,\n}";
  export interface GpuColumns {
      schema: typeof GPU_PACK_SCHEMA;
      /** nodes × GPU_ROW_WORDS u32, row-major; parent is stored as its i32 bits. */
      rows: Uint32Array;
      nodes: number;
      maxDepth: number;
      /** The deepest-first band schedule: order[offsets[k] … offsets[k + 1]) is band k. */
      bandOrder: Uint32Array;
      bandOffsets: Uint32Array;
      /** Source length, for a shader that places rows by offset. */
      length: number;
      kinds: readonly string[];
      glyphs: readonly string[];
  }
  /** Parse columns widened into fixed u32 rows for a storage buffer. */
  export function columnsToGpu(tree: ParseColumns, length: number): GpuColumns;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/likeness" {
  /**
   * Likeness — what a subtree is the same as, at a chosen rung of a ladder.
   *
   * Two forms can be alike in more or less: in content (the same words built the
   * same way), in shape (the same build with the words erased), in skeleton (the
   * same containers, everything else erased: nest-path.ts), or in census (the
   * same counts, order erased too: fingerprint.ts). Each rung keeps less than
   * the one before, so forms alike at one rung are alike at every rung below it.
   * This repo already reads a surface at the coarser rungs one tool at a time;
   * here the finer two are computed for every subtree at once, as bottom-up
   * passes over the parse columns, so a shader could run them band by band.
   *
   * A key is the first 32 bits of SHA-256 (content-hash.ts, the one hash home),
   * so equal keys nominate and do not prove: a reader that groups by a key
   * compares the columns before it calls two subtrees alike (rhymes.ts does).
   *
   * @see packages/spw-seed/src/experimental/columns/parse-columns.ts
   * @see packages/spw-seed/src/canonical/nest-path.ts — the skeleton rung
   * @see packages/spw-seed/src/canonical/fingerprint.ts — the census rung
   */
  import { type ParseColumns } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  /** Rungs computed per subtree here, finest first; skeleton and census are read by their own tools. (Rung, not grain: a grain is what a step moves by, wonder_trial_grain.) */
  export const LIKENESS_RUNGS: readonly [
      "content",
      "shape"
  ];
  export type LikenessRung = (typeof LIKENESS_RUNGS)[number];
  /** One key per row: two rows with equal keys head subtrees alike at the rung (unless 32 bits collide). */
  export function likeness(tree: ParseColumns, rung: LikenessRung): Uint32Array;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns" {
  /**
   * Parse columns — the parse tree laid out as columns of plain data, one row per node.
   *
   * Not a new product: the same tree the parser returns, in a layout a second
   * renderer (a canvas, a worker, a shader) can read without the parser. Every
   * column is a typed array, so the columns move to a worker or into a GPU buffer
   * whole, and the kind and glyph tables ride with them, so a reader can name
   * what it holds. Which columns to carry is on trial (interpretation-trials,
   * wonder_trial_columns, asking what a second renderer needs from a frame of
   * plain data); the schema is versioned so a reader can refuse one it does not
   * know. Products that count the tree (the fingerprint's kinds, geometry
   * bytecode's operators) are histograms of these columns.
   *
   * Rows are in preorder by source position. size[i] counts row i and every row
   * under it, so a subtree is the contiguous range [i, i + size[i]) and the
   * children of i are found by stepping c = i + 1, then c += size[c]. The band
   * schedule lists rows deepest first, one band per depth: a bottom-up pass runs
   * one band at a time, and every row in a band reads only rows already done, so
   * a band is one parallel dispatch (reduceUp).
   *
   * A row's word is what it names (an identifier, a literal, a label, a particle's
   * name, a prose chunk) and its glyph is the structure it writes (an operator
   * sigil, a connector, a separator, a particle's aim), as nest-path names a
   * container's punctuation its glyph; mark stays the name of a # mark. The word
   * column holds the first 32 bits of the word's SHA-256 (content-hash.ts, the
   * one hash home), the same unit slot-hash maps to a position and a hue. Offsets
   * index the source as JavaScript strings do, in UTF-16 code units.
   *
   * The columns see what the tree keeps: an expression's connectors, the
   * separators between a sequence's steps or a [ ] frame's items, and a trailing
   * separator, so #[a ; b], #[a, b], #[a b] and #[a, b,] are told apart.
   *
   * @see packages/spw-seed/src/canonical/fingerprint.ts — the node count the rows must equal
   * @see packages/spw-seed/src/canonical/slot-hash.ts — the per-line unit the word column shares
   * @see packages/spw-seed/src/experimental/columns/likeness.ts — identities of a subtree at each rung
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export const PARSE_COLUMNS_SCHEMA: "spw.parse-columns/1";
  /** Fixed kind codes; 0 is a node kind this table does not know. */
  export const COLUMN_KINDS: readonly [
      "",
      "Seed",
      "Expression",
      "Binding",
      "Bullet",
      "PathRef",
      "Operation",
      "Capsule",
      "Stream",
      "NRange",
      "Scope",
      "Frame",
      "Body",
      "Sequence",
      "ModifierChain",
      "Reference",
      "Literal",
      "Identifier",
      "Annotation",
      "Particle",
      "Condition",
      "Parameter",
      "Comment",
      "Prose",
      "ProseChunk",
      "Match",
      "MatchArm",
      "Wildcard",
      "Spread"
  ];
  /** Rows deepest first; band k is order[offsets[k] .. offsets[k + 1]), all at depth maxDepth - k. */
  export interface ColumnBands {
      order: Uint32Array;
      offsets: Uint32Array;
  }
  export interface ColumnsReceipt {
      success: boolean;
      complete: boolean;
      proseFallback: boolean;
      /** Rows whose kind is not in COLUMN_KINDS. */
      unknownKinds: number;
      /** Nodes reached from more than one parent, given a row once per parent as the walk reaches them. */
      repeatedNodes: number;
  }
  export interface ParseColumns {
      schema: typeof PARSE_COLUMNS_SCHEMA;
      /** How many nodes, so how many rows; a row is a table row here, not a line on screen. */
      nodes: number;
      maxDepth: number;
      kinds: readonly string[];
      /** Written structure, interned per surface; 0 is none. */
      glyphs: string[];
      kind: Uint8Array;
      glyph: Uint16Array;
      parent: Int32Array;
      depth: Uint16Array;
      size: Uint32Array;
      start: Uint32Array;
      end: Uint32Array;
      /** First 32 bits of the SHA-256 of the row's own word; 0 is no word. */
      word: Uint32Array;
      /** Where the row's own word is written; equal to each other when it has none. */
      wordStart: Uint32Array;
      wordEnd: Uint32Array;
      bands: ColumnBands;
      receipt: ColumnsReceipt;
  }
  /** The first 32 bits of a text's SHA-256, as an unsigned integer; 0 for no text. */
  export function wordUnit(text: string): number;
  /** Lay a parsed tree out in columns. */
  export function columnsOfAst(ast: ASTNode, receipt: Omit<ColumnsReceipt, 'unknownKinds' | 'repeatedNodes'>): ParseColumns;
  /** Parse a surface into columns, or null when the parser returns no tree. A path lets the parser pick the surface's profile, as the CLI's reads do. */
  export function parseColumns(source: string, options?: {
      path?: string;
  }): ParseColumns | null;
  /** The rows directly under a row, in source order. */
  export function childRows(tree: ParseColumns, row: number): number[];
  /**
   * A bottom-up pass in band order: `visit` sees a row and its children's values,
   * already computed. Rows within a band never read each other, so `bandOrder`
   * may visit a band's rows in any order and the result is the same; a test holds
   * the reducer to that.
   */
  export function reduceUp(tree: ParseColumns, visit: (row: number, children: number[]) => number, bandOrder?: (band: Uint32Array) => Iterable<number>): Uint32Array;
  /** The columns as plain JSON arrays, for a reader in another host. */
  export interface ParseColumnsJson {
      schema: typeof PARSE_COLUMNS_SCHEMA;
      nodes: number;
      maxDepth: number;
      kinds: string[];
      glyphs: string[];
      columns: Record<ColumnName, number[]>;
      bands: {
          order: number[];
          offsets: number[];
      };
      receipt: ColumnsReceipt;
  }
  export const COLUMN_NAMES: readonly [
      "kind",
      "glyph",
      "parent",
      "depth",
      "size",
      "start",
      "end",
      "word",
      "wordStart",
      "wordEnd"
  ];
  export type ColumnName = typeof COLUMN_NAMES[number];
  export function columnsToJson(tree: ParseColumns): ParseColumnsJson;
  export function columnsFromJson(json: ParseColumnsJson): ParseColumns;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/readings" {
  /**
   * Line readings — what the parser makes of each line, kept as a fingerprint
   * a later parser build can be checked against.
   *
   * A grammar change can change how existing lines read without raising an
   * error. A snapshot of every line's reading, taken before the change and
   * checked after it, lists the lines whose reading moved, whether the change
   * was a fix or a regression (reading-drift plan).
   *
   * A node's reading is local: what it is (its kind and the structure it writes,
   * such as an operator's sigil or a particle's aim), the words it names, what
   * it sits in (its parent's kind, structure and words) and what it follows (the
   * sibling before it). A line's reading is the readings of the nodes that start
   * on it, in order. Keeping it local means a change deep in a body is reported
   * on the line where it happened, not on every line that encloses it; a node
   * that moves to another parent changes its own line, and the line of the node
   * that followed it.
   *
   * What separates a frame's items or a sequence's steps is left out: the tree
   * records it, but it changes how a line is spelled, not what its items are or
   * how they nest. Positions are left out too, so reindenting a line keeps its
   * reading; comments are not nodes. The text hash beside the readings says
   * whether two snapshots read the same text: if the text changed, the lines are
   * not compared, since a difference would mix the edit with the grammar.
   *
   * Built on the parse columns in experimental/, so the gate rests on that
   * layout until the columns leave experimental.
   */
  import { type ParseColumns } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  export const READINGS_SCHEMA: "spw.readings/1";
  export interface SurfaceReadings {
      /** SHA-256 of the whole text (16 hex), so a check can tell an edit from drift. */
      text: string;
      complete: boolean;
      proseFallback: boolean;
      /** One-based line → the reading of the nodes that start on it (8 hex); lines where nothing starts are absent. */
      lines: Record<string, string>;
  }
  export interface ReadingsSnapshot {
      schema: typeof READINGS_SCHEMA;
      /** What took it: a parser build, a commit, a release name. Free text, never a path. */
      parser?: string;
      /** Surface key (a path relative to the corpus) → its readings. */
      surfaces: Record<string, SurfaceReadings>;
  }
  export type DriftStatus = 'same' | 'drift' | 'text_changed' | 'new' | 'gone';
  export interface SurfaceDrift {
      file: string;
      status: DriftStatus;
      /** Lines whose reading changed, appeared or went (drift only). */
      lines: number[];
  }
  /** One row's local reading: what it is, what it sits in, and what it follows. */
  export function nodeReading(tree: ParseColumns, row: number): string;
  /** Every line's reading, from columns any parser build laid out, and the text they came from. */
  export function readingsOfColumns(tree: ParseColumns, source: string): SurfaceReadings;
  /** Every line's reading under this build's parser, or null when it returns no tree; a path picks the surface's profile. */
  export function readingsOf(source: string, options?: {
      path?: string;
  }): SurfaceReadings | null;
  /** The lines whose reading differs between two readings of the same text. */
  export function driftedLines(before: SurfaceReadings, after: SurfaceReadings): number[];
  /** Each surface in either snapshot, said as same, drift (with its lines), text changed, new or gone. */
  export function compareReadings(before: Record<string, SurfaceReadings>, after: Record<string, SurfaceReadings>): SurfaceDrift[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/rhymes" {
  /**
   * Rhymes and refrains — the shapes a corpus writes more than once.
   *
   * Two subtrees rhyme when they are alike in shape (kinds and glyphs, words
   * out: likeness.ts) and not in content; they are a refrain when they are alike
   * in content too. A rhyme implies
   * a template: the first instance with every word that varies across instances
   * written as _ and its comments left out, and at each hole the words the
   * corpus filled it with. Only the largest repeat is reported: a repeat inside
   * a reported instance is the same repeat again.
   *
   * Hashes nominate and equality decides: rows grouped by their 32-bit shape are
   * compared column by column before they count as one shape, so a collision
   * never merges two shapes; a hole is a row whose word column differs.
   *
   * @see packages/spw-seed/src/experimental/columns/likeness.ts — the shape and content rungs
   * @see packages/spw-seed/src/experimental/columns/parse-columns.ts
   */
  import type { ParseColumns } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  export interface RhymeSurface {
      file: string;
      source: string;
      columns: ParseColumns;
  }
  export interface RhymeInstance {
      file: string;
      row: number;
      /** 1-based line of the instance's first character. */
      line: number;
      start: number;
      end: number;
  }
  export interface RhymeHole {
      /** Row offset inside the shape (0 is its head). */
      offset: number;
      kind: string;
      /** Distinct words written at this hole, first seen first, up to the fillers limit. */
      fillers: string[];
      distinct: number;
  }
  export interface Rhyme {
      kind: 'rhyme' | 'refrain';
      shape: string;
      head: string;
      /** Nodes in the shape. */
      nodes: number;
      instances: RhymeInstance[];
      files: number;
      /** The first instance as written, with each hole as _. */
      template: string;
      holes: RhymeHole[];
  }
  export interface RhymeOptions {
      /** Smallest shape counted, in nodes (default 6). */
      minRows?: number;
      /** Fillers kept per hole (default 4). */
      fillers?: number;
      /** Keep only shapes that open with an operation writing this sigil (? for wonders). */
      sigil?: string;
  }
  /** The largest repeated shapes across surfaces, heaviest (nodes × instances) first. */
  export function findRhymes(surfaces: RhymeSurface[], options?: RhymeOptions): Rhyme[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/shape-match" {
  /**
   * Shape match — find every place a corpus writes a form, given by example.
   *
   * The example is Spw with holes. A lone _ stands for any one subtree, and ...
   * stands for any number of further siblings (zero included), so
   *
   *   ~garden[_]{_, ...}
   *
   * finds every ~garden operation with one mode item and a body whose first part
   * is anything. An example of several lines (or several forms set side by side)
   * matches a run of neighbours in a body or a file:
   *
   *   ~#asked: _
   *   ~#readings: _
   *
   * The example is read inside a body, so it parses the way the same text does
   * inside a card; at the top of a file the parser lifts some marks out of the
   * line they are written on, and an example read there would not match itself
   * written one level down. Everything else in the example must be written the same way:
   * the same node kinds, the same glyphs (operators, separators), the same words.
   * Each match gives the span it covers and, at each hole, the text that filled
   * it: the paradigm of the slot (as findRhymes gives the fillers of a rhyme's
   * holes, the other way round: rhymes finds templates, this finds instances of
   * one the writer names). A filler is the written text with the space around it
   * trimmed.
   *
   * The match runs on parse columns, not on the tree. Rows are in preorder and a
   * subtree is the contiguous range [i, i + size[i]), so a hole skips a whole
   * candidate subtree in one step and a child is found by c += size[c]. The
   * candidates are the rows whose kind, glyph and word equal the example root's,
   * found by one scan of three typed columns; a file whose columns come from a
   * cache is matched without being parsed.
   *
   * Experimental (spw.shape-match/1). What a hole may stand for (a word only, a
   * whole expression, a run of siblings) is the reading tested here, not a
   * decision.
   */
  import { type ParseColumns } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  export const SHAPE_MATCH_SCHEMA: "spw.shape-match/1";
  type HoleKind = 'one' | 'rest';
  export interface ShapePattern {
      schema: typeof SHAPE_MATCH_SCHEMA;
      source: string;
      tree: ParseColumns;
      /** The rows the example is made of, in order: one for a single form, several for a run of neighbours. */
      items: number[];
      /** The single form's row, below the wrappers a body puts around it; -1 for a run. */
      root: number;
      /** Rows that are holes, in preorder, with what each stands for. */
      holes: Array<{
          row: number;
          kind: HoleKind;
      }>;
  }
  export interface ShapeMatch {
      /** The row the match is rooted at in the matched tree. */
      row: number;
      start: number;
      end: number;
      /** The text that filled each hole, in the example's order; a rest hole that took nothing is ''. */
      fillers: string[];
  }
  export interface ShapeSurface {
      uri: string;
      text: string;
      /** Columns already built for the text (from a cache); built here when absent. */
      tree?: ParseColumns | null;
  }
  export interface ShapeHit extends ShapeMatch {
      uri: string;
      /** One-based line and column of the match's start. */
      line: number;
      column: number;
      /** The matched text, cut to its first line. */
      head: string;
  }
  export type ShapePatternProblem = 'unparsed' | 'empty' | 'only_a_hole' | 'rest_not_last';
  /** Read an example. Returns the pattern, or why it cannot be one. */
  export function compileShape(example: string): ShapePattern | {
      problem: ShapePatternProblem;
  };
  export function isShapePattern(value: ShapePattern | {
      problem: ShapePatternProblem;
  }): value is ShapePattern;
  /** For a word with holes in it, a regular expression that captures what fills each; null for a plain word. */
  export function wordHolePattern(word: string): RegExp | null;
  /** Match a single-form example at one row of a tree. Returns the match, or null. */
  export function matchShapeAt(pattern: ShapePattern, tree: ParseColumns, text: string, row: number): ShapeMatch | null;
  /** Every match of the example in one tree, in source order. With outermost (the default), a match inside another is left out. */
  export function matchShape(pattern: ShapePattern, tree: ParseColumns, text: string, options?: {
      outermost?: boolean;
  }): ShapeMatch[];
  /** Every match of the example across surfaces, with where each starts. */
  export function findShape(pattern: ShapePattern, surfaces: ShapeSurface[], options?: {
      outermost?: boolean;
      limit?: number;
  }): ShapeHit[];
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/commit-lines" {
  /**
   * A plan's commit lines, read and written as text: the place a Spw file meets
   * version control.
   *
   *   ^["commits"]{
   *    ~[vcs_settings]: "#[workspace] — … gains ^[vcs] …"        planned
   *    .[vcs_adapter](f53aaa1c): "^seed[cli,…] — resolve …"       landed
   *   }
   *
   * The label is the change's identity and survives any rewrite; the id in the
   * scene is the commit's content identity and does not (an amend or a rebase
   * makes a new one). Landing a line binds the label to an id and replaces the
   * planned description with the subject as committed, which is what a reader
   * of the plan wants to find again in the log.
   *
   * Nothing here asks a version-control system: a caller finds the commit (HEAD,
   * or one whose message names the label) and this writes the line.
   *
   * Experimental (spw.commit-lines/1).
   */
  import { type RevisionIdForm } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/commit-ref";
  export const COMMIT_LINES_SCHEMA: "spw.commit-lines/1";
  export interface CommitLine {
      state: 'planned' | 'landed';
      label: string;
      /** The landed commit's id as written; null while planned. */
      id: string | null;
      /** The description or subject, unquoted. */
      subject: string;
      /** Zero-based line number. */
      line: number;
      indent: string;
      /** Whether the line sits in a ^["commits"]{ … } block. */
      inCommitsBlock: boolean;
  }
  /** A subject as a Spw string: backslashes and double quotes escaped, as landed lines write them. */
  export const quoteSubject: (subject: string) => string;
  /** Every planned or landed commit line in a text, with whether it sits in a commits block. */
  export function readCommitLines(text: string): CommitLine[];
  /**
   * Whether a zero-based line sits inside a ^["commits"]{ … } block, by the same
   * rule readCommitLines uses. For a line being edited, which may not read as a
   * commit line yet.
   */
  export function inCommitsBlockAt(text: string, line: number): boolean;
  /** The text of a commit line landed in `id` with the subject as committed. */
  export function landedLineText(line: Pick<CommitLine, 'indent' | 'label'>, id: string, subject: string, forms?: readonly RevisionIdForm[]): string;
  /** A text with one planned or landed line rewritten as landed; the text unchanged when the label has no line. */
  export function landCommit(text: string, label: string, id: string, subject: string, forms?: readonly RevisionIdForm[]): {
      text: string;
      line: number | null;
      was: CommitLine | null;
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/container-relations" {
  /**
   * The named brace containers of two regions, related by name and nesting: a
   * structural diff a host can print, say or sound. A container is named by its
   * explicit pair label or the name written before its open (address.ts
   * pairIdentifier); unnamed containers are counted, never matched.
   *
   *   readContainers    The named containers of one region, each with its path.
   *   relateContainers  Unique full paths match first ('shared'). A name left
   *                     unique on both sides changed parent ('moved') or kind
   *                     ('changed-kind'); a name on one side only was 'added' or
   *                     'removed'; repeated names with no unique correspondence
   *                     stay 'ambiguous'.
   *
   * Independent of text offsets and prose. Null relations when either region is
   * not a whole, noncrossing brace tree. Projections stay outside: spw delta
   * prints the relations, sound/region-resonance.ts sounds them. Browser-safe.
   */
  import { type BraceKind, type BracePair, type PairLabelScan } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  export type ContainerPath = ReadonlyArray<{
      kind: BraceKind;
      identifier: string | null;
  }>;
  export interface NamedContainer {
      identifier: string;
      kind: BraceKind;
      /** Structural address inside the region, outermost first, ending with this container. Null identifies an unnamed ancestor. */
      path: ContainerPath;
      pair: BracePair;
  }
  export interface ContainerReading<C extends NamedContainer = NamedContainer> {
      containers: C[];
      anonymous: number;
      unpaired: number;
      crossings: number;
  }
  export type ContainerRelation<C extends NamedContainer = NamedContainer> = {
      kind: 'shared' | 'moved' | 'changed-kind';
      before: C;
      after: C;
  } | {
      kind: 'removed';
      before: C;
  } | {
      kind: 'added';
      after: C;
  } | {
      kind: 'ambiguous';
      identifier: string;
      before: C[];
      after: C[];
  };
  /** Read one region's named containers once, for any number of comparisons. */
  export function readContainers(source: string, scan?: PairLabelScan): ContainerReading;
  /** Relate a reference region's named containers to a candidate's (see the module comment for the order of matching). */
  export function relateContainers<C extends NamedContainer>(reference: ContainerReading<C>, candidate: ContainerReading<C>): ContainerRelation<C>[] | null;
  /** A container's path written out: `{root › [marker › {task`, with … for an unnamed ancestor. */
  export function containerPathText(container: NamedContainer): string;
  /** One line for a relation, as spw delta and spw hear print it. */
  export function describeContainerRelation(relation: ContainerRelation): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/css-properties" {
  /**
   * A settings line written as CSS custom properties.
   *
   *   ^type{ %body[1rem] %scale[5/4] %h2[@body*@scale^2] %h1[@body*@scale^3] %beat[500ms] %measure[45..75ch] }
   *
   * becomes
   *
   *   --spw-body: 1rem;
   *   --spw-scale: 1.25;
   *   --spw-h2: calc(var(--spw-body) * 1.5625);
   *   --spw-h1: calc(var(--spw-body) * 1.953125);
   *   --spw-beat: 500ms;
   *   --spw-measure: clamp(45ch, 60ch, 75ch);
   *
   * A derived word stays a calc() over the property it names, so changing body in
   * the browser moves h1 and h2 with it; its factor is the number the derivation
   * resolved to. A range becomes clamp() with its midpoint between. A choice is
   * written as its word, a text as a quoted string, and a word the line could not
   * use is left out (its problem is on the line). Nothing here is checked by a
   * browser; the values are only as good as the line.
   *
   * Experimental (spw.css-properties/1).
   */
  import type { SettingsLine, SettingsVocabulary } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/settings-line";
  export const CSS_PROPERTIES_SCHEMA: "spw.css-properties/1";
  export interface CssPropertiesOptions {
      /** Prefix for every property name; default --spw-. */
      prefix?: string;
      /** Wrap the declarations in a rule for this selector. */
      selector?: string;
  }
  /** Each known word the line set, as one declaration, in the vocabulary's order. */
  export function cssDeclarations(line: SettingsLine, vocabulary: SettingsVocabulary, prefix?: string): Array<[
      string,
      string
  ]>;
  /** The declarations as CSS text, in a rule when a selector is given. */
  export function writeCssProperties(line: SettingsLine, vocabulary: SettingsVocabulary, options?: CssPropertiesOptions): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/form-inspection" {
  import { type ONFNode } from "spw-release:2026.12.27/workbench/spw-seed/src/normalize";
  import { projectONFForValue } from "spw-release:2026.12.27/workbench/spw-seed/src/normalize-construction";
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export type WordRole = 'label' | 'subject' | 'identifier';
  export type FormWord = {
      text: string;
      role: WordRole;
      span: Span;
  };
  export interface FormBinding {
      path: number[];
      sigil: string;
      span: Span;
      word?: FormWord;
  }
  export type FormInspection = {
      status: 'incomplete' | 'unmapped' | 'invalid-selector';
  } | Ambiguity | {
      status: 'read' | 'missing';
      quoted: boolean;
      form: ONFNode;
      source: Span;
      bindings: FormBinding[];
      selection?: {
          path: string;
          value?: unknown;
          span?: Span;
      };
      projection: ReturnType<typeof projectONFForValue>['receipt'];
  };
  type Ambiguity = {
      status: 'ambiguous';
      roots: Span[];
  };
  /**
   * Convert an unprojected ONFNode into a JSON-serializable quoted form record so runtime
   * `$[form]{…}` evaluation and `.` property access (`interpretSeed`) agree with `inspectForm`.
   */
  export function quoteFormONF(node: ONFNode): Record<string, unknown>;
  /**
   * Read one expression as written, or use `$[form]{...}` to quote one level.
   * `.[word]` / `.[name]` follows a word across fixity and operator chains.
   * `.[label]` and `.[subject]` test specific prefix/postfix roles.
   */
  export function inspectForm(source: string): FormInspection;
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/format-spw" {
  /** Normalize horizontal spacing inside pairs and around commas. Preserve
   * newlines, comments, literal contents and the adjacency of operator marks.
   * A host can also submit its own proposed layout for the same check. */
  export function formatSpw(source: string, proposal?: string): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/glyphs/classes" {
  /**
   * Glyph classes (docs/theory/spw/glyph-physics.spw ^["classes"]), read from
   * the tables the lexer and the line reader already keep: every class's glyphs
   * come from where a reader learns them, so a mark the lexer learns arrives here
   * with its class, or a test names it as unclassified.
   *
   *   matter    what acts grip: the hole _ and quoted text
   *   vacuum    the gap between anchors, in the lexer's four gap classes
   *   act       an operator of one glyph, gripping right
   *   join      two hands: connectors, separators, the couple <> and the arrow =>
   *   bound     a pair gripping inward: the four pair slots' braces
   *   particle  the # nucleus with an aim (#> #: #!) or the ~# stance
   *
   * One glyph may read in more than one class. Its position decides, and each
   * reading says which: `.` before a name is the ground act and between two parts
   * the tight join; `~ ^ & @` before a name are acts and between two lines name a
   * bond. Glyph physics' taste is the law kept here: an overloaded glyph is
   * learnable when class and position decide its role, so no glyph has two
   * readings at one position, and no glyph is folded into one class when its
   * readers give it two.
   *
   * Experimental (spw.glyph-classes/1): a reading of the tables, not parser law.
   */
  import { type GapClass } from "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps";
  export const GLYPH_CLASSES_SCHEMA: "spw.glyph-classes/1";
  export const GLYPH_CLASSES: readonly [
      "matter",
      "vacuum",
      "act",
      "join",
      "bound",
      "particle"
  ];
  export type GlyphClass = (typeof GLYPH_CLASSES)[number];
  /** Where a glyph stands, which is how it grips: right of it, both sides, inward as a pair, or nothing. */
  export const GLYPH_POSITIONS: readonly [
      "before",
      "between",
      "pair",
      "alone",
      "gap"
  ];
  export type GlyphPosition = (typeof GLYPH_POSITIONS)[number];
  /** The table a reading was taken from. */
  export type GlyphSource = 'lexer.operators' | 'lexer.connectors' | 'lexer.extra_connectors' | 'lexer.arrow' | 'lexer.quotes' | 'lexer.hole' | 'lexer.particles' | 'lexer.stance' | 'lexer.gaps' | 'line.separators' | 'line.bonds' | 'line.pairs';
  export interface GlyphReading {
      /** As written; a vacuum reading's glyph is the least text of its gap class ('' for tight). */
      glyph: string;
      class: GlyphClass;
      position: GlyphPosition;
      /** The name a reader says it by, where a table names it. */
      name?: string;
      from: GlyphSource;
  }
  /** The text of each vacuum class at its least: no gap, a space, a newline, a blank line. */
  export const VACUUM_TEXT: Readonly<Record<GapClass, string>>;
  /** Marks the lexer reads as one token that glyph physics gives no class yet, and why each is left so. */
  export const UNCLASSIFIED: Readonly<Record<string, string>>;
  /** Every reading the tables give, matter first, then vacuum, acts, joins, bounds and particles. */
  export const GLYPH_TABLE: readonly GlyphReading[];
  /** Every reading of one glyph, one per position. */
  export function glyphReadings(glyph: string): GlyphReading[];
  /** The class a glyph reads in where it stands, if the tables give it one there. */
  export function glyphClassAt(glyph: string, position: GlyphPosition): GlyphClass | undefined;
  /** The distinct glyphs of a class, in table order. */
  export function glyphsOfClass(cls: GlyphClass): string[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/glyphs/senses" {
  /**
   * What each reader perceives of each glyph reading, measured on the readers as
   * they are. Glyph physics claims synesthesia holds when each glyph class keeps
   * one percept in every sense (docs/theory/spw/glyph-physics.spw ^["senses"]);
   * this census checks it against the readers, so a reader that drops a class
   * shows up as an empty cell rather than a claim.
   *
   * Each reading is placed in a probe line (a join between two parts of a body, a
   * bound around a word, an act before a name, a gap after an open brace) and
   * read by each reader, each standing for someone:
   *
   *   token  a machine: the lexer token holding the glyph, and whether the token
   *          is the glyph whole; a vacuum reading gives its gap class
   *   heard  a listener through a screen reader: how spokenLine says it, by name,
   *          as part of a word (folded into matter), as unread, or not at all
   *   clicks a listener of the pair voice: the clicks the glyph sounds
   *   rest   the same listener under =rests[gaps]: the rest a vacuum reading
   *          leaves before the next brace
   *   diff   a reviewer reading git's word diff: whether the glyph stays one word
   *
   * The census is a picture of today's readers, not a target: a test pins it, so
   * a change to any reader shows up there as a changed line.
   */
  import type { GapClass } from "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps";
  import { type GlyphClass, type GlyphReading } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/glyphs/classes";
  export const GLYPH_SENSES_SCHEMA: "spw.glyph-senses/1";
  /**
   * How speech carries a glyph: by its own name, by a name that is not the table's
   * (misnamed), folded into a word (as matter), as unread text, or not at all.
   */
  export type Heard = 'named' | 'misnamed' | 'as_matter' | 'unread' | 'silent';
  export interface GlyphPercept {
      reading: GlyphReading;
      probe: string;
      /** Where the glyph stands in the probe. */
      at: number;
      /** The lexer's token type at the glyph, or a vacuum reading's gap class. */
      token: string | null;
      /** Whether that token is the glyph and nothing more. */
      whole: boolean;
      heard: Heard;
      /** What speech said there, if anything. */
      says: string | null;
      clicks: number;
      rest: GapClass | null;
      /** Whether git's word diff keeps the glyph as one word; null for vacuum. */
      diff: boolean | null;
  }
  /** A line that holds the reading where it reads as itself, and where in the line it stands. */
  export function probeFor(reading: GlyphReading): {
      probe: string;
      at: number;
  };
  /** How every reader perceives one reading. */
  export function perceive(reading: GlyphReading): GlyphPercept;
  /** The census: every reading in the glyph table, perceived by every reader. */
  export function glyphSenses(): GlyphPercept[];
  export interface SenseCoverage {
      class: GlyphClass;
      readings: number;
      /** Readings the lexer reads as a token of their own. */
      token: number;
      /** Readings speech says by a name of their own. */
      named: number;
      /** Readings that sound in the pair voice, as a click or a rest. */
      sounded: number;
      /** Readings git's word diff keeps whole (vacuum excluded). */
      diff: number;
  }
  /** Per class, how many of its readings each sense carries: where synesthesia holds, and where a sense drops a class. */
  export function senseCoverage(percepts?: readonly GlyphPercept[]): SenseCoverage[];
  /** One line per percept, for a table a person reads and a test pins. */
  export function perceptLine(p: GlyphPercept): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/index" {
  export type { ExpRuntimeHook, ExpStatus, SyntaxCatalogEntry, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/syntax-catalog";
  export { SYNTAX_CATALOG, getSyntaxCatalogEntry, listSyntaxCatalog, formatCatalogEntryMarkdown, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/syntax-catalog";
  export type { ScannedExpRef, ExperimentalScan } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/scan-refs";
  export { scanExperimentalRefs, resolveCitedCatalogEntries } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/scan-refs";
  export type { ColumnBands, ColumnName, ColumnsReceipt, ParseColumns, ParseColumnsJson, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  export { COLUMN_KINDS, COLUMN_NAMES, PARSE_COLUMNS_SCHEMA, childRows, columnsFromJson, columnsOfAst, columnsToJson, parseColumns, reduceUp, wordUnit, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  export type { LikenessRung } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/likeness";
  export { LIKENESS_RUNGS, likeness } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/likeness";
  export type { RhymeSurface, Rhyme, RhymeHole, RhymeInstance, RhymeOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/rhymes";
  export { findRhymes } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/rhymes";
  export type { SurfaceReadings, ReadingsSnapshot, DriftStatus, SurfaceDrift } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/readings";
  export { READINGS_SCHEMA, compareReadings, driftedLines, nodeReading, readingsOf, readingsOfColumns } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/readings";
  export type { BraceEdge, BraceEvent, BraceKind, BracePair, PairCloseSpelling, PairLabelOptions, PairLabelScan, PairScanDirection, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  export { BRACE_CLOSE, PAIR_LABELS_SCHEMA, braceEdges, mirrorPairLabel, pairLabelsAround, scanBraceEdges, scanPairLabels, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  export type { SpokenClause, SpokenLine, SpokenNames, SpokenOptions, SpokenRole } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/spoken";
  export { SPOKEN_NAMES, SPOKEN_NAMES_SITE, SPOKEN_SCHEMA, spokenLine, unsaid } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/spoken";
  export type { KeyAffinity, Reactant, ReactantAtom, ReactantCounts, ReactantKind, ReactantPocket, ReactantRole, ReactantSlots, ReactantVerdict } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/reactant";
  export { REACTANT_SCHEMA, keyAffinity, readReactant } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/reactant";
  export type { Bond as PivotBond, Fragment as PivotFragment, Pivot, PivotKind, PivotNames, PivotOptions, PivotReadBack } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pivots";
  export { ACT_MARKS, PIVOTS_SCHEMA, PIVOT_NAMES, pivotReadCounts, pivotsOf, readFragments, splitMarks } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pivots";
  export type { PairClick, PairSound, PairSoundSettings, RenderOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound";
  export { OVERTONES, PAIR_SOUND, PAIR_SOUND_SCHEMA, labelTimbre, pairSound, renderClick, renderPairSound, renderPhrase, wavBytes, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound";
  export type { EarconProblem, EarconReading, EarconWord, PairMove } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/earcons";
  export { EARCON_WORDS, EARCONS_SCHEMA, pairMoves, readEarcons, writeEarcons } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/earcons";
  export { REST_SCALE, restsBetween, withRests } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/rests";
  export type { GlyphClass, GlyphPosition, GlyphReading, GlyphSource } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/glyphs/classes";
  export { GLYPH_CLASSES, GLYPH_CLASSES_SCHEMA, GLYPH_POSITIONS, GLYPH_TABLE, UNCLASSIFIED, VACUUM_TEXT, glyphClassAt, glyphReadings, glyphsOfClass } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/glyphs/classes";
  export type { GlyphPercept, Heard, SenseCoverage } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/glyphs/senses";
  export { GLYPH_SENSES_SCHEMA, glyphSenses, perceive, perceptLine, probeFor, senseCoverage } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/glyphs/senses";
  export type { ModalEvent, Texture } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/modal-sound";
  export { MODAL_LEVEL_DB, PHRASE_LADDER, TEXTURES, labelPhrase, modalEvents, renderModalClick } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/modal-sound";
  export type { ExcitationKind, WayfindEvent, WayfindKind, WayfindTexture } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/wayfind-sound";
  export { WAYFIND_LADDER, WAYFIND_TEXTURES, mediumCutoff, renderWayfindClick, spanEchoLag, wayfindEvents, wayfindLabelPhrase, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/wayfind-sound";
  export type { AddressSegment, SurfaceAddress } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/address";
  export { ADDRESS_SCHEMA, addressAt, pairIdentifier, resolvePairName } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/address";
  export type { CompiledPart, CompiledPartFor, PartKind, PartMode, PartPhase, PartReading, PartRef, PartReference, PartScene, PartSelector, PartTable, PartTableOptions, PartValue, SelectorReading, WrittenReference, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/partial-compile";
  export { PARTIAL_COMPILE_SCHEMA, PART_PHASES, PART_READINGS, compileParts, parsePartSelector, partSelector, partTable } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/partial-compile";
  export { writePartValue } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-reading";
  export { formatPartCard } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-card";
  export type { ContainerPath, ContainerReading, ContainerRelation, NamedContainer } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/container-relations";
  export { containerPathText, describeContainerRelation, readContainers, relateContainers } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/container-relations";
  export type { CaretWalkStep, SaidWithClickItem, SaidWithClicks } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/wayfind";
  export { SAID_WITH_CLICKS_SCHEMA, caretWalkCues, saidWithClicks } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/wayfind";
  export { compareResonanceRegions, readResonanceRegion, regionResonance, resonanceClicks } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/region-resonance";
  export type { RegionContainer, RegionResonance, ResonanceRegion, ResonanceRelation } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/region-resonance";
  export type { ModalScaleName } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/musical-sound";
  export { MODAL_SCALES, MUSICAL_SOUND_SCHEMA } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/musical-sound";
  export type { ApupaComparison, ApupaZone, CallNumberStamp } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/call-numbers";
  export { callNumberStamp, compareCallNumbers, renderCallNumberStamp } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/call-numbers";
  export type { SeamRenderOptions, SeamVoiceNote } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/seam-cantus";
  export { renderSeamAndCantus, seamAndCantusNotes } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/seam-cantus";
  export type { ClozePalace, PalacePeg, SolfegeSyllable } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/solfege-palace";
  export { clozePalace, renderClozePalaceAudio, renderSolfegeAudio, spwSolfege } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/solfege-palace";
  export type { ShapeHit, ShapeMatch, ShapePattern, ShapePatternProblem, ShapeSurface } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/shape-match";
  export { SHAPE_MATCH_SCHEMA, compileShape, findShape, isShapePattern, matchShape, matchShapeAt, wordHolePattern } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/shape-match";
  export { COLUMNS_BYTES_SCHEMA, columnsFromBytes, columnsToBytes } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/columns-bytes";
  export type { EditSpan, PairLabelAction, PairLabelEdits, TextEdit } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/structural-edit";
  export { STRUCTURAL_EDIT_SCHEMA, applyTextEdits, pairLabelEdits, selectionSpans } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/structural-edit";
  export type { SettingsLine, SettingsProblem, SettingsProblemKind, SettingsTerm, SettingsVocabulary, SettingWord } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/settings-line";
  export { SETTINGS_LINE_SCHEMA, readSettingsLine, readSettingsTerms, writeSettingsLine } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/settings-line";
  export type { GpuColumns, UniformField, UniformLayout } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/gpu-pack";
  export { GPU_PACK_SCHEMA, GPU_ROW_FIELDS, GPU_ROW_WORDS, WGSL_ROW, columnsToGpu, packUniforms, uniformLayout, wgslStruct } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/gpu-pack";
  export type { NumberForm, NumberProblem } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/number-form";
  export { NUMBER_FORM_SCHEMA, isNumberForm, readNumberForm } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/number-form";
  export type { CommitLine } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/commit-lines";
  export { COMMIT_LINES_SCHEMA, inCommitsBlockAt, landCommit, landedLineText, quoteSubject, readCommitLines } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/commit-lines";
  export { settingNumber } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/settings-line";
  /** Measures of rendered samples (power at a frequency, band share, RMS, onset, spectra), under one name. */
  export * as soundMeasures from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/measure";
  /** The hash and the level every voice shares, with each material's headroom. */
  export { FNV_BASIS, PEAK_CEILING, fnv1a, levelRms, mixedFnv1a } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/signal";
  export type { Derivation, Dimension, Quantity, QuantityProblem } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/quantity";
  export { QUANTITY_SCHEMA, UNITS, cssNumber, derivationFactor, readDerivation, readQuantity } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/quantity";
  export type { CssPropertiesOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/css-properties";
  export { CSS_PROPERTIES_SCHEMA, cssDeclarations, writeCssProperties } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/css-properties";
  /** Dimensional analysis: rationals, SI dimensions and units, quantity sheets written in Spw, π groups and natural units. */
  export type { BaseQuantity, Dimension as PhysicalDimension, Quantity as PhysicalQuantity } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/dimension";
  export { BASE as PHYSICAL_BASE, UNITS as PHYSICAL_UNITS, dimension as physicalDimension, formatDimension, isDimensionless, sameDimension, unit as physicalUnit } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/dimension";
  export type { QuantitySheet, SheetProblem, SheetProblemKind } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/sheet";
  export { QUANTITY_SHEET_SCHEMA, evaluate as evaluateQuantity, formatUncertain, inUnit, readQuantitySheet, uncertainty } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/sheet";
  export type { NaturalReading, PiGroup } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/analysis";
  export { inNaturalUnits, piGroups } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/analysis";
  export { SI_CONSTANTS } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/constants";
  export type { Rational } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/rational";
  export { nullSpace, parseRational, rational, solve as solveRational } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/rational";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/number-form" {
  /**
   * A written number, read beside the parser: one place that says what a number
   * written in Spw text is, for every reader that takes a value from the text of a
   * term rather than from the lexer's tokens (settings lines, the ear line, a
   * declared measure).
   *
   * The lexer reads digits with a decimal part and splits the rest without a word:
   * 45ms is a number and a name, 1e3 is 1 and e3, a minus before a number is an
   * error and is lost. Changing that changes how lines read (the open questions in
   * syntax-hardware-alignment: minus_sign, unit_place, ratio_spelling), so the
   * lexer is left alone here. This reader takes the written run whole:
   *
   *   sign      +2, with a minus too (where a reader has the text, the sign is kept)
   *   decimal   12, 0.5, .5
   *   exponent  1e3, 6.02e23, 2.5e-4
   *   ratio     4/3, 1/12: two unsigned decimals, the second not zero
   *   percent   50%: a hundredth
   *   unit      45ms, 392hz, 2st: letters after the number, kept as written and
   *             never converted here; a reader that knows the unit converts it
   *   range     1..5, 0.2..0.8: two numbers, each read as above
   *   measured  9.810(20), 6.67430(15)e-11, 9.81 ± 0.02, 9.81+-0.02: a number with
   *             its standard uncertainty, in parentheses in the last digits as
   *             physics writes it, or after ± (or +-); a unit after it covers both
   *
   * It refuses, with a reason, what it cannot read whole: 0x1f (hex), 1_000 (a
   * joiner in digits), 1/0, 3:4, a word, two signs. Every form keeps the text it
   * was read from, so a reader can write a value back as it was written.
   *
   * scanNumber reads the unsigned core (decimal, uncertainty, exponent, ±) at a
   * place in longer text; readNumberForm and the quantity sheet's expressions both
   * read numbers through it, so a number reads the same in either.
   *
   * Experimental (spw.number-form/1).
   */
  export const NUMBER_FORM_SCHEMA: "spw.number-form/1";
  export interface NumberForm {
      kind: 'number' | 'ratio' | 'range';
      /** The value: the number, the ratio's quotient, or for a range its low end. */
      value: number;
      /** For a range, its high end. */
      high?: number;
      /** Letters written after the number (ms, hz, st), or '%' for a percent; '' for none. */
      unit: string;
      /** For a ratio, its two terms. */
      ratio?: [
          number,
          number
      ];
      /** For a measured number, its standard uncertainty, in the value's units (a percent's is a hundredth too). */
      uncertainty?: number;
      text: string;
  }
  export type NumberProblem = 'empty' | 'hex' | 'joined_digits' | 'zero_denominator' | 'not_a_number';
  export interface ScannedNumber {
      /** Where the number ends in the text scanned. */
      end: number;
      value: number;
      /** The standard uncertainty, when one is written. */
      uncertainty?: number;
  }
  /**
   * The unsigned number that starts at `at`, or null: 12, .5, 6.02e23, 6.67430(15)e-11 (the uncertainty is 15 in the
   * last written digits, 0.00015e-11), and 9.81 ± 0.02 or 9.81 +- 0.02. A sign is the caller's: an expression reads
   * it as an operator, a written value as part of the value.
   */
  export function scanNumber(text: string, at?: number): ScannedNumber | null;
  /** Read one written value; a form, or why it is not one. */
  export function readNumberForm(written: string): NumberForm | {
      problem: NumberProblem;
      text: string;
  };
  export function isNumberForm(value: NumberForm | {
      problem: NumberProblem;
      text: string;
  }): value is NumberForm;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels" {
  /**
   * Pair labels — a label written on a brace pair, read beside the parser.
   *
   * Seed has written this form since `desugar` (normalize.ts): `A{}` becomes
   * `{_A }_A`, and form geometry moves labels on and off a pair. Container
   * nodes reserve `openLabel` and `closeLabel`, and no grammar rule sets them:
   * the parser reads an open label as the body's first member and a label after
   * the close as a loose term. This pass reads the labels from the tokens the
   * lexer already makes and changes none of them, so every line parses as it
   * did.
   *
   * Two close spellings are read. The repeated close writes the label after the
   * brace, `}_A`, as desugar does. The mirrored close writes it reversed before
   * the brace, `A_}` for a one-letter label, `lebal_}` for `label`: read
   * leftward from its brace it spells what the open spells rightward, so a scan
   * that starts at the end of a text meets the same characters in the same
   * order as one that starts at the beginning.
   *
   * A label makes a class of its own. A brace pairs only with a brace of its
   * kind that carries the same label, and bare braces pair with bare braces;
   * within a class the pairing is ordinary bracket matching. Classes do not see
   * each other, so labeled pairs may overlap without nesting, `{_A {_B }_A }_B`,
   * which a mounted consumer's notes call load-bearing for selection spans.
   * Where two pairs cross is reported, since a tree can hold a label only on a
   * pair that nests.
   *
   * A scan runs forward or backward. Forward, an open accumulates and a close
   * releases; backward, a close accumulates and an open releases. Both return
   * the same pairs for any text; what differs is the order of events and which
   * edges a cut text leaves waiting. Accumulate and release are the registry's
   * words for the two sides of a pair (.spw/registries/brace-physics.spw).
   *
   * A label on one end only finds no partner: `{_axes … }` leaves a labeled
   * open waiting and a bare close stray. Ten theory surfaces in this repo write
   * that form, so the scan also says what the leftover edges would pair as by
   * kind alone (`loose`). That reading is advisory: it lets a bare close hide a
   * missing labeled one, which the pairing proper never does.
   *
   * Not read here: angle capsules, streams and n-ranges (at the token level `>`
   * also ends a particle and an arrow).
   *
   * Experimental: what a pair label means is a trial (wonder_trial_pair_label),
   * and spw.pair-labels/1 may change.
   */
  import type { LexProfile, Token } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export const PAIR_LABELS_SCHEMA: "spw.pair-labels/1";
  export type BraceKind = '{' | '[' | '(';
  /** The close of each brace kind. */
  export const BRACE_CLOSE: Readonly<Record<BraceKind, string>>;
  export type PairScanDirection = 'forward' | 'backward';
  export type PairCloseSpelling = 'repeated' | 'mirrored';
  export interface BraceEdge {
      kind: BraceKind;
      edge: 'open' | 'close';
      /** Offset of the brace character. */
      at: number;
      /** One-based line of the brace character. */
      line: number;
      /** The label as the open writes it, without its underscore; absent on a bare brace. */
      label?: string;
      /** How a close wrote its label. */
      spelling?: PairCloseSpelling;
  }
  export interface BracePair {
      kind: BraceKind;
      /** The label both ends carry; absent on a bare pair, and on a loose pair whose ends differ. */
      label?: string;
      open: BraceEdge;
      close: BraceEdge;
      /** How many pairs of the scan contain this one; zero on a loose pair. */
      depth: number;
  }
  export interface BraceEvent {
      act: 'accumulate' | 'release' | 'stray';
      edge: BraceEdge;
      /** For a release: the offset of the edge it released. */
      released?: number;
  }
  export interface PairLabelScan {
      schema: typeof PAIR_LABELS_SCHEMA;
      direction: PairScanDirection;
      /** In source order, by where each opens. */
      pairs: BracePair[];
      /** Accumulated and never released, in source order: what a cut text leaves waiting. */
      unreleased: BraceEdge[];
      /** Releasing edges that found nothing of their class to release, in source order. */
      stray: BraceEdge[];
      /**
       * Advisory: what the unreleased and stray edges would pair as by kind alone,
       * such as a labeled open closed by a bare brace, or two ends whose labels differ.
       */
      loose: BracePair[];
      /** Pairs that overlap without nesting, as indexes into pairs, the earlier open first. */
      crossings: Array<[
          number,
          number
      ]>;
      /** Every brace in scan order, with what it did. */
      events: BraceEvent[];
      /** True when every brace found its partner. */
      whole: boolean;
      /** True when no two pairs cross, so the pairs can be held as a tree. */
      tree: boolean;
  }
  export interface PairLabelOptions {
      direction?: PairScanDirection;
      /** Lex profile for the text; the default profile when absent. */
      profile?: LexProfile | string;
  }
  /** Every brace in the tokens, in source order, with the label it carries. */
  export function braceEdges(tokens: readonly Token[]): BraceEdge[];
  /** Pair the edges in one direction. Total: any sequence of edges gets a reading. */
  export function scanBraceEdges(edges: readonly BraceEdge[], direction?: PairScanDirection): PairLabelScan;
  /** Read the labels written on a text's braces, from its start or from its end. */
  export function scanPairLabels(source: string, options?: PairLabelOptions): PairLabelScan;
  /** The labels of the pairs around an offset, by where each opens; a bare pair gives null. */
  export function pairLabelsAround(scan: PairLabelScan, offset: number): Array<string | null>;
  /**
   * The mirrored close for a label, or null when the lexer would not keep it as
   * one word: a label that ends in a digit or a hyphen has no mirror.
   */
  export function mirrorPairLabel(label: string): string | null;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-card" {
  /**
   * Spw card rendering for compiled parts (spw.partial-compile/1).
   *
   * Keeps a CompiledPart's Spw representation in seed (browser-safe) so any host,
   * browser reader, language server, or CLI produces the exact same card.
   */
  import type { CompiledPart } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/partial-compile";
  /** Render a compiled part as a Spw card titled by its selector, ready to keep, diff, or read again. */
  export function formatPartCard(part: CompiledPart): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-index" {
  /**
   * Zero-parse static indexing for partial compilation (spw.partial-compile/1).
   *
   * Scans brace pairs into a keyed container tree, indexes line starts and field
   * mentions, and locates the innermost container covering any offset without
   * invoking the parser. Browser-safe.
   */
  import type { AnnotationNode, BindingNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/nodes";
  import { type BracePair } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  import type { ReadContext } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-reading";
  import { type PartKind } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-selector";
  export interface PartRef {
      key: string;
      name: string;
      kind: PartKind;
      line: number;
  }
  export interface IndexedPart extends PartRef {
      /** Pre-split key segments for O(k) suffix matching without re-parsing key strings. */
      segments: string[];
      span: [
          number,
          number
      ];
      parent: IndexedPart | null;
      /** Named containers directly inside, from the scan (sorted by span[0]). */
      containers: IndexedPart[];
      /** Fields directly inside, once the part is opened. */
      fields?: IndexedPart[];
      /** A field's node and the parse it came from. */
      field?: {
          node: BindingNode | AnnotationNode;
          ctx: ReadContext;
      };
      /** A container's brace pair. */
      pair?: BracePair;
  }
  export type PartKeyer = (parent: IndexedPart, name: string) => {
      key: string;
      segments: string[];
  };
  export interface ContainerTree {
      root: IndexedPart;
      containers: IndexedPart[];
      pairAt: Map<number, BracePair>;
      starts: number[];
      keyFor: PartKeyer;
  }
  export const refOf: (part: IndexedPart) => PartRef;
  export const bySpan: (a: IndexedPart, b: IndexedPart) => number;
  export function lineStarts(source: string): number[];
  export function lineAt(starts: readonly number[], offset: number): number;
  /** True when a path ref's target path names the same surface file on a path-segment boundary. */
  export function matchesOwnPath(ownPath: string, refPath: string): boolean;
  /** True when `needle` appears anywhere within `source.slice(start, end)`. */
  export function sliceHas(source: string, start: number, end: number, needle: string): boolean;
  /**
   * Every place a field could be written, by its name: name:, "name":, 'name': or
   * ~#name. One pass over the text, read once per table; a superset of the true
   * places is only slower, and the corpus census holds that it misses none.
   */
  export function indexMentions(source: string): Map<string, number[]>;
  /**
   * Scan every named container in `source` into a tree with unique keys and no parse.
   * Crossing pairs are skipped as parents (a holder must close after its child), matching address.ts.
   */
  export function scanContainerTree(source: string): ContainerTree;
  /**
   * The innermost named container holding an offset, or `root`: where a field
   * written there belongs. Descends the container tree in O(depth * log(siblings))
   * for nested trees, falling back safely across crossing pairs.
   */
  export function innermostContainer(root: IndexedPart, offset: number): IndexedPart;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-reading" {
  /**
   * A part's text read into plain data (spw.partial-compile/1's semantic reading),
   * and the references it writes. partial-compile.ts decides which parse a part is
   * read from; this module reads a node it is given and never parses.
   *
   * The body reading, with each fold it makes and why:
   *   key: value, ~#key: value   a record's fields; a key written again is key[2]
   *   name{ … }                  a field under the container's name, as the address names it
   *   [ a, b ]                   a list
   *   .{ … }                     the record or list its body reads as
   *   "text" `phrase` 3 true     the text, the phrase, the number, the boolean
   *   a bare name                its text
   *   any other form             { '~': source }: unread, kept as potential, so a host can parse it
   *                              again; a container headed by an operation (^door{ }) is one, and
   *                              its own selector (door.}) reads its body
   *   items beside fields        the fields, with the items listed under '_'
   *
   * Browser-safe.
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { AnnotationNode, BindingNode, BodyNode, ExpressionNode, OperationNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/nodes";
  export type PartValue = string | number | boolean | null | PartValue[] | {
      [key: string]: PartValue;
  };
  /** A reference a part writes: a path ref (~"file.spw#door") or a reference (@door, @root/x). */
  export interface WrittenReference {
      kind: 'path' | 'reference';
      /** As written, mark included. */
      text: string;
      /** A path ref's path before its fragment; empty for ~"#door". */
      path?: string;
      /** A path ref's fragment, or a reference's last name. */
      name?: string;
      /** The surface line it is written on. */
      line?: number;
  }
  /** The single term of an expression that holds nothing else, or null. */
  export function soleTerm(expr: ExpressionNode): ASTNode | null;
  export function isFacet(node: ASTNode): node is OperationNode & {
      body: BodyNode;
  };
  /** A field's value when it is a container: the container is the part, not the field. */
  export function holdsContainer(value: ExpressionNode): boolean;
  export function fieldName(node: BindingNode | AnnotationNode): string | null;
  /** One parse: the text it read, where that text starts in the surface, and the address's names for its containers. */
  export interface ReadContext {
      source: string;
      base: number;
      nameOf(node: ASTNode): string | null;
  }
  export function read(node: ASTNode | undefined, ctx: ReadContext): PartValue;
  /** Every reference written inside a node, in source order, with its offset in the parsed text. */
  export function readReferences(node: ASTNode, ctx: ReadContext): Array<WrittenReference & {
      at: number;
      target?: string;
      rooted?: boolean;
  }>;
  /**
   * A body reading written back as Spw meant to read to the same value (on
   * 2026-12-05 it did for 91–98% of container values across three corpora; the
   * misses are not yet sorted): records as
   * .{ key: value }, lists as [ a, b ], text quoted, numbers and booleans bare, an
   * unread form as its own source, items beside fields as bare items, a repeated
   * key (door[2]) as the key written again. Literal indexed keys without an
   * unindexed sibling (chapter[1]) stay quoted so their index is preserved. The
   * folds that do not come back: null (what an empty field reads as) is written _
   * and reads back unread, { '~': '_' }; an empty record is written .{ } and reads
   * back as an empty list.
   */
  export function writePartValue(value: PartValue): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-selector" {
  /**
   * Selectors and key-path codecs for partial compilation (spw.partial-compile/1).
   *
   *   foo     found    lex        its key, kind, line and span; nothing inside read
   *   foo{    opened   parse      its direct parts named, their contents unread
   *   foo.}   body     semantic   what it holds, read whole into plain data, with a hash of its text
   *   foo.]   mode     semantic   what holds it so: head, operator, label, head frame, ~# notes
   *   foo.)   scene    pragmatic  where it stands: holders, #> anchor above it, what is beside it
   *   foo.>   concept  pragmatic  what it refers to: written references resolved where this surface answers
   *
   * Pure string/type module — never imports the parser. Browser-safe.
   */
  import { type PairKey } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
  export const PARTIAL_COMPILE_SCHEMA: "spw.partial-compile/1";
  export const PART_PHASES: readonly [
      "lex",
      "parse",
      "semantic",
      "pragmatic"
  ];
  export type PartPhase = (typeof PART_PHASES)[number];
  export type PartReading = 'found' | 'opened' | PairKey;
  /** What a selector writes after its path for each reading, and the phase it reads to; a slot's close is its pair's. */
  export const PART_READINGS: Readonly<Record<PartReading, {
      suffix: string;
      phase: PartPhase;
  }>>;
  /** A container's slot (body { }, mode [ ], scene ( )), or a field. */
  export type PartKind = PairKey | 'field';
  /** Infer the reading from a literal selector string when known at compile time. */
  export type SelectorReading<S extends string> = string extends S ? PartReading : S extends `${string}.}` ? 'body' : S extends `${string}.]` ? 'mode' : S extends `${string}.)` ? 'scene' : S extends `${string}.>` ? 'concept' : S extends `${string}{` ? 'opened' : 'found';
  export interface PartSelector<R extends PartReading = PartReading> {
      /** Key segments the part's key must end with. */
      path: string[];
      reading: R;
      phase: PartPhase;
      /** The selector as written back: path joined by '.', then the reading's suffix. */
      text: string;
  }
  export const KEY_SEGMENT: RegExp;
  /** A part name as key segments: a dotted name splits on its dots, a name that is not a word is quoted. */
  export function segmentsOf(name: string): string[];
  /** A key or a selector's path, read into its segments; null when a piece is not a segment. */
  export function splitPath(text: string): string[] | null;
  /** True when `segments` ends with `path`. */
  export function segmentsEndWith(segments: readonly string[], path: readonly string[]): boolean;
  /** The name a key segment was written as: quotes and occurrence indices off. */
  export function writtenName(segment: string): string;
  /** Read foo, foo{, foo.}, foo.], foo.) or foo.>, with a dotted path; null when it is none of them. */
  export function parsePartSelector<S extends string>(text: S): PartSelector<SelectorReading<S>> | null;
  /** The selector that reads the part with this key this way. */
  export function partSelector(key: string, reading: PartReading): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/partial-compile" {
  /**
   * Partial compilation: a part of a surface read as far as its selector asks,
   * into plain data a host keeps and refers to by the part's key
   * (spw.partial-compile/1).
   *
   *   foo     found    lex        its name, kind, key, line and span; nothing inside read
   *   foo{    opened   parse      its direct parts named, their contents unread
   *   foo.}   body     semantic   what it holds, read whole into plain data, with a hash of its text
   *   foo.]   mode     semantic   what holds it so: its head, operator, label, head frame and ~# notes
   *   foo.)   scene    pragmatic  where it stands: its holders, the #> anchor above it, what is beside it
   *   foo.>   concept  pragmatic  what it refers to: the references it writes, each one this surface
   *                               can answer resolved to a part's key
   *
   * After the ground act . a close names the slot the part is read through: the
   * line reader's four pairs (line/names.ts PAIRS), { } body, [ ] mode, ( ) scene,
   * < > concept. Static zero-parse indexing lives in part-index.ts; selector
   * syntax in part-selector.ts; body reading in part-reading.ts; Spw card
   * rendering in part-card.ts. Browser-safe.
   */
  import type { ProgressiveProductStatus } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/progressive";
  import { type PartRef } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-index";
  import { type PartValue, type WrittenReference } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-reading";
  import { PARTIAL_COMPILE_SCHEMA, type PartPhase, type PartReading, type PartSelector, type SelectorReading } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-selector";
  export { PARTIAL_COMPILE_SCHEMA, PART_PHASES, PART_READINGS, parsePartSelector, partSelector } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-selector";
  export type { PartKind, PartPhase, PartReading, PartSelector, SelectorReading } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-selector";
  export type { PartRef } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-index";
  export type { PartValue, WrittenReference } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/part-reading";
  /** foo.]: what holds a part so. */
  export interface PartMode {
      /** The text before its open that heads it: ^door, =bias[axis], spw_quest: . */
      head: string;
      /** The acts its head starts with. */
      operator?: string;
      /** Its pair label. */
      label?: string;
      /** What its head frame holds: 16 in chapter[16]{, axis in =bias[axis]{. */
      frame?: string;
      /** Its ~# fields, read. */
      notes: Record<string, PartValue>;
  }
  /** foo.): where a part stands. */
  export interface PartScene {
      /** The keys of the named containers holding it, outermost first. */
      holders: string[];
      /** The nearest #> anchor above it, without the #>. */
      anchor: string | null;
      /** The keys of the named containers beside it, under the same holder. */
      beside: string[];
  }
  /** foo.>: a reference the part writes, with the part it names when this surface has one. */
  export interface PartReference extends WrittenReference {
      part?: string;
  }
  export interface CompiledPart extends PartRef {
      schema: typeof PARTIAL_COMPILE_SCHEMA;
      reading: PartReading;
      phase: PartPhase;
      status: ProgressiveProductStatus;
      /** The selector that compiles this part, and only parts keyed as it is, to this phase. */
      selector: string;
      /** [start, end) offsets of the part in the source. */
      span: [
          number,
          number
      ];
      /** Direct parts, from parse on. */
      parts?: PartRef[];
      /** The part read whole, at body. */
      value?: PartValue;
      /** textHash of the part's source, at body: a kept cell whose hash differs is stale. */
      hash?: string;
      mode?: PartMode;
      scene?: PartScene;
      refs?: PartReference[];
  }
  /** Narrowed compiled part shape when a selector's reading is known statically. */
  export type CompiledPartFor<R extends PartReading = PartReading> = PartReading extends R ? CompiledPart : R extends 'found' ? CompiledPart & {
      reading: 'found';
      phase: 'lex';
      status: 'partial';
  } : R extends 'opened' ? CompiledPart & {
      reading: 'opened';
      phase: 'parse';
      status: 'partial';
      parts: PartRef[];
  } : R extends 'body' ? CompiledPart & {
      reading: 'body';
      phase: 'semantic';
      status: 'complete';
      parts: PartRef[];
      value: PartValue;
      hash: string;
  } : R extends 'mode' ? CompiledPart & {
      reading: 'mode';
      phase: 'semantic';
      status: 'complete';
      mode: PartMode;
  } : R extends 'scene' ? CompiledPart & {
      reading: 'scene';
      phase: 'pragmatic';
      status: 'complete';
      scene: PartScene;
  } : R extends 'concept' ? CompiledPart & {
      reading: 'concept';
      phase: 'pragmatic';
      status: 'complete';
      refs: PartReference[];
  } : CompiledPart;
  /** One surface, its containers scanned once, each part parsed only when a selector opens it. */
  export interface PartTable {
      /** Every part, keyed, in source order: what a host can refer to. Opens the whole surface. */
      readonly parts: PartRef[];
      /** Every part the selector names, in source order, compiled as far as its phase. */
      compile<S extends string>(selector: S): CompiledPartFor<SelectorReading<S>>[];
      compile<R extends PartReading>(selector: PartSelector<R>): CompiledPartFor<R>[];
      compile(selector: string | PartSelector): CompiledPart[];
      /** The innermost part holding an offset, or null: the part a caret is in. */
      at(offset: number): PartRef | null;
      /** Content hash of the first part matching a key or selector, with 0 parses for containers. */
      hashOf(selectorOrKey: string): string | null;
      /** How many parses the table has paid for so far. */
      readonly parses: number;
  }
  export interface PartTableOptions {
      /** Parse the whole surface at once, as a host that reads every part would. */
      whole?: boolean;
      /** The surface's path, where its dialect is read from its place (repo-relative preferred). */
      path?: string;
  }
  export function partTable(source: string, options?: PartTableOptions): PartTable;
  /** Compile every part the selector names in one source; partTable reads a source once for many selectors. */
  export function compileParts<S extends string>(source: string, selector: S, options?: PartTableOptions): CompiledPartFor<SelectorReading<S>>[];
  export function compileParts<R extends PartReading>(source: string, selector: PartSelector<R>, options?: PartTableOptions): CompiledPartFor<R>[];
  export function compileParts(source: string, selector: string | PartSelector, options?: PartTableOptions): CompiledPart[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/analysis" {
  /**
   * Two analyses that follow from dimensions alone.
   *
   * Dimensionless groups (Buckingham π). For quantities q1 … qn, every product
   * q1^a1 · … · qn^an without a dimension is a vector a in the null space of the
   * matrix whose columns are the quantities' dimensions; a basis of that space,
   * in whole numbers, is a complete set of π groups. A pendulum's period, length,
   * mass and gravity give one: T² g / L, and the mass is in none, so the period
   * cannot depend on it. Every law among the quantities is a law among the groups.
   *
   * Natural units. Setting constants to 1 (c = ħ = 1, or c = ħ = G = 1) declares
   * their dimensions equivalent to nothing, so a quantity is measured as a number
   * times powers of the constants and of one chosen unit. Solving its dimension as
   * p·dim(unit) + Σ aᵢ·dim(constantᵢ) over the rationals gives the powers, and the
   * number is what is left of its scale. With c = ħ = 1 and the GeV as the unit, a
   * Planck mass is about 1.22 × 10¹⁹; with c = ħ = G = 1 and no unit, everything
   * is a pure number in Planck units.
   *
   * Both are linear algebra over the rationals (rational.ts), exact in the
   * exponents and floating only in the scales.
   */
  import { rational } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/rational";
  import { DIMENSIONLESS, type Quantity } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/dimension";
  export interface PiGroup {
      /** Each named quantity's whole-number exponent in the group; zero exponents left out. */
      exponents: Record<string, number>;
      /** The group written as a product: T^2 · g · L^-1. */
      text: string;
      /** The group's value with the quantities' scales. */
      value: number;
  }
  /** A complete set of dimensionless groups for named quantities. */
  export function piGroups(quantities: Record<string, Quantity>): PiGroup[];
  export interface NaturalReading {
      /** The number left once the powers are divided out. */
      value: number;
      /** The power of the chosen unit. */
      unitPower: string;
      /** Each constant's power, by name. */
      constantPowers: Record<string, string>;
  }
  /**
   * A quantity measured in natural units: constants set to 1, and an optional unit
   * every remaining dimension is measured in. Null when the quantity's dimension is
   * not reachable from them (a temperature, with only c and ħ set to 1).
   */
  export function inNaturalUnits(quantity: Quantity, constants: Record<string, Quantity>, unit?: Quantity | null): NaturalReading | null;
  export { DIMENSIONLESS, rational };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/constants" {
  /**
   * Physical constants, written as a Spw sheet: the SI defining constants (exact
   * since 2019) and CODATA 2018 values for the rest with their standard
   * uncertainties in the concise form, 6.67430(15)e-11, and the Planck units
   * derived from them in the sheet itself, their uncertainties propagated. A theory reads this and extends it:
   *
   *   readQuantitySheet(myTheory, readQuantitySheet(SI_CONSTANTS))
   *
   * Kept as text, not as numbers in code, so the definitions are the same data a
   * person writes and a reader shows.
   */
  export const SI_CONSTANTS = "^constants{\n %c[299792458 m/s]\n %h[6.62607015e-34 J*s]\n %hbar[@h/(2*pi)]\n %e[1.602176634e-19 C]\n %k_B[1.380649e-23 J/K]\n %N_A[6.02214076e23 mol^-1]\n %G[6.67430(15)e-11 m^3/(kg*s^2)]\n %m_e[9.1093837015(28)e-31 kg]\n %m_p[1.67262192369(51)e-27 kg]\n %epsilon_0[8.8541878128(13)e-12 F/m]\n %alpha[@e^2/(4*pi*@epsilon_0*@hbar*@c)]\n %l_P[(@hbar*@G/@c^3)^(1/2)]\n %m_P[(@hbar*@c/@G)^(1/2)]\n %t_P[@l_P/@c]\n %E_P[@m_P*@c^2]\n %T_P[@E_P/@k_B]\n}";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/dimension" {
  /**
   * Dimensions and units. A dimension is a vector of rational exponents over the
   * seven SI base quantities; a quantity is a scale in SI base units with a
   * dimension. Multiplying quantities adds their dimensions, a power scales them,
   * and two quantities can be added only when their dimensions are equal: the
   * group of dimensions is what dimensional analysis computes in.
   *
   * Units are named as SI writes them (m, kg, s, A, K, mol, cd, and N, J, W, Pa,
   * Hz, C, V, eV, and a few more), with SI prefixes (km, ns, µm or um, GeV). A name
   * that is a unit as written wins over a prefix reading of it: m is a metre, min
   * a minute, cd a candela.
   */
  import { ONE, type Rational } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/rational";
  export const BASE: readonly [
      "length",
      "mass",
      "time",
      "current",
      "temperature",
      "amount",
      "luminosity"
  ];
  export type BaseQuantity = (typeof BASE)[number];
  /** Exponents over BASE, in order. */
  export type Dimension = readonly Rational[];
  export const DIMENSIONLESS: Dimension;
  export function dimension(exponents: Partial<Record<BaseQuantity, number | Rational>>): Dimension;
  export const multiply: (a: Dimension, b: Dimension) => Dimension;
  export const power: (a: Dimension, p: Rational) => Dimension;
  export const inverse: (a: Dimension) => Dimension;
  export const sameDimension: (a: Dimension, b: Dimension) => boolean;
  export const isDimensionless: (a: Dimension) => boolean;
  /** L^2·M·T^-2, or 1 for a pure number. */
  export function formatDimension(a: Dimension): string;
  export interface Quantity {
      /** The value in SI base units (m, kg, s, A, K, mol, cd). */
      scale: number;
      dim: Dimension;
      /**
       * The derivative of scale with respect to each measured input, by the input's id (forward-mode
       * differentiation). Absent for an exact quantity. Carried through every operation, so an input used
       * twice is counted once with its sign: @x/@x has none, @x*@x twice the relative uncertainty of x.
       */
      grad?: Readonly<Record<string, number>>;
  }
  /** Units as written, to their quantity. */
  export const UNITS: Readonly<Record<string, Quantity>>;
  /** A unit by name, prefixes included; the name as written wins over a prefix reading. */
  export function unit(name: string): Quantity | null;
  export const times: (a: Quantity, b: Quantity) => Quantity;
  export const over: (a: Quantity, b: Quantity) => Quantity;
  export const raise: (a: Quantity, p: Rational) => Quantity;
  /** a + b, or a − b with sign −1; the caller has checked the dimensions agree. */
  export const plus: (a: Quantity, b: Quantity, sign?: 1 | -1) => Quantity;
  export const pure: (n: number) => Quantity;
  /** A measured number: its value, and a derivative of one with respect to its own input id. */
  export const measured: (n: number, id: string) => Quantity;
  export const ONE_UNIT: Quantity;
  export { ONE };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/rational" {
  /**
   * Rationals, exact: the exponents of a dimension (a square root is a power of
   * one half) and the entries of the linear systems dimensional analysis solves.
   * Numerator and denominator are safe integers kept in lowest terms with a
   * positive denominator; an operation that would leave the safe range throws
   * rather than round, since a rounded exponent is a wrong dimension.
   */
  export interface Rational {
      readonly n: number;
      readonly d: number;
  }
  export function rational(n: number, d?: number): Rational;
  export const ZERO: Rational;
  export const ONE: Rational;
  export const add: (a: Rational, b: Rational) => Rational;
  export const sub: (a: Rational, b: Rational) => Rational;
  export const mul: (a: Rational, b: Rational) => Rational;
  export const div: (a: Rational, b: Rational) => Rational;
  export const neg: (a: Rational) => Rational;
  export const isZero: (a: Rational) => boolean;
  export const equals: (a: Rational, b: Rational) => boolean;
  export const toNumber: (a: Rational) => number;
  export const format: (a: Rational) => string;
  /** Read 3, -2, 1/2, -3/4, or (1/2). */
  export function parseRational(text: string): Rational | null;
  /**
   * Solve A x = b over the rationals by Gaussian elimination. Returns one solution
   * (free variables set to zero), or null when the system has none. A is rows by
   * columns.
   */
  export function solve(A: Rational[][], b: Rational[]): Rational[] | null;
  /** A basis of the null space of A (rows by columns), each vector scaled to integers with no common factor. */
  export function nullSpace(A: Rational[][]): number[][];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/sheet" {
  /**
   * A sheet: a Spw line whose terms define named quantities, each written as an
   * expression over units, numbers and other terms.
   *
   *   ^constants{
   *    %c[299792458 m/s]
   *    %h[6.62607015e-34 J*s]
   *    %hbar[@h/(2*pi)]
   *    %G[6.67430e-11 m^3/(kg*s^2)]
   *    %l_P[(@hbar*@G/@c^3)^(1/2)]
   *   }
   *
   * The definitions are data, read like any settings line (settings-line.ts reads
   * the terms), and a sheet may extend another, so a set of constants is written
   * once and a theory composes on it. An expression is products, quotients, sums
   * and differences of atoms: a number, a unit (with SI prefixes), @name for
   * another term, pi, and parentheses; a space between two atoms multiplies, so
   * 6.674e-11 m^3 is a number times a unit; ^ raises to a rational power, written
   * 3, -2, or (1/2). A sum of different dimensions is refused, a term may refer to
   * a term written after it, and a cycle is reported once per term.
   *
   * Experimental (spw.quantity-sheet/1).
   */
  import { ONE, rational } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/rational";
  import { type Quantity } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/physics/dimension";
  export const QUANTITY_SHEET_SCHEMA: "spw.quantity-sheet/1";
  export type SheetProblemKind = 'syntax' | 'unknown_unit' | 'unknown_reference' | 'cycle' | 'mixed_dimensions' | 'not_a_number';
  export interface SheetProblem {
      problem: SheetProblemKind;
      term: string;
      detail: string;
  }
  export interface QuantitySheet {
      schema: typeof QUANTITY_SHEET_SCHEMA;
      /** The head's word: ^constants{ … } is the sheet constants. */
      name: string;
      quantities: Record<string, Quantity>;
      /** Each term's expression as written. */
      written: Record<string, string>;
      /** The standard uncertainty of each measured input, by id (term.k for the k-th measured number in a term). */
      inputs: Record<string, number>;
      problems: SheetProblem[];
  }
  /**
   * The standard uncertainty of a quantity, to first order: the square root of the sum over inputs of
   * (derivative × the input's uncertainty)². Inputs are taken as independent of each other; a quantity that
   * uses one input twice is correlated with itself through the derivative, which is exact.
   */
  export function uncertainty(quantity: Quantity, inputs: Readonly<Record<string, number>>): number;
  /** value(uncertainty) in the concise form, the uncertainty to two digits: 6.67430(15)e-11. */
  export function formatUncertain(value: number, sigma: number): string;
  /**
   * Evaluate an expression; `lookup` gives another term's quantity, and `input` names a measured number
   * (one written with an uncertainty) and is told its uncertainty, returning the id its derivative is kept by.
   */
  export function evaluate(text: string, lookup: (name: string) => Quantity, input?: (sigma: number) => string): Quantity;
  /** Read a sheet, optionally on top of another (its terms are in scope, and a term here may replace one there). */
  export function readQuantitySheet(text: string, base?: QuantitySheet | null): QuantitySheet;
  /** One quantity expressed in a unit: the number, or null when the dimensions differ. */
  export function inUnit(quantity: Quantity, unitText: string): number | null;
  export { ONE, rational };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pivots" {
  /**
   * Pivots — each fragment of a line, what surrounds it, and the lines one nuance away.
   *
   * A fragment is a name the line holds: foo and bar in =foo@(<bar>). What surrounds
   * it is data: the marks written before it and after it (a prefix acts before the
   * name is read, a postfix on what it yields, as act-chains.spw reads side), the
   * walls around it outermost first (mode [ ], body { }, scene ( ), concept < >),
   * and which side of which bond it sits on. A pivot changes one of these and says
   * which: a mark moved to the other side, a mark turned to its neighbour in an order
   * the host supplies, the innermost wall turned, a bond's mark or spacing changed,
   * the two sides of a bond exchanged, or a tight bond's mark written onto one side.
   *
   * A mark can sit on the name (=foo) or outside the walls that hold it (=(foo),
   * (foo)=); the second kind is a fragment's outside marks, and it moves and turns
   * the same way.
   *
   * Nothing here is a new reading of a line. Fragments come from the line reader
   * (line/read.ts) and every pivot is written by writeLine, so a host that already
   * reads lines with readLine reads these. Each pivot is read back three ways and
   * says which hold: the line reader reads it whole, finds the fragment where the
   * pivot put it, and finds every name the line held (a pivot loses no name); the
   * parser reads it with no error, no warning and no more statements than the line
   * it came from; the spoken reader names each mark it moved, as a mark or a bond,
   * as often as before (and once more for a turn). A pivot the line reader
   * does not read back is marked not read, and a host shows it without a reading.
   *
   * Two marks are never read as one: a run before a name is its marks in turn. A
   * bond written tight between two expressions (=foo@(<bar>)) touches both; whether
   * its mark belongs after the left or before the right is open (act-chains.spw), so
   * a bond lists both attachments as readings, offers each written out
   * (=foo@ (<bar>), =foo @(<bar>)) as a pivot, and decides neither.
   *
   * Words come from a replaceable table (PIVOT_NAMES), seeded from the spoken
   * reader's mark names and the line reader's slot and bond names; a host passes
   * its own, and its own order of marks for turns (a ring, a progression).
   *
   * Experimental (spw.pivots/1).
   */
  import { type BondName, type JoinMark, type PairKey, type SlotKey } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
  export const PIVOTS_SCHEMA: "spw.pivots/1";
  /** The twelve act marks, in the order a host's turns fall back to. */
  export const ACT_MARKS: readonly [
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
  export type Side = 'left' | 'right';
  export interface Fragment {
      name: string;
      /** Marks written before the name, outermost first. */
      before: string[];
      /** Marks written after the name, nearest first. */
      after: string[];
      /** Walls around the name, outermost first. */
      walls: PairKey[];
      /** Marks written outside the walls that hold the name: = in =(foo), = in (foo)=. Outermost first before, nearest first after. */
      outside: {
          before: string[];
          after: string[];
      };
      /** The bond sides it sits on, outermost first. */
      sides: Side[];
      /** The slot its text was read from: the word, or a pair slot holding the name. */
      slot: SlotKey;
  }
  export interface Bond {
      mark: JoinMark;
      bond: BondName;
      spaced: boolean;
      /** The bond sides this bond sits on, outermost first. */
      sides: Side[];
      /** Where a tight mark may belong; both are readings until the owner settles a run between two operands. */
      attaches: Array<'after_left' | 'before_right'>;
  }
  export type PivotKind = 'side' | 'mark' | 'walls' | 'bond' | 'spacing' | 'exchange' | 'attach';
  export interface PivotReadBack {
      /** The line reader reads it whole, finds the fragment or bond as the pivot wrote it, and finds every name the line held. */
      line: boolean;
      /** The parser reads it with no error or warning and no more statements than the line it came from. */
      parser: boolean;
      /** The spoken reader names each mark the pivot moved, as a mark or a bond, as often as before (once more for a turn). */
      spoken: boolean;
  }
  export interface Pivot {
      kind: PivotKind;
      /** The fragment it turns (its name), or null for a bond pivot. */
      fragment: string | null;
      line: string;
      /** What changed, as atoms a host phrases with its own names. */
      from: Record<string, unknown>;
      to: Record<string, unknown>;
      read: PivotReadBack;
      /** 'read' when the line reader reads it back; otherwise shown without a reading. */
      status: 'read' | 'not_read';
  }
  export interface PivotNames {
      marks: Readonly<Record<string, string>>;
      walls: Readonly<Record<PairKey, string>>;
      bonds: Readonly<Record<string, string>>;
      sides: Readonly<{
          before: string;
          after: string;
      }>;
  }
  /** The default words: the spoken reader's marks, the line reader's slot and bond names. */
  export const PIVOT_NAMES: PivotNames;
  export interface PivotOptions {
      /** The order a mark turns along: its neighbours in this order are the turns offered. Default ACT_MARKS. */
      order?: readonly string[];
      /**
       * Read a keyed line as a key, whose colon is not part of the name, and the
       * rest of the line. Off, every line's pivots stay as they are.
       */
      keys?: boolean;
  }
  /** A word split into its marks and its name: '~*foo' is before ~ * and foo, 'foo=' is foo and after =. */
  export function splitMarks(word: string): {
      before: string[];
      name: string;
      after: string[];
  };
  /** The fragments and bonds of a line. */
  export function readFragments(line: string, keys?: boolean): {
      fragments: Fragment[];
      bonds: Bond[];
  };
  /** The lines one nuance away from a line, for every fragment and bond, each read back three ways. */
  export function pivotsOf(line: string, options?: PivotOptions, names?: PivotNames): Pivot[];
  /** How many pivots of each kind each reader reads back: the acceptance counts for postfix and for chains. */
  export function pivotReadCounts(pivots: readonly Pivot[]): Record<PivotKind, {
      total: number;
      line: number;
      parser: number;
      spoken: number;
  }>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/quantity" {
  /**
   * Quantities: a number with a dimension, and a value derived from other words.
   *
   * A number read whole (number-form.ts) knows its unit as letters. A quantity
   * knows what the unit measures, so a word can say what it holds and a value in
   * the wrong dimension is refused rather than passed on: a beat is a time, so
   * %beat[1rem] is a length where a time belongs, which CSS would accept in
   * silence and a reader of the page would never see.
   *
   *   length     px, cm, mm, in, pt, pc (absolute); rem, em, ch, ex, lh, vw, vh,
   *              vmin, vmax, % (relative: kept as written, never converted)
   *   time       ms, s
   *   angle      deg, rad, grad, turn
   *   frequency  hz, khz
   *   interval   st (semitones), cents
   *   ratio      a bare number or a ratio, 4/3
   *
   * A value may be derived from other words, so a page keeps named derivations
   * instead of magic numbers:
   *
   *   @body                 the value of body
   *   @body*1.5  @body/2    scaled by a number or a ratio
   *   @body*@scale^3        scaled by another word raised to a whole power
   *
   * The derivation is kept, not only its result: written as CSS it stays a calc()
   * over the custom property it names, so changing body moves everything derived
   * from it, and its factor is worked out once (a ratio raised to a power is a
   * number). A ratio scale in this form is a modular type scale, and a type scale
   * is named after musical intervals: a major third is 5/4, a perfect fourth 4/3,
   * the same ratios a pitch is tuned by.
   *
   * Experimental (spw.quantity/1).
   */
  export const QUANTITY_SCHEMA: "spw.quantity/1";
  export type Dimension = 'length' | 'time' | 'angle' | 'frequency' | 'interval' | 'ratio';
  /** Each unit's dimension, and for an absolute unit its size in the dimension's base (px, ms, deg, hz, st). */
  export const UNITS: Readonly<Record<string, {
      dimension: Dimension;
      base?: number;
  }>>;
  /** A quantity as written: its number, its unit ('' for a bare number) and the text. */
  export interface Quantity {
      value: number;
      unit: string;
      /** The number in the dimension's base unit, when the unit is absolute or there is none. */
      base?: number;
      /** For a range (45..75ch), its high end, in the same unit; base likewise. */
      high?: number;
      highBase?: number;
      text: string;
  }
  /** A value derived from another word: @word, scaled by a factor that is a number, a ratio, or a word to a whole power. */
  export interface Derivation {
      from: string;
      /** The written factor: a number, or another word and its power. */
      factor: {
          by: 'number';
          value: number;
          text: string;
      } | {
          by: 'word';
          word: string;
          power: number;
      };
      /** Whether the factor divides. */
      divide: boolean;
      text: string;
  }
  export type QuantityProblem = 'not_a_number' | 'not_a_unit' | 'wrong_dimension' | 'not_a_derivation';
  /** Read a quantity of a dimension. A bare number is accepted everywhere: a ratio, or a value in the dimension's base. */
  export function readQuantity(written: string, dimension: Dimension): Quantity | {
      problem: QuantityProblem;
  };
  /** Read a derivation: @word, @word*2, @word/3, @word*4/3, @word*@scale^3. */
  export function readDerivation(written: string): Derivation | null;
  /** The factor a derivation multiplies by, given the values of the words it names; null when one is missing. */
  export function derivationFactor(derivation: Derivation, numberOf: (word: string) => number | undefined): number | null;
  /** A number written for CSS: no exponent, no float noise. */
  export function cssNumber(n: number): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/question-fold" {
  type Range = {
      readonly start: number;
      readonly end: number;
  };
  export type QuestionSelection = Range & {
      readonly source: string;
  };
  export interface QuestionView {
      readonly source: string;
      readonly selection: Range;
      readonly expression: Range;
      /** Offset of the nearest enclosing question mark, if any. */
      readonly question: number | null;
  }
  export type QuestionFold = {
      status: 'ready';
      before: QuestionView;
      after: QuestionView;
  } | {
      status: 'ambiguous';
      choices: QuestionSelection[];
  } | {
      status: 'stale' | 'unmapped' | 'incomplete' | 'no-match' | 'invalid-fold';
  };
  /** Select one noun or its head word. Text search never picks between identical occurrences. */
  export function previewQuestionFold(source: string, target: QuestionSelection | string): QuestionFold;
  /** Return a replacement snapshot only while the host still has the expected text. */
  export function applyQuestionFold(current: string, fold: Extract<QuestionFold, {
      status: 'ready';
  }>, direction?: 'apply' | 'undo'): QuestionView | null;
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/reactant" {
  /**
   * Reactant Reading (experimental, spw.reactant/1)
   *
   * One read of an expression as a reactant: the part a host needs to bring two
   * expressions together (glyph physics read as chemistry). Each mark takes its
   * role from where the parse places it, or, where the parse places it nowhere
   * (prose), from the atoms beside it and the glyph tables; an open bound carries +1
   * and a close −1; a loose mark, a key's colon or an open bound at an edge is
   * a hand free to grip what comes next; and the reader's own verdict, with its
   * bracket and key holes, says how stable the expression is.
   *
   * A host used to work these out itself, counting brackets and guessing at
   * colons; here they come from the same read the parser makes.
   *
   * Keys have affinity: a value whose mode names a key (`developer[role]`)
   * belongs at that key, and a concept that names its open key with `~#`
   * (`<foo:>[~#foo]`) says where a value is aimed. `keyAffinity` reads both.
   */
  import type { KeyHole, OpenHole } from "spw-release:2026.12.27/workbench/spw-seed/src/parser";
  import type { Position, SlotAttachmentKind } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export const REACTANT_SCHEMA = "spw.reactant/1";
  /** What a written atom is: a word, a bound, a particle, a mark, a key's colon, or the hole `_`. */
  export type ReactantKind = 'matter' | 'open' | 'close' | 'particle' | 'mark' | 'key' | 'hole';
  /** Where an atom stands: a mark joins two parts, acts before or after one, or stands alone. */
  export type ReactantRole = 'matter' | 'open' | 'close' | 'particle' | 'key' | 'hole' | 'join' | 'prefix' | 'postfix' | 'lone';
  /**
   * The brackets a mark holds, by the side they are written on: `x%[count]`
   * holds its frame after the `%`, `x[count]%` before it.
   */
  export interface ReactantSlots {
      before: SlotAttachmentKind[];
      after: SlotAttachmentKind[];
  }
  /**
   * A place in the expression that is owed something, where it goes: a key owed
   * its value (`role:`, also inside a closed frame), a bracket owed its close
   * (`spwashi[29`), or a written hole `_` a reader supplies. Filling a key or a
   * hole fills a pocket; supplying a close neutralizes charge.
   */
  export interface ReactantPocket {
      kind: 'key' | 'close' | 'hole';
      /** Where the value or close goes. */
      at: Position;
      /** The key owed its value, for a key pocket. */
      key?: string;
      /** The close owed, for a close pocket. */
      close?: string;
      /** How many containers stand around the pocket: 0 at the top of the surface. */
      depth: number;
  }
  export interface ReactantAtom {
      value: string;
      kind: ReactantKind;
      role: ReactantRole;
      position: Position;
      /**
       * Where a mark's role came from: `tree` where the parse placed the mark (an
       * operation's operator, an expression's connector, a sequence's separator),
       * `neighbours` where it did not and the atoms beside it decide.
       */
      from?: 'tree' | 'neighbours';
      /** For a mark the parse places with brackets, which side each is written on. */
      slots?: ReactantSlots;
  }
  export interface ReactantCounts {
      words: number;
      /** Marks and keys' colons. */
      marks: number;
      opens: number;
      closes: number;
      particles: number;
      /** Written holes `_`. */
      holes: number;
  }
  /**
   * The reader's verdict: `read` is one root, whole; `ambiguous` reads whole
   * as more than one root (a resonance); `open` stands as structure with
   * bracket or key holes still owed; `unread` degraded to prose or failed.
   */
  export type ReactantVerdict = 'read' | 'ambiguous' | 'open' | 'unread';
  export interface Reactant {
      schema: typeof REACTANT_SCHEMA;
      source: string;
      atoms: ReactantAtom[];
      counts: ReactantCounts;
      /** Open bounds less close bounds. */
      charge: number;
      /** A loose mark, a key's colon or a bound still open at an edge, free to grip what comes next to it. */
      hands: {
          left: boolean;
          right: boolean;
      };
      verdict: ReactantVerdict;
      /** Brackets with no close of their own, in the order they open, as the parse receipt names them. */
      holes: OpenHole[];
      /** Keys written with their colon and no value, in source order. */
      keyHoles: KeyHole[];
      /**
       * The closes owed at the end, innermost first: what finishes the expression
       * when written after it (`]` for `spwashi[29`). A close owed inside a closed
       * bracket (`{ a(one, b }`) is a pocket where it stands, and not here.
       */
      owed: string;
      /**
       * Every place owed something, in source order: key holes wherever they
       * sit, open brackets, and written holes `_`. Hands are only the free
       * valence at the edges; a pocket inside a closed frame
       * (`spwashi[29, role:]`) is a site all the same.
       */
      pockets: ReactantPocket[];
      /**
       * The keys this expression's own mode names: the bare words in the frame
       * written on it (`role` in `developer[role]`). A value with modes goes only
       * to a key one of them names.
       */
      modes: string[];
      /** The keys its frame names with `~#` (`foo` in `<foo:>[~#foo]`): the key a value is aimed at. */
      named: string[];
  }
  /** Where a value goes in an expression holding keys open, and what chose it. */
  export interface KeyAffinity {
      hole: KeyHole;
      /** `mode`: the value's mode names the key; `named`: the holder names it with `~#`; `edge`: the only open key. */
      by: 'mode' | 'named' | 'edge';
  }
  /** One expression as a reactant, or null where the source holds nothing to read. */
  export function readReactant(source: string): Reactant | null;
  /**
   * The key a value goes to in an expression holding keys open, or null where
   * it has no place there. A value whose mode names keys (`developer[role]`)
   * goes only to one of them, so `developer[team]` does not fill `role:`. A
   * bare value goes to the key the holder names with `~#` if one is open, else
   * to the only open key; with several unaimed keys open it has no place yet.
   */
  export function keyAffinity(value: Reactant, holder: Reactant): KeyAffinity | null;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/scan-refs" {
  /**
   * Scan source for experimental / plan syntax references.
   */
  import { type SyntaxCatalogEntry } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/syntax-catalog";
  export interface ScannedExpRef {
      id: string;
      /** Character offset in source */
      offset: number;
      length: number;
      entry?: SyntaxCatalogEntry;
  }
  export interface ExperimentalScan {
      expRefs: ScannedExpRef[];
      /** Unique catalog ids found (including unknown) */
      ids: string[];
      /** Dialect markers found in source text */
      dialectMarks: string[];
  }
  /**
   * Collect =exp[ id: … ] citations and dialect markers from source.
   */
  export function scanExperimentalRefs(source: string): ExperimentalScan;
  /** Resolve unique catalog entries cited in source (known ids only). */
  export function resolveCitedCatalogEntries(source: string): SyntaxCatalogEntry[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/settings-line" {
  /**
   * A settings line: a head and a body of marked terms, read against a table of
   * the words a host knows.
   *
   *   ^board{ =cues[shaped] =wap[pillow] %width[0.3] @hold[upright] }
   *   ?find[haggle]{ @carrier[genie] &verb[donut] %count[3] ~within[3] }
   *   ^ear{ %body[392] =rough[off] }
   *
   * Hosts write these lines to keep a choice in a link, a find in a book, a sound
   * in an ear line, and each had its own reader: patterns over the text, or a walk
   * of the parser's tree that has to know where the parser hangs a frame after an
   * @ word. This reads every one the same way, through the slot reader (line kit),
   * and checks each term against the host's own vocabulary:
   *
   *   number  a value held to a range: out of range is clamped and reported; written
   *           with a sign, an exponent, as a ratio (4/3) or a percent (50%), or in a
   *           unit the word lists (number-form.ts reads it)
   *   choice  one of a list of words
   *   text    any value, kept as written
   *
   * Every term the line writes comes back with its mark, word, value and span,
   * known or not, so nothing a host did not ask about is dropped in silence; the
   * problems say which words were unknown, which values could not be used, which
   * were clamped or repeated, and which were written with a mark the vocabulary
   * does not give them (read anyway, and said). writeSettingsLine writes values
   * back as a line that reads to the same values.
   *
   * Experimental (spw.settings-line/1). Which mark a setting is written with is
   * the host's: the default writes a number with % and anything else with =.
   */
  import { type Derivation, type Dimension, type Quantity } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/quantity";
  export const SETTINGS_LINE_SCHEMA: "spw.settings-line/1";
  export type SettingWord = {
      kind: 'number';
      range: readonly [
          number,
          number
      ];
      says?: string;
      marks?: readonly string[];
      integer?: boolean;
      /** Units a value may be written in, each with what one of it is in the word's own unit: { ms: 1, s: 1000 }. */
      units?: Readonly<Record<string, number>>;
  } | {
      kind: 'choice';
      choices: readonly string[];
      says?: string;
      marks?: readonly string[];
  } | {
      kind: 'quantity';
      /** What the value measures (quantity.ts): a unit of another dimension is refused. */
      dimension: Dimension;
      /** Held to a range in the dimension's base unit (px, ms, deg, hz, st), checked when the unit is absolute. */
      range?: readonly [
          number,
          number
      ];
      says?: string;
      marks?: readonly string[];
  } | {
      kind: 'text';
      says?: string;
      marks?: readonly string[];
  };
  export type SettingsVocabulary = Readonly<Record<string, SettingWord>>;
  export interface SettingsTerm {
      /** The mark the term leads with ('=', '%', '@', '.', …), or '' for a binding (word: value). */
      mark: string;
      word: string;
      /** The value as written: inside the term's brackets, or after a binding's colon; '' when none. */
      value: string;
      start: number;
      end: number;
  }
  export type SettingsProblemKind = 'no_line' | 'unread' | 'unknown_word' | 'not_a_number' | 'not_a_unit' | 'wrong_dimension' | 'not_a_derivation' | 'unknown_reference' | 'cycle' | 'not_a_choice' | 'clamped' | 'repeated' | 'other_mark';
  /**
   * A number written in a value, read by readNumberForm (number-form.ts): a sign, an exponent, a ratio
   * (4/3), a percent (50%), and a unit the word's table converts. A range is not one number.
   */
  export function settingNumber(written: string, units?: Readonly<Record<string, number>>): {
      value: number;
  } | {
      problem: 'not_a_number' | 'not_a_unit';
  };
  export interface SettingsProblem {
      problem: SettingsProblemKind;
      word: string;
      at: number;
      written?: string;
      used?: number | string;
  }
  export interface SettingsLine {
      schema: typeof SETTINGS_LINE_SCHEMA;
      /** The head: its mark, its word, and what its own brackets hold (?find[haggle] has the mode haggle). */
      head: {
          mark: string;
          word: string;
          mode: string;
      } | null;
      /** Every term written, in order, known or not. */
      terms: SettingsTerm[];
      /** The values of the known words, typed by the vocabulary; a quantity's value is in its base unit when it has one. */
      values: Record<string, number | string>;
      /** A quantity word's value with its unit, as written or as derived. */
      quantities: Record<string, Quantity>;
      /** A quantity word written as a derivation (@body*@scale^3), with the factor it resolved to. */
      derivations: Record<string, Derivation & {
          resolved: number;
      }>;
      /** The value of every known word as written, for writing the line back. */
      written: Record<string, string>;
      problems: SettingsProblem[];
  }
  /** The terms of a body, read one reading after another; a binding's value is the run after its colon. */
  export function readSettingsTerms(source: string, start: number, end: number): {
      terms: SettingsTerm[];
      unread: Array<{
          text: string;
          at: number;
      }>;
  };
  /** Read a settings line against a vocabulary. Line breaks read as spaces, so a line may be laid over several. */
  export function readSettingsLine(text: string, vocabulary: SettingsVocabulary): SettingsLine;
  /** Write values as a settings line, in the vocabulary's order. A number is led by %, anything else by =, unless the word names its marks. */
  export function writeSettingsLine(head: string, values: Readonly<Record<string, number | string>>, vocabulary: SettingsVocabulary): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/call-numbers" {
  /**
   * Faceted acoustic call numbers (musical-sound.ts, the kernel): slotHash's five
   * slots read as Ranganathan's PMEST facets and played as a ~240 ms stamp.
   *
   *   word (P)     three scale degrees and a root
   *   concept (M)  the modal scale
   *   body (E)     a rhythmic cell, or a chord when the line is comma-joined
   *   scene (S)    room reflection and stereo pan
   *   mode (T)     spectral brightness
   *
   * Two lines that share a slot share that facet exactly, so compareCallNumbers
   * can place them umbral, penumbral or alien on the shelf.
   */
  import { type SlotHash } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/slot-hash";
  import { type SlotReading } from "spw-release:2026.12.27/workbench/spw-seed/src/line/read";
  import type { SlotKey } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
  import { MUSICAL_SOUND_SCHEMA, type ModalScaleName } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/musical-sound";
  export type ApupaZone = 'umbral' | 'penumbral' | 'alien';
  export interface CallNumberStamp {
      schema: typeof MUSICAL_SOUND_SCHEMA;
      source: string;
      hash: SlotHash;
      /** Facet texts present on the line (word, concept, body, scene, mode). */
      facets: Record<SlotKey, string | null>;
      /** P — Personality (word): 3 scale-degree indices + base root Hz. */
      degrees: readonly [
          number,
          number,
          number
      ];
      rootHz: number;
      /** M — Matter (<concept>): modal scale family. */
      scaleName: ModalScaleName;
      /** E — Energy ({body}): rhythmic cell name, or 'chord' when comma-joined. */
      rhythmName: string;
      durations: readonly [
          number,
          number,
          number
      ];
      chordal: boolean;
      /** S — Space ((scene)): room reflection mix [0, 0.45] and stereo pan [-0.75, 0.75]. */
      roomMix: number;
      pan: number;
      /** T — Time/Qualifier ([mode]): spectral brightness [0.25, 1.0]. */
      brightness: number;
  }
  /** Build a deterministic 5-facet PMEST acoustic call number from a Spw line. */
  export function callNumberStamp(input: string | SlotReading, options?: {
      seed?: string;
      totalSeconds?: number;
  }): CallNumberStamp;
  export interface ApupaComparison {
      zone: ApupaZone;
      sharedFacets: SlotKey[];
  }
  /** Classify shelf proximity between two call numbers (Ranganathan's APUPA: umbral, penumbral, alien). */
  export function compareCallNumbers(a: CallNumberStamp, b: CallNumberStamp): ApupaComparison;
  /** Render a CallNumberStamp to mono PCM samples (~240 ms). */
  export function renderCallNumberStamp(stamp: CallNumberStamp, sampleRate?: number): Float32Array;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/earcons" {
  /**
   * Earcons: the brace sound tuned in one line of Spw, and the pairs a caret
   * leaves and enters when it moves.
   *
   * A story consumer asked for a schema that lets a blind programmer retune
   * bracket open, body aura and exit cues in under three lines of Spw. This is
   * that line:
   *
   *   ^ear{ %body[392] %frame[523] %scene[659] %step[2] %ms[45] =rough[off] }
   *
   * The marks are a story consumer's: its game's board line writes a chosen
   * texture with = and a number with % (^board{ =cues[shaped] %width[0.3] }), and
   * its proposed ear line uses the same head, so one ^ear line can hold its
   * textures and these brace settings together. A word this reader does not know,
   * such as =wap, is reported and left for the host. A term may also be led by a
   * dot, and a binding reads the same: ^ear{ body: 392, frame: 523 }.
   *
   * Each word names one setting of pairSound (pair-sound.ts). A word left out
   * keeps its default, so ^ear{} is PAIR_SOUND itself. Every number is held
   * to a range: a value outside it is clamped and reported, a value that is not
   * a number is reported and ignored, and a word this reader does not know is
   * reported and never dropped in silence. writeEarcons writes settings back as
   * the line, and reading the line again gives the same settings.
   *
   * pairMoves answers what an editor or a spell's focus handler needs when a
   * caret moves: the pairs it left, innermost first, each with the click of its
   * close; the pairs it entered, outermost first, each with the click of its
   * open; and the innermost pair it now sits in, where a host may hold a body
   * aura. How any of it sounds is the host's.
   *
   * Experimental (spw.earcons/1). The words are a first guess, and nothing here
   * has been heard.
   */
  import type { BracePair, PairLabelScan } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  import { type PairClick, type PairSoundSettings } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound";
  export const EARCONS_SCHEMA: "spw.earcons/1";
  type Range = readonly [
      number,
      number
  ];
  /** Each word, the setting it tunes, and the range its value is held to. */
  export const EARCON_WORDS: Readonly<{
      body: {
          range: Range;
          says: string;
          units: Readonly<Record<string, number>>;
      };
      frame: {
          range: Range;
          says: string;
          units: Readonly<Record<string, number>>;
      };
      scene: {
          range: Range;
          says: string;
          units: Readonly<Record<string, number>>;
      };
      step: {
          range: Range;
          says: string;
          units: {
              st: number;
          };
      };
      deepest: {
          range: Range;
          says: string;
      };
      ms: {
          range: Range;
          says: string;
          units: {
              ms: number;
              s: number;
          };
      };
      decay: {
          range: Range;
          says: string;
      };
      gain: {
          range: Range;
          says: string;
      };
      rough: {
          range: Range;
          says: string;
      };
      phrase: {
          range: Range;
          says: string;
          units: Readonly<Record<string, number>>;
      };
      voice: {
          range: Range;
          says: string;
      };
      labels: {
          range: Range;
          says: string;
      };
      rests: {
          range: Range;
          says: string;
      };
      level: {
          range: Range;
          says: string;
      };
      echo: {
          range: Range;
          says: string;
      };
      low: {
          range: Range;
          says: string;
          units: Readonly<Record<string, number>>;
      };
      high: {
          range: Range;
          says: string;
          units: Readonly<Record<string, number>>;
      };
  }>;
  export type EarconWord = keyof typeof EARCON_WORDS;
  export interface EarconProblem {
      word: string;
      /** Where the word is written in the text. */
      at: number;
      problem: 'unknown_word' | 'not_a_number' | 'not_a_unit' | 'not_a_choice' | 'clamped' | 'too_many_notes' | 'repeated' | 'unread';
      /** For clamped: what was written and what is used. */
      written?: string;
      used?: number;
  }
  export interface EarconReading {
      schema: typeof EARCONS_SCHEMA;
      settings: PairSoundSettings;
      /** The words the line set, in written order. */
      set: EarconWord[];
      problems: EarconProblem[];
  }
  /**
   * Read the earcon settings a line of Spw writes. Line breaks are read as spaces,
   * so the line may be laid over two or three lines. The word before the body is
   * not checked: ^ear, ^earcons and ear read alike.
   */
  export function readEarcons(text: string, base?: PairSoundSettings): EarconReading;
  /**
   * Write settings as one line of Spw: a number led by %, a choice (rough off) by =.
   * Only what differs from `base` is written unless `all` is set, so the defaults
   * write as ^ear{}.
   */
  export function writeEarcons(settings: PairSoundSettings, options?: {
      base?: PairSoundSettings;
      all?: boolean;
      word?: string;
  }): string;
  export interface PairMove {
      /** Pairs the caret left, innermost first, with the click of each close. */
      left: Array<{
          pair: BracePair;
          click: PairClick;
      }>;
      /** Pairs the caret entered, outermost first, with the click of each open. */
      entered: Array<{
          pair: BracePair;
          click: PairClick;
      }>;
      /** The innermost pair the caret now sits in, where a host may hold an aura; null at the top. */
      within: BracePair | null;
  }
  /**
   * The pairs a caret leaves and enters moving from one offset to another. A move
   * inside one pair is silent; a move back reverses both lists. Pairs that cross
   * are each listed once, ordered by where they open.
   */
  export function pairMoves(scan: PairLabelScan, from: number, to: number, settings?: PairSoundSettings): PairMove;
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/measure" {
  /**
   * Measures of rendered samples, the numbers every law about the brace sound is
   * stated in: how strongly one frequency sounds, how much of a click's energy
   * lies inside a band, its RMS level, how its energy falls over time, and how far
   * apart two clicks' spectra are. A host can hold its own tuning to the same
   * numbers (a click a small speaker can play, kinds a listener could tell apart)
   * without an ear, and none of them says how anything sounds.
   *
   * Arithmetic only; the sample rate is passed, never assumed.
   */
  /** Squared magnitude of one frequency in the samples (Goertzel). */
  export function power(samples: Float32Array, hertz: number, sampleRate: number): number;
  /** How strongly one frequency sounds, per sample: the square root of its power over the length. */
  export function amplitude(samples: Float32Array, hertz: number, sampleRate: number): number;
  /** Share of the energy between two frequencies, measured on a 10 Hz grid up to 20 kHz. */
  export function bandShare(samples: Float32Array, low: number, high: number, sampleRate: number): number;
  /** Root mean square of the samples. */
  export function rms(samples: Float32Array): number;
  export function energy(samples: Float32Array): number;
  /** Share of the energy in the first `seconds`. */
  export function onsetShare(samples: Float32Array, seconds: number, sampleRate: number): number;
  /** The sample by which half the energy has sounded. */
  export function halfEnergyAt(samples: Float32Array): number;
  /** Power at log-spaced frequencies from 80 Hz to 8 kHz, scaled to length one. */
  export function spectrum(samples: Float32Array, sampleRate: number, bins?: number): number[];
  /** Distance between two spectra scaled to length one: 0 for the same shape, up to √2. */
  export const spectralDistance: (a: readonly number[], b: readonly number[]) => number;
  /** Energy-weighted spectral centroid in hertz, measured on a 25 Hz grid from 50 Hz to 10 kHz. */
  export function spectralCentroid(samples: Float32Array, sampleRate: number): number;
  /**
   * Difference in spectral centroid (Hz) between the second half and first half
   * of a click: positive for a rising contour, negative for a falling contour.
   */
  export function contourSlope(samples: Float32Array, sampleRate: number): number;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/modal-sound" {
  /**
   * A second voice for the brace sound, modelled on struck objects. A host picks
   * it in the ear line with =voice[modal]; without that word every click renders
   * the samples it rendered before.
   *
   * Measured on the first voice's samples (spoken-form, 2026-11-13): a frame at
   * depth d and a scene at depth d + 2 were the same click, because kind and depth
   * shared one dial; a labeled click sat up to 7.8 dB below a bare one; a close,
   * being its open backward, held none of its energy in its first 10 ms; and a
   * low bare click, a pure sine, held almost none of its energy where a small
   * speaker plays. This voice answers each by construction:
   *
   *   kind     a texture: the ratios at which a struck object of that shape rings.
   *            { } rings as a free bar (a wood block), [ ] as a plucked string
   *            (whole-number ratios), ( ) as a round drum skin. Kinds differ in the
   *            shape of their spectrum, so depth can keep the pitch dial alone.
   *   depth    the pitch, lowered by step as before.
   *   label    a phrase of up to three short notes from its letters, on a
   *            pentatonic ladder above the click's pitch. An open plays the phrase
   *            and then its strike; a close plays its strike and then the phrase
   *            backward, so a close is its open's events in reverse order, and a
   *            mirrored close label is heard as the retrograde it is written as.
   *   close    struck too, and damped harder, as a hand stopping what rang.
   *   level    every click is scaled to one RMS, written in dB in the ear line.
   *
   * The ratios are textbook idealisations (a free-free bar's first modes, the
   * zeros of Bessel functions for a membrane, the harmonic series for a string),
   * kept to their first few modes. The strengths are not: they say where the
   * object is struck or plucked, and were chosen so the first mode is weaker than
   * the second, as a hard mallet near a bar's end or a pluck near a string's end
   * makes it. That moves a low click's energy up to where a small speaker plays:
   * measured, every bare click at depths 0 to 6 holds at least 0.85 of its energy
   * between 300 and 3,000 Hz, where the first voice's lowest held 0.027. They are a
   * model, not a recording, and nothing here has been heard.
   *
   * Every function is arithmetic on numbers; no audio interface is touched.
   */
  import type { BraceKind } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  import type { PairClick, PairSoundSettings } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound";
  export { rms } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/measure";
  /** One texture: mode ratios to the pitch, each mode's strength, and how much faster each higher mode dies. */
  export interface Texture {
      name: string;
      ratios: readonly number[];
      strengths: readonly number[];
      /** A mode at ratio r dies r ** damping times faster than the first. */
      damping: number;
  }
  export const TEXTURES: Readonly<Record<BraceKind, Texture>>;
  /** Semitones above the click's pitch that a label's letters choose from: two octaves of a pentatonic scale. */
  export const PHRASE_LADDER: readonly number[];
  /**
   * The level a click is scaled to when the ear line names none, in dB of full scale (RMS). A struck, damped close
   * puts its energy into a few milliseconds, so its peak sits up to 23.6 dB above its RMS (measured over the three
   * kinds, depths 0 to 6, labeled and bare, paired and not); -24 leaves every click its headroom.
   */
  export const MODAL_LEVEL_DB = -24;
  /** The rungs of the ladder a label's letters choose: up to three, from its first, middle and last letters. */
  export function labelPhrase(label: string): number[];
  /** One sounding event inside a click: a texture struck at a pitch, at a time. */
  export interface ModalEvent {
      role: 'strike' | 'note';
      /** Seconds from the start of the click. */
      at: number;
      seconds: number;
      hertz: number;
      /** Relative loudness before the click is levelled. */
      weight: number;
      /** Multiplies how fast every mode dies. */
      damping: number;
      /** A second, inharmonic partial for an edge with no partner, as a ratio of the pitch; 0 for none. */
      rough: number;
  }
  /** The events of one click, in the order they sound. A close's events are its open's in reverse order. */
  export function modalEvents(click: PairClick, settings: PairSoundSettings): ModalEvent[];
  /** The samples of one click in the modal voice, scaled to the ear line's level. */
  export function renderModalClick(click: PairClick, sampleRate: number, settings: PairSoundSettings): Float32Array;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/musical-sound" {
  /**
   * Musical projections of a Spw line, beside the structural voices (pair-sound,
   * modal-sound, wayfind-sound). Three experiments share this kernel:
   *
   *   call-numbers.ts    Faceted acoustic call numbers: slotHash's five slots
   *                      (word, concept, body, scene, mode) on five musical axes
   *                      (melodic cell, modal scale, rhythm, room and azimuth,
   *                      brightness), with Ranganathan's APUPA shelf proximity
   *                      (umbral, penumbral, alien) for ~240 ms rail scrubbing.
   *   seam-cantus.ts     The polyphonic seam (navigation.spw ^"art_music"): a
   *                      comma list as a chord, a semicolon sequence in turn, a
   *                      movement (~>) as a glide, over a depth-0 cantus firmus
   *                      that an outline and the whole line share.
   *   solfege-palace.ts  Spw solfege: (operator × wall × edge) as one-syllable
   *                      vocables through a two-formant vocal tract; and an
   *                      acoustic memory palace (#:domain › #>anchor › ^frame ›
   *                      keys) whose masked pegs become rests for recall.
   *
   * The kernel holds what they share: the schema id, the modal scales, one
   * leveller and one word hash. Pure arithmetic on numbers; deterministic;
   * browser-safe. Experimental (spw.musical-sound/1); nobody has listened.
   */
  export const MUSICAL_SOUND_SCHEMA: "spw.musical-sound/1";
  export type ModalScaleName = 'lydian' | 'dorian' | 'mixolydian' | 'pentatonic' | 'hijaz' | 'whole_tone' | 'fifths';
  export const MODAL_SCALES: Readonly<Record<ModalScaleName, readonly number[]>>;
  /** The scales a hash may pick; fifths is kept for a line with no concept. */
  export const SCALE_CHOICES: readonly ModalScaleName[];
  /** Scale samples to an RMS level in dB of full scale, holding the peak under music's ceiling. */
  export function levelToDb(samples: Float32Array, targetDb?: number): Float32Array;
  /** FNV-1a of a word, unmixed, reduced to an index below `mod`. */
  export function hashWordToIndex(word: string, mod: number): number;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound" {
  /**
   * A click for every brace, with a timbre that follows the pair's label.
   *
   * A sighted reader matches a close to its open by indentation. A listener has
   * nothing but order, so a close has to sound like the open it answers. This
   * turns a pair-label scan into a list of clicks, each a small set of numbers a
   * host can hand to an oscillator or render to samples here:
   *
   *   kind    the pitch: { } [ ] and ( ) sit on three notes of one chord
   *   depth   a pair inside another sounds a step lower, to a floor
   *   label   the timbre: which overtones sound, and how strongly, from the
   *           label's letters; a bare pair is one pure tone
   *   edge    an open is struck and dies away; a close is the same sound
   *           backward, swelling to its stop
   *   paired  an edge with no partner carries a rough second tone
   *
   * So an open and its close hold the same overtones in the same strengths, two
   * labels differ in timbre, and a missing partner can be heard. A surface, or
   * any stretch a host wants bounded, starts with a short rising phrase and
   * stops with the same phrase backward.
   *
   * Everything is arithmetic on numbers: no audio interface is touched, so the
   * same plan runs in a browser, a worker or a test. renderClick and
   * renderPairSound return samples between -1 and 1, and wavBytes wraps samples
   * as a file a host may save or play.
   *
   * Experimental: whether a sound on a brace is a reading of it or a decoration
   * is a trial (wonder_trial_modality), and spw.pair-sound/1 may change. The
   * numbers are a first guess. Nothing here was heard by anyone.
   */
  import type { BraceKind, PairLabelScan } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  import type { GapClass } from "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps";
  export const PAIR_SOUND_SCHEMA: "spw.pair-sound/1";
  /** How many overtones a label may colour, above the pure tone every click has. */
  export const OVERTONES = 5;
  export interface PairSoundSettings {
      /** The pitch of each kind at depth zero, in hertz: three notes of one chord. */
      pitch: Readonly<Record<BraceKind, number>>;
      /** How far one depth lowers the pitch, in semitones, and the deepest depth that still lowers it. */
      stepPerDepth: number;
      deepest: number;
      /** How long a click lasts, in seconds, and how fast it dies away (larger is shorter). */
      seconds: number;
      decay: number;
      /** The loudest a click may be, of 1. */
      gain: number;
      /** The rough tone an unpaired edge carries, as a ratio of its pitch. */
      rough: number;
      /** The start phrase, in hertz, each note one click long; the stop phrase is the same notes backward. */
      phrase: readonly number[];
      /**
       * Which voice renders a click: the first voice (a tone and overtones, a close its open backward),
       * the modal voice (modal-sound.ts: kind as a texture, a label as a phrase, a struck close, one level),
       * or the wayfind voice (wayfind-sound.ts: material + onset excitation, rising/falling contour,
       * depth medium filter, whole-label phrase, optional span echo). Absent is the first.
       */
      voice?: 'click' | 'modal' | 'wayfind';
      /** Whether the modeled voices play a label melody. Speech can carry the name instead. */
      labels?: 'melody' | 'off';
      /** The modal/wayfind voice's level, RMS in dB of full scale. Absent is MODAL_LEVEL_DB. */
      level?: number;
      /** Span echo strength (0 to 1) for multi-line opens in the wayfind voice. Absent is 0 (none). */
      echo?: number;
      /** Listener's usable low frequency edge in hertz (advisory for band checks). */
      low?: number;
      /** Listener's usable high frequency edge in hertz (advisory for band checks). */
      high?: number;
      /** How clicks are set apart: even (one gap) or gaps (each click's rest from the source's spacing, rests.ts). Absent is even. */
      rests?: 'even' | 'gaps';
  }
  export const PAIR_SOUND: PairSoundSettings;
  export interface PairClick {
      /** Offset and one-based line of the brace. */
      at: number;
      line: number;
      kind: BraceKind;
      edge: 'open' | 'close';
      label?: string;
      /** Whether the edge found its partner. */
      paired: boolean;
      depth: number;
      /** Lines from the pair's open to its close; 0 on one line and on an edge with no partner. */
      span: number;
      /** The pure tone, in hertz. */
      pitch: number;
      /** Strength of each overtone above the pure tone, 0 to 1: the label's timbre. All zero on a bare pair. */
      timbre: number[];
      seconds: number;
      gain: number;
      /** The strongest vacuum the source crosses since the brace before (rests.ts withRests); absent until a host reads it. */
      rest?: GapClass;
  }
  export interface PairSound {
      schema: typeof PAIR_SOUND_SCHEMA;
      /** One click per brace, in source order. */
      clicks: PairClick[];
      /** The phrase a host plays before the first click, and after the last. */
      start: number[];
      stop: number[];
  }
  /**
   * A label's timbre: the strength of each overtone, in quarters. A bare pair has
   * none. Every label sounds at least one overtone, so no label is taken for a
   * bare pair, and the same letters always give the same timbre.
   */
  export function labelTimbre(label?: string): number[];
  /** The clicks of a scan, in source order, with the phrases that bound them. */
  export function pairSound(scan: PairLabelScan, settings?: PairSoundSettings): PairSound;
  /** The samples of one click. In the first voice a close is its open's samples backward; =voice[modal] and =voice[wayfind] render as their modules say. */
  export function renderClick(click: PairClick, sampleRate?: number, settings?: PairSoundSettings): Float32Array;
  /** The samples of a phrase: its notes struck one after another. */
  export function renderPhrase(notes: readonly number[], sampleRate?: number, settings?: PairSoundSettings): Float32Array;
  export interface RenderOptions {
      sampleRate?: number;
      /** Silence between two clicks, in seconds. Default 0.09. Under =rests[gaps] it is the open rest, and the other classes scale it. */
      gap?: number;
      /** Whether the start and stop phrases are played. Default true. */
      phrases?: boolean;
      settings?: PairSoundSettings;
  }
  /** A whole plan as samples: the start phrase, every click in order with a gap between, the stop phrase. */
  export function renderPairSound(sound: PairSound, options?: RenderOptions): Float32Array;
  /** Samples as a 16-bit mono WAV file. */
  export function wavBytes(samples: Float32Array, sampleRate?: number): Uint8Array;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/region-resonance" {
  /**
   * The named-container relations of two regions (../container-relations.ts),
   * sounded. Each container carries the clicks of its open and close, labeled
   * with its identifier: a shared landmark sounds once, and a change crosses out
   * of the old form and into the new.
   */
  import { type ContainerReading, type ContainerRelation, type NamedContainer } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/container-relations";
  import { type PairClick, type PairSoundSettings } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound";
  export interface RegionContainer extends NamedContainer {
      open: PairClick;
      close: PairClick;
  }
  export type ResonanceRegion = ContainerReading<RegionContainer>;
  export type ResonanceRelation = ContainerRelation<RegionContainer>;
  export interface RegionResonance {
      reference: ResonanceRegion;
      candidate: ResonanceRegion;
      /** Null when either input cannot describe a tree of paired braces. */
      relations: ResonanceRelation[] | null;
  }
  /** A shared landmark sounds once. A change crosses out of the old form and into the new. */
  export function resonanceClicks(relation: ResonanceRelation): PairClick[];
  /** Prepare a region for repeated comparisons using the same cue settings. */
  export function readResonanceRegion(source: string, settings?: PairSoundSettings): ResonanceRegion;
  /** Compare two prepared regions; the relations are container-relations.ts's, carrying clicks. */
  export function compareResonanceRegions(reference: ResonanceRegion, candidate: ResonanceRegion): RegionResonance;
  export function regionResonance(referenceSource: string, candidateSource: string, settings?: PairSoundSettings): RegionResonance;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/rests" {
  /**
   * Rests from the source's spacing. Glyph physics reads space and newline as the
   * vacuum class, and its senses table gives vacuum one percept in sound:
   * "silence between: a gap is a rest as long as the gap" (docs/theory/spw/
   * glyph-physics.spw ^["senses"]). Until this, every click was set apart by one
   * fixed gap, so a pair written on one line and a pair split by a blank line
   * sounded alike: the spacing dimension collapsed with no reason given.
   *
   * Each click carries the strongest vacuum the source crosses since the brace
   * before it, in the lexer's own gap classes (lexer/gaps.ts: tight, open,
   * cadence, episode), and a renderer under =rests[gaps] scales its gap by that
   * class. Each class doubles the rest of the one below it, as a pause grows
   * with the boundary it marks (a word, a phrase, an utterance, a paragraph) and
   * as glyph physics reads doubling: the same relation with more of it.
   *
   * Off by default: =rests[even] is the sound the owner first heard.
   */
  import { type GapClass } from "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps";
  import type { PairSound } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound";
  /** How many of the renderer's gap each vacuum class rests for: each class doubles the one below. */
  export const REST_SCALE: Readonly<Record<GapClass, number>>;
  /**
   * For each offset, the strongest gap class the source crosses since the offset
   * before it (from the start of the text for the first). Offsets in order.
   */
  export function restsBetween(source: string, offsets: readonly number[]): GapClass[];
  /** The sound with each click carrying the rest before it, read from the text it was scanned from. */
  export function withRests(source: string, sound: PairSound): PairSound;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/seam-cantus" {
  /**
   * The polyphonic seam and cantus firmus (musical-sound.ts, the kernel;
   * navigation.spw ^"art_music"): a comma list sounds as a chord with a 12 ms
   * strum, a semicolon sequence steps in turn, a movement (~>) glides from part
   * to part, and a depth-0 pedal holds under the body so an outline
   * (maxDepth: 1) and the whole line share one harmonic spine.
   */
  export interface SeamVoiceNote {
      role: 'cantus' | 'part' | 'glide' | 'cadence';
      label: string;
      depth: number;
      at: number;
      seconds: number;
      startHz: number;
      endHz: number;
      gain: number;
  }
  export interface SeamRenderOptions {
      sampleRate?: number;
      /** Maximum depth rendered (e.g. 1 for outline, Infinity for whole). */
      maxDepth?: number;
      /** Include prolonged depth-0 cantus firmus pedal + closing cadence. Default true. */
      withCantus?: boolean;
      /** Override total body window in seconds so outline and whole align sample-for-sample. */
      bodyDurationSec?: number;
  }
  /** Build the polyphonic note schedule for a Spw line (seam + cantus firmus). */
  export function seamAndCantusNotes(source: string, options?: SeamRenderOptions): {
      rootHz: number;
      totalSec: number;
      notes: SeamVoiceNote[];
  };
  /** Render a Spw line with polyphonic seam timing (',' chord vs ';' sequence vs '~>' glide) and cantus firmus. */
  export function renderSeamAndCantus(source: string, options?: SeamRenderOptions): Float32Array;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/signal" {
  /**
   * The arithmetic every voice shares: a word's hash and a level.
   *
   * Each voice used to carry its own copy (pair-sound, wayfind-sound, modal-sound,
   * musical-sound and spw hear). They differ only in what a voice chooses: the
   * hash's starting basis, whether its bits are mixed, and how much headroom a
   * level keeps under full scale. Those choices stay with each voice, named.
   */
  /** The FNV-1a 32-bit offset basis. */
  export const FNV_BASIS = 2166136261;
  /** FNV-1a over a string's UTF-16 code units, as an unsigned 32-bit number. */
  export function fnv1a(text: string, basis?: number): number;
  /**
   * FNV-1a with its bits mixed afterwards. Multiplication only carries upward,
   * so plain FNV-1a's low bits see only the low bits of each character; a voice
   * that reads a small remainder of the hash (a label's timbre, a contour rung)
   * mixes the high bits down first.
   */
  export function mixedFnv1a(text: string, basis?: number): number;
  /**
   * Headroom under full scale for each kind of material. A short click may come
   * nearest the edge; layered music keeps a little more; speech decoded from
   * another program keeps the most, since its peaks are not ours to shape.
   */
  export const PEAK_CEILING: Readonly<{
      click: 0.99;
      music: 0.98;
      speech: 0.95;
  }>;
  /**
   * Scale samples in place to an RMS level in dB of full scale. A level that
   * would push the peak past the ceiling is lowered to the ceiling instead, so
   * the sound is the quieter for it and never clips. Silence is left as it is.
   */
  export function levelRms(samples: Float32Array, targetDb: number, ceiling: number): Float32Array;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/solfege-palace" {
  /**
   * Spw solfege and the acoustic cloze memory palace (musical-sound.ts, the
   * kernel).
   *
   *   spwSolfege         (operator × container wall × edge) as one-syllable
   *                      vocables, Konnakol and Canntaireachd style: the act
   *                      gives the consonant, the wall the vowel, a close ends
   *                      on t; renderSolfegeAudio voices them through F1 and F2.
   *   clozePalace        #:domain › #>anchor › ^frame › keys as a walk: a
   *                      landmark phrase for the anchor, a room drone, a peg per
   *                      key; a masked peg is a rest with a faint tick.
   */
  import { type ModalScaleName } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/musical-sound";
  export interface SolfegeSyllable {
      syllable: string;
      operator: string;
      wall: '{' | '(' | '[' | '<' | '';
      edge: 'open' | 'close' | 'atom';
      f1: number;
      f2: number;
      pitchHz: number;
      durationSec: number;
  }
  /** Convert a Spw expression into subvocalizable 1-syllable Konnakol/Canntaireachd vocables. */
  export function spwSolfege(source: string): SolfegeSyllable[];
  /** Synthesize formant-shaped vocal syllables for a SolfegeSyllable sequence. */
  export function renderSolfegeAudio(syllables: readonly SolfegeSyllable[], sampleRate?: number): Float32Array;
  export interface PalacePeg {
      index: number;
      key: string;
      gloss: string;
      degreeSemitones: number;
      pitchHz: number;
      atSec: number;
      durationSec: number;
      cloze: boolean;
  }
  export interface ClozePalace {
      anchor: string;
      domain: string;
      scaleName: ModalScaleName;
      room: string;
      rootHz: number;
      totalSec: number;
      landmarkRungs: number[];
      pegs: PalacePeg[];
  }
  /**
   * Build a 4-tier Acoustic Memory Palace from a Spw surface (#:domain -> #>anchor -> ^frame -> keys),
   * masking any peg indices in `clozeIndices` into rhythmic rests for active recall.
   */
  export function clozePalace(source: string, options?: {
      clozeIndices?: readonly number[];
      rootHz?: number;
      pegSeconds?: number;
  }): ClozePalace;
  /** Render a ClozePalace walk to mono PCM audio: landmark bell + modal room pedal + pentatonic pegs (or cloze rests). */
  export function renderClozePalaceAudio(palace: ClozePalace, sampleRate?: number): Float32Array;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/wayfind-sound" {
  /**
   * A third voice for the brace sound (=voice[wayfind]), built from the channel
   * separation of docs/theory/spw/wayfinding.spw after the 2026-11-30 listening.
   *
   * One part of the structure per dial:
   *
   *   kind       material — mode ratios plus a brief physical excitation burst
   *              (mallet tap for { } wood bar, crisp pluck for [ ] string,
   *              thump for ( ) membrane, crystalline ping for < > glass).
   *   edge       action + contour — an open is struck and glides upward (+3 st),
   *              ringing out; a close glides downward (-3 st) and is damped hard
   *              (2.8x) so its energy stops crisply. Direction is audible inside
   *              one click without holding earlier pitches in memory.
   *   depth      medium — a 1-pole low-pass filter whose cutoff drops with depth
   *              (open air at depth 0, one wall, two walls...) while keeping
   *              energy inside 300–3,000 Hz for small speakers.
   *   label      a 1-to-3 note phrase over a 15-rung ladder derived from the
   *              whole label (first letter, interior/vowel hash, final+length
   *              hash), so single-letter edits like cat vs cut and shared ends
   *              like thursday vs topography sound distinct. Open plays phrase
   *              then strike; close plays strike then phrase backward.
   *   span       optional echo (%echo in the ear line): a multi-line open carries
   *              a quieter repeat whose lag grows monotonically with span up to
   *              a ceiling; a one-line pair carries none.
   *   unpaired   a rough inharmonic partial (settings.rough) that interrupts.
   *   level      RMS-levelled to %level (default -24 dB) with peak headroom.
   *
   * Pure arithmetic on numbers; deterministic (seeded PRNG for excitation); no
   * audio interface is touched.
   */
  import type { BraceKind } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  import { type Texture } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/modal-sound";
  import type { PairClick, PairSoundSettings } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound";
  export type WayfindKind = BraceKind | '<';
  export type ExcitationKind = 'mallet' | 'pluck' | 'thump' | 'ping';
  export interface WayfindTexture extends Texture {
      excitation: ExcitationKind;
      /** Length of the onset excitation burst in seconds. */
      excitationSeconds: number;
      /** Relative mix of the onset excitation burst. */
      excitationMix: number;
      /** Low-pass cutoff of the excitation burst in hertz. */
      excitationCutoff: number;
  }
  export const WAYFIND_TEXTURES: Readonly<Record<WayfindKind, WayfindTexture>>;
  /** Two octaves of a diatonic ladder (15 rungs) for label phrases. */
  export const WAYFIND_LADDER: readonly number[];
  /**
   * A label's phrase in semitones above the click's pitch: 1 to 3 notes derived
   * from the whole label so interior changes (cat vs cut) and shared ends
   * (thursday vs topography) produce distinct contours.
   */
  export function wayfindLabelPhrase(label: string): number[];
  /** Medium low-pass cutoff (Hz) for a nesting depth: open air at 0, progressively muffled deeper. */
  export function mediumCutoff(depth: number): number;
  /** Echo delay (seconds) for a multi-line span: 0 for single-line, monotonically increasing to ceiling. */
  export function spanEchoLag(span: number): number;
  export interface WayfindEvent {
      role: 'strike' | 'note' | 'echo';
      at: number;
      seconds: number;
      /** Starting pitch of the event, in hertz. */
      startHertz: number;
      /** Ending pitch of the event, in hertz (equals startHertz for notes). */
      endHertz: number;
      weight: number;
      damping: number;
      rough: number;
      withExcitation: boolean;
  }
  /** The sounding events of one wayfind click. Open rises and rings; close falls and stops. */
  export function wayfindEvents(click: PairClick, settings: PairSoundSettings): WayfindEvent[];
  /** Render one click in the wayfind voice: material, contour, medium filter, and RMS levelling. */
  export function renderWayfindClick(click: PairClick, sampleRate: number, settings: PairSoundSettings): Float32Array;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/wayfind" {
  /**
   * Wayfinding timelines for sound and speech (docs/theory/spw/wayfinding.spw),
   * built on the structural names and addresses in ../address.ts:
   *
   *   saidWithClicks One ordered list of a line's spoken clauses and its brace
   *                  clicks, with every click sitting between two clauses (never
   *                  inside a clause's span) and carrying its pair's name.
   *   caretWalkCues  A caret walked across every brace boundary of a text,
   *                  reporting pairMoves crossings and the address at each stop.
   *
   * Browser-safe: pure functions over text, pair-labels, spoken and pair-sound.
   */
  import { type SurfaceAddress } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/address";
  import { type SpokenClause, type SpokenOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/spoken";
  import { type PairMove } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/earcons";
  import { type PairClick, type PairSoundSettings } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/sound/pair-sound";
  export const SAID_WITH_CLICKS_SCHEMA: "spw.said-with-clicks/1";
  export type SaidWithClickItem = {
      kind: 'clause';
      clause: SpokenClause;
  } | {
      kind: 'click';
      click: PairClick;
      pairName?: string;
  };
  export interface SaidWithClicks {
      schema: typeof SAID_WITH_CLICKS_SCHEMA;
      source: string;
      items: SaidWithClickItem[];
      clauses: SpokenClause[];
      clicks: PairClick[];
  }
  /**
   * Interleave a line's spoken clauses and its brace clicks into one ordered list.
   * Every click sits between two clauses — never inside a clause's [start, end)
   * span — and carries its resolved pair name so a close can be named aloud.
   */
  export function saidWithClicks(source: string, options?: {
      settings?: PairSoundSettings;
      spoken?: SpokenOptions;
  }): SaidWithClicks;
  export interface CaretWalkStep {
      from: number;
      to: number;
      move: PairMove;
      /** Names of pairs left, innermost first. */
      leftNames: string[];
      /** Names of pairs entered, outermost first. */
      enteredNames: string[];
      /** True when more than 3 pairs were crossed at once (wayfinding.spw: collapse to address). */
      collapsed: boolean;
      address: SurfaceAddress;
  }
  /**
   * Walk a caret across every brace boundary of `source`, returning the pairMoves
   * crossing and address at each step (wayfinding.spw caret_walk probe).
   */
  export function caretWalkCues(source: string, settings?: PairSoundSettings): CaretWalkStep[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/spoken" {
  /**
   * A line said in names: every mark by the name a reader gives it, every slot by
   * its name, every join by its name, and a body that holds another pair closed
   * aloud.
   *
   * A screen reader at its default punctuation says ~garden[care]{seed, water} as
   * "garden care seed water": the mark, the slots and the join are gone. This
   * reads the same line through the slot reader (line/read.ts) and gives it back
   * as clauses, each with the span it says, and as one string a host can use as
   * an accessible name:
   *
   *   potential garden, mode care, definition, list of 2: seed, water
   *
   * Three lines that differ only in their join are said differently, a nested
   * body says where it ends ("end garden"), and a pair label is said as the
   * body's name on both ends. Every written character that is not a space lies
   * inside a clause's span, so nothing written goes unsaid; what the slot reader
   * left unread is said as written and counted.
   *
   * The words come from tables a host may replace (names, in options). The
   * defaults are the reader names of docs/theory/spw/operators.spw and the slot
   * reader's own words for a join. No connective words are added: a line is said
   * in the names of its parts.
   *
   * Experimental: how a line is best said is for a listener to judge
   * (wonder_trial_said), and spw.spoken/1 may change. Nothing here was heard.
   */
  import { type JoinMark, type PairKey, type Separator } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
  export const SPOKEN_SCHEMA: "spw.spoken/1";
  /** The words a line is said in. */
  export interface SpokenNames {
      /** A leading mark, longest first: '~' potential, '#>' anchor. */
      marks: Readonly<Record<string, string>>;
      /** The four pairs. */
      slots: Readonly<Record<PairKey, string>>;
      /** What a body's parts are joined by; '' is parts set beside each other. */
      joins: Readonly<Record<Separator, string>>;
      /** A mark between two lines. */
      bonds: Readonly<Record<JoinMark, string>>;
      /** Said before a body's name when it closes. */
      end: string;
      /** Said before a pair label. */
      labeled: string;
      /** Said before a key, before what follows a key, and before what no slot read. */
      key: string;
      unread: string;
      charge: string;
  }
  /** Slots by the names a reader gives them: mode, definition, scene, concept. */
  export const SPOKEN_NAMES: SpokenNames;
  /** Slots by the keys a consumer's slot reader has used: mode, body, scope, projection. */
  export const SPOKEN_NAMES_SITE: SpokenNames;
  export type SpokenRole = 'charge' | 'mark' | 'word' | 'key' | 'slot' | 'join' | 'label' | 'bond' | 'end' | 'unread';
  export interface SpokenClause {
      role: SpokenRole;
      /** What is said. Clauses are in the order they are said: a join is named before its first part. */
      says: string;
      /** The written text this clause says, [start, end) in the source. An end clause has the close brace. */
      start: number;
      end: number;
      /** How many bodies of the line this clause sits in. */
      depth: number;
      /** For a slot or an end: which pair. */
      slot?: PairKey;
      /** For a join: how many parts follow. */
      parts?: number;
      /** For a slot: the offset just past its close, so what lies before it is the slot's own. */
      through?: number;
  }
  export interface SpokenLine {
      schema: typeof SPOKEN_SCHEMA;
      source: string;
      clauses: SpokenClause[];
      /** The clauses as one string, for an accessible name or a text face. */
      text: string;
      /** Written spans another clause speaks for: the separators of a named join, a body's close when no end is said. */
      implied: Array<[
          number,
          number
      ]>;
      /** Characters no slot read, said as written. */
      unread: number;
      /** The deepest body said. */
      depth: number;
  }
  export interface SpokenOptions {
      names?: SpokenNames;
      /** When a body's close is said: where it held another pair (the default), always, or never. */
      ends?: 'nested' | 'all' | 'none';
      /** Whether a join says how many parts it has. Default true. */
      counts?: boolean;
      /** How a written word is said. The default says an underscore as a gap: kept_place is said kept place. */
      word?: (written: string) => string;
  }
  /**
   * Say the first line of `text`. Later lines are not read: a surface is said a
   * line at a time, by whatever walks it.
   */
  export function spokenLine(text: string, options?: SpokenOptions): SpokenLine;
  /** Offsets of written characters that are not space, lie in no clause, and are spoken for by none: written and not said. */
  export function unsaid(line: SpokenLine): number[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/structural-edit" {
  /**
   * Structural editing: what an editor needs to move by the tree and keep a
   * labeled pair whole while a person types.
   *
   * selectionSpans gives, for a caret, the spans an "expand selection" walks
   * through: the word the caret is in, then each node that holds it, outward, each
   * one strictly larger than the last, with the space at a span's ends trimmed so
   * a selection never starts or ends on a gap. It reads parse columns, where the
   * nodes holding a row are its parent chain.
   *
   * pairLabelEdits gives, for a caret on or inside a labeled pair, the two places
   * its label is written when they must change together (an open and a repeated
   * close), and the edits that switch a close between its repeated and mirrored
   * spellings or give a labeled open's bare close its label. It reads the
   * pair-label scan, so it never changes how the parser reads the text.
   *
   * Experimental (spw.structural-edit/1).
   */
  import { type ParseColumns } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/columns/parse-columns";
  import { type BracePair, type PairLabelScan } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/pair-labels";
  export const STRUCTURAL_EDIT_SCHEMA: "spw.structural-edit/1";
  export interface EditSpan {
      start: number;
      end: number;
  }
  export interface TextEdit extends EditSpan {
      newText: string;
  }
  export interface PairLabelAction {
      title: string;
      edits: TextEdit[];
  }
  export interface PairLabelEdits {
      /** The pair the caret is on or in, innermost labeled one first. */
      pair: BracePair | null;
      /** The label as written on the open and on a repeated close; empty when the two are not written alike. */
      linked: EditSpan[];
      actions: PairLabelAction[];
  }
  /** The spans an expand-selection walks through for a caret, innermost first. */
  export function selectionSpans(text: string, offset: number, tree?: ParseColumns | null): EditSpan[];
  /** For a caret on or inside a labeled pair: what must change together, and the edits that reshape its close. */
  export function pairLabelEdits(text: string, offset: number, scan?: PairLabelScan): PairLabelEdits;
  /** Apply edits to text, latest first, so earlier offsets stay true. Edits must not overlap. */
  export function applyTextEdits(text: string, edits: TextEdit[]): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/experimental/syntax-catalog" {
  /**
   * Experimental / plan-syntax catalog — greppable reference ids.
   *
   * These make plan-surface syntax (σ-chain, dialects, =exp, …) **referenceable**
   * by tests, LSP hover, and CLI without implying full runtime execution.
   *
   * runtimeHook:
   *   none  — documentation / plan only
   *   lint  — may produce warnings or diagnostics
   *   lower — may compile toward MutationRule / SemanticEdit later
   *   parse — observed by parse()/scan today
   */
  export type ExpRuntimeHook = 'none' | 'lint' | 'lower' | 'parse';
  export type ExpStatus = 'proposed' | 'partial' | 'implemented';
  export interface SyntaxCatalogEntry {
      id: string;
      status: ExpStatus;
      /** Optional dialect product surface */
      dialect?: string;
      /** docs or plan path (repo-relative) */
      docs: string;
      runtimeHook: ExpRuntimeHook;
      /** One-line description for hover / spw exp show */
      summary: string;
  }
  /** Canonical catalog — keep ids stable; plans may cite with =exp[ id: … ]. */
  export const SYNTAX_CATALOG: readonly SyntaxCatalogEntry[];
  export function getSyntaxCatalogEntry(id: string): SyntaxCatalogEntry | undefined;
  export function listSyntaxCatalog(filter?: {
      status?: ExpStatus;
      dialect?: string;
      runtimeHook?: ExpRuntimeHook;
  }): SyntaxCatalogEntry[];
  /** Format a catalog entry as markdown for hover. */
  export function formatCatalogEntryMarkdown(entry: SyntaxCatalogEntry): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/bullets" {
  /**
   * Bullet Parser
   *
   * Line-level prose items: .. <expression|text>
   *
   * Separated from expressions.ts because bullets are a presentation
   * concern (literate-style line items) distinct from the core
   * expression/operation/term grammar.
   */
  import type { BulletNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Stream entry: `>>[2026-07-27 13:15] observe — text`
   *
   * `.agents/plans/*​/wip.spw` records development streams this way. `>>` lexes as
   * STREAM_CLOSE, so this only applies where no `<<` is open — inside stream
   * bounds the token still closes the stream. Requires the marker to start its
   * line, which a closing `>>` on its own line does too; `streamDepth` is what
   * separates them.
   */
  export const streamEntryNode: Parser<BulletNode>;
  /**
   * Bullet item: .. <expression>
   */
  export const bulletNode: Parser<BulletNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/containers" {
  /**
   * Container Parsers
   *
   * Frame [], Body {}, Scope ()
   */
  import type { FrameNode, BodyNode, ScopeNode, NRangeNode, StreamNode, CapsuleNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Frame: "[" content "]"
   */
  export const frameNode: Parser<FrameNode>;
  /**
   * Body: "{" sequence "}"
   */
  export const bodyNode: Parser<BodyNode>;
  /**
   * Scope: "(" (identifier ":")? sequence ")"
   */
  export const scopeNode: Parser<ScopeNode>;
  /**
   * N-range: "(( expression? ))" — empty `(())` is structured empty occupancy.
   * Document line ranges use path fragments (`#:L12-L28`), not n-range Bounds.
   */
  export const nrangeNode: Parser<NRangeNode>;
  /**
   * Stream boundary: "<< sequence >>" "@sink"?
   */
  export const streamNode: Parser<StreamNode>;
  /**
   * Capsule: "<" (atom frame? body? | sequence) ">"
   *
   * Two interiors, tried in order:
   *
   * - **atom** — identifier (qualitative) or number/string literal (quantitative /
   *   labeled), optionally followed by frame/body. Populates `tag`/`channel`,
   *   which medial composites and channel-census tooling read.
   * - **sequence** — any expression between the bounds (`<X@1>`, `<Module|null>`,
   *   `<scheduled Record>`), recorded on `interior`. Reached only by backtracking
   *   when the atom path fails to land on `>`, so atom capsules parse unchanged.
   *
   * Medial arms (`left`/`right`) are attached by expression composition, not here.
   */
  export const capsuleNode: Parser<CapsuleNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/expressions" {
  /**
   * Expression, Operation, Term, and Sequence Parsers
   *
   * Core grammar rules for Spw expressions.
   */
  import type { Token, ExpressionNode, OperationNode, SequenceNode, TermNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser, type TokenStream } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  export { matchNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/match";
  export const expressionNode: Parser<ExpressionNode>;
  export const sequenceNode: Parser<SequenceNode>;
  /**
   * Operation: modifier_chain? operator frame? body?
   */
  export const operationNode: Parser<OperationNode>;
  export { bulletNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/bullets";
  /**
   * Term: operation | scope | reference
   * Note: Uses lazy() to handle circular dependency with containers.ts
   */
  export const termNode: Parser<TermNode>;
  /**
   * Expression: charge-sign? term (connector term)*
   *
   * `boon` / `boon.honk` attach as ModifierChain and the noun parse continues.
   * Before a colon the same words are a key (`boon: "preloader"`), not a charge.
   * A chain followed by an operator (`boon!`, `boon.home`, `boon.honk!`) stays
   * the operation prefix it already was. `boon..honk` stays an interval.
   */
  export const expressionImpl: Parser<ExpressionNode>;
  /**
   * Sequence separators — one table, uniform treatment.
   *
   * Every mark here joins *sibling steps*: `a, b` and `a => b` both yield a
   * two-expression Sequence, differing only in the recorded separator. `=>` is
   * the form-sequence arrow taught by docs/learn/cheat-sheet.md and split by
   * canonical/form-sequence.ts; parsing it here keeps the taught notation and the
   * parsed notation the same shape.
   *
   * Plain CONNECTOR chains (`..`, `->`, `~>`, `|`, `/`, `+`) are deliberately absent:
   * they bind one level tighter, inside a single Expression at chainNode, so
   * `a -> b` / `a ~> b` is one chained Expression rather than two steps. The `;` / `||`
   * schedule pair is the exception — it lexes as CONNECTOR but ranks *here*
   * (see {@link isScheduleSeparator}), because the canon writes CA pipelines and
   * claim lists as `<< a ; b ; c >>` / `<< a || b >>` and means sibling steps.
   */
  export const SEQUENCE_SEPARATOR_TYPES: readonly [
      "COMMA",
      "ARROW"
  ];
  export type SequenceSeparatorType = (typeof SEQUENCE_SEPARATOR_TYPES)[number];
  export function endsKeyValue(token: Token): boolean;
  /** The end of the colon just read: a key or parameter owed its value ends there. */
  export function lastColonEnd(stream: TokenStream): import("spw-release:2026.12.27/workbench/spw-seed/src/index").Position;
  /** True when a CONNECTOR token is the `;` / `||` schedule pair. */
  export function isScheduleSeparator(token: Token): boolean;
  /** True when the token joins two sequence steps (as opposed to closing or chaining). */
  export function isSequenceSeparator(token: Token): boolean;
  /**
   * Parser form of {@link isScheduleSeparator} — matches only `;` / `||`, so a
   * frame's `sepByOptional` can accept a schedule separator beside `,`.
   */
  export const scheduleSeparator: Parser<Token<'CONNECTOR'>>;
  /**
   * Sequence: expression (separator? expression)*
   */
  export const sequenceImpl: Parser<SequenceNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/index" {
  /**
   * Spw Grammar Rules
   *
   * Generator-based grammar implementation using combinators.
   * Each rule is a composable parser that yields ParseEvents.
   *
   * Grammar (simplified):
   *   seed       ::= annotation* expression
   *   expression ::= term (connector term)*
   *   term       ::= operation | scope | reference | capsule | stream | nrange
   *   operation  ::= modifier_chain? operator frame? body?
   *   scope      ::= "(" (identifier ":")? sequence ")"
   *   frame      ::= "[" content "]"
   *   body       ::= "{" sequence "}"
   */
  export { operator, modifier, connector, identifier, stringLit, numberLit, booleanLit, annotation, colon, comma, capsuleOpen, capsuleClose, streamOpen, streamClose, nrangeOpen, nrangeClose, openParen, closeParen, openBracket, closeBracket, openBrace, closeBrace, } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/tokens";
  export { literalNode, identifierNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/literals";
  export { wildcardNode, spreadNode, patternNode, matchArmNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/patterns";
  export { referenceNode, annotationNode, particleNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/references";
  export { modifierChain } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/modifiers";
  export { parameterNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/parameters";
  export { frameNode, bodyNode, scopeNode, capsuleNode, streamNode, nrangeNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/containers";
  export { expressionNode, operationNode, termNode, sequenceNode, expressionImpl, sequenceImpl, } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/expressions";
  export { seedNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/seed";
  export { proseNode, proseTextNode } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/prose";
  export { readOpenHoles, describeOpenHoles, describeHoles, holesByPlace, closesOwed, foundAt, openHoleWarnings, type OpenHoleRead } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/open-holes";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/literals" {
  /**
   * Literal and Identifier Parsers
   *
   * String, number, boolean literals and identifier nodes.
   */
  import type { LiteralNode, IdentifierNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Literal node: string, number, boolean, or backtick phrase.
   *
   * PHRASE was lexed but had no grammar rule, so canon that quotes notation in
   * backticks — `` `=[depth]{ deep shallow }` `` — degraded to prose wholesale.
   */
  export const literalNode: Parser<LiteralNode>;
  /**
   * Identifier node
   */
  export const identifierNode: Parser<IdentifierNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/match" {
  /**
   * Match Parser
   *
   * Pattern matching: ?match[input] { pattern => handler ... }
   *
   * Separated from expressions.ts because match has its own sub-grammar
   * (arms from patterns.ts) and is entered via a commit check (?match),
   * not through the general operator dispatch.
   */
  import type { MatchNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Match: ?match[input] { pat => handler ... }
   */
  export const matchNode: Parser<MatchNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/modifiers" {
  /**
   * Modifier Chain Parser
   *
   * Spw modifiers: bone, boon, bane, bonk, honk
   */
  import type { ModifierChainNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Modifier chain: modifier ("." modifier)?
   */
  export const modifierChain: Parser<ModifierChainNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/open-holes" {
  /**
   * Open Holes
   *
   * A bracket with no close of its own used to cost the structure around it.
   * Here the reader supplies each owed close and reads again: just before the
   * close of the bracket that holds it (`{ a(one, b }` reads as
   * `{ a(one, b) }`), or at the end of the surface (`spwashi[29` reads as
   * `spwashi[29]`). When that read is whole, the structure stands and each
   * supplied close is reported as a hole, so a host can offer the open spot
   * (`spwashi[` waiting on `]`) instead of guessing it from text. When it is
   * not whole, the caller degrades to prose as before.
   */
  import type { ParseEvent, ParseResult, SequenceNode, Token, TokenType } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type OpenHole, type OwedClose, type ParseStop, type TokenStream } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /** Each bracket owed a close as a hole, in the order they open. */
  export function describeOpenHoles(tokens: readonly Token[], owed: readonly OwedClose[]): OpenHole[];
  /** Holes in groups, one for each place closes are owed, places in the order they stand. */
  export function holesByPlace(holes: readonly OpenHole[]): OpenHole[][];
  /** The closes owed at one place, as a writer would type them: innermost first. */
  export function closesOwed(place: readonly OpenHole[]): string;
  /** The holes owed at one place in words, for the warning a writer reads. */
  export function describeHoles(place: readonly OpenHole[], subject: string): string;
  export interface OpenHoleRead {
      result: ParseResult<SequenceNode>;
      holes: OpenHole[];
  }
  /**
   * Read the stream again from `from` (where the structured read began) with
   * the owed closes supplied. Returns the read and its holes when the read is whole, with no
   * errors, and reaches the end; leaves `stream` at its end in that case and
   * untouched otherwise.
   *
   * The second read's events are dropped: the first read already traced the
   * same tokens, and yielding them again would repeat its warnings. Only the
   * caller's hole warning reports this read.
   */
  export function readOpenHoles(stream: TokenStream, stop: ParseStop, depth: number, from: number): OpenHoleRead | undefined;
  /**
   * The warnings a hole read leaves in place of the prose-degradation one: one
   * for each place closes are owed, at the innermost bracket open there.
   */
  export function openHoleWarnings(holes: readonly OpenHole[], stop: ParseStop, rule: string, subject: string, depth: number): ParseEvent[];
  /** The kind of token a hole ran into: the outer close, or the end. */
  export function foundAt(hole: OpenHole): TokenType;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/parameters" {
  /**
   * Parameter Parser
   *
   * Parameters: (name:)? value
   */
  import type { ParameterNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Parameter: (name:)? value
   */
  export const parameterNode: Parser<ParameterNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/patterns" {
  /**
   * Pattern Parsers
   *
   * Parsers for pattern matching meta-syntax.
   */
  import type { WildcardNode, SpreadNode, PatternNode, MatchArmNode, FrameNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Pattern Frame: [ pattern, pattern, ... ]
   */
  export const patternFrameNode: Parser<FrameNode>;
  /**
   * Pattern element choice
   */
  export const patternNode: Parser<PatternNode>;
  /**
   * Match arm: pattern => handler
   */
  export const matchArmNode: Parser<MatchArmNode>;
  /**
   * Wildcard node: _
   */
  export const wildcardNode: Parser<WildcardNode>;
  /**
   * Spread node: ... or ...@name
   */
  export const spreadNode: Parser<SpreadNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/prose" {
  /**
   * Prose Grammar
   *
   * Rules for parsing mixed text and Spw expressions.
   */
  import type { ProseNode, ProseChunkNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * A run of prose text in a capsule-led block, with any word it is written against:
   * the `’s` of `maker’s`, the `’n’roll` of `rock’n’roll`. Only the prose profile
   * lexes these as TEXT, so other profiles never reach this.
   */
  export const proseTextRunNode: Parser<ProseChunkNode>;
  /**
   * Parse text until a Spw trigger is found
   */
  export const proseTextNode: Parser<ProseChunkNode>;
  /**
   * Prose: sequence of chunks (Text or Spw Term)
   */
  export const proseNode: Parser<ProseNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/references" {
  /**
   * Reference and Annotation Parsers
   *
   * @path.to.thing references and #annotation nodes.
   */
  import type { ReferenceNode, AnnotationNode, ParticleNode, PathRefNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Bounded `~<…>` is PathRef only when the interior is path-shaped.
   * A bare name (`~<consequence>`) is membrane potential, not a path —
   * that form must not overfit PathRef (conceptual-space / act→consequence).
   */
  export function isPathShapedRaw(raw: string): boolean;
  /**
   * Reference node: @path.to.thing
   */
  export const referenceNode: Parser<ReferenceNode>;
  /**
   * Local path reference node: ~"./path" or ~<tag>"./path"
   */
  export const pathRefNode: Parser<PathRefNode>;
  /**
   * Particle: `⟨stance⟩?#⟨aim⟩name` — `#>anchor` (deixis), `#:layer` (case), `$#:lens` (stance-coupled).
   * The `#⟨aim⟩name` token arrives pre-fused from the lexer; when a stance operator is
   * written tight against it (`end.offset === start.offset`), it binds onto `stance`
   * rather than splitting into an orphan prefix operation.
   */
  export const particleNode: Parser<ParticleNode>;
  /**
   * `~#(nearest neighbor)` / `~#lens(living system)` — one APPOSITION token becomes an
   * Annotation carrying an apposition.
   *
   * It stays an Annotation node rather than a type of its own so that everything
   * already counting marks — selectors, the taste instrument, the semantic index
   * — sees an apposition without being taught to. A reading that no instrument can
   * count is the comment we are replacing.
   */
  export const appositionNode: Parser<AnnotationNode>;
  export const annotationNode: Parser<AnnotationNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/seed" {
  /**
   * Seed Parser
   *
   * Top-level Spw grammar rule: annotation* sequence
   */
  import type { SeedNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  /**
   * Seed: annotation* sequence
   */
  export const seedNode: Parser<SeedNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/grammar/tokens" {
  /**
   * Token Parsers
   *
   * Base token matchers wrapped with lexeme for whitespace handling.
   */
  export const operator: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"OPERATOR">>;
  export const modifier: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"MODIFIER">>;
  export const connector: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CONNECTOR">>;
  export const spread: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"SPREAD">>;
  export const arrow: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"ARROW">>;
  export const identifier: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"IDENTIFIER">>;
  export const stringLit: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"STRING">>;
  export const numberLit: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"NUMBER">>;
  export const booleanLit: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"BOOLEAN">>;
  export const phraseLit: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"PHRASE">>;
  export const annotation: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"ANNOTATION">>;
  export const particle: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"PARTICLE">>;
  export const apposition: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"APPOSITION">>;
  export const colon: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"COLON">>;
  export const comma: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"COMMA">>;
  export const streamOpen: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"STREAM_OPEN">>;
  export const streamClose: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"STREAM_CLOSE">>;
  export const nrangeOpen: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"NRANGE_OPEN">>;
  export const nrangeClose: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"NRANGE_CLOSE">>;
  export const capsuleOpen: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CAPSULE_OPEN">>;
  export const capsuleClose: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CAPSULE_CLOSE">>;
  export const openParen: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CONTAINER_OPEN">>;
  export const closeParen: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CONTAINER_CLOSE">>;
  export const openBracket: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CONTAINER_OPEN">>;
  export const closeBracket: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CONTAINER_CLOSE">>;
  export const openBrace: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CONTAINER_OPEN">>;
  export const closeBrace: import("spw-release:2026.12.27/workbench/spw-seed/src/index").Parser<import("spw-release:2026.12.27/workbench/spw-seed/src/index").Token<"CONTAINER_CLOSE">>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/index" {
  /**
   * Spw Parser
   *
   * A generator-based parser for the Spw language.
   * All parsing operations yield ParseEvent objects for unified logging and debugging.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  export type { Position, Span, Brand, Token, IdentifierTokenData, TokenType, OperatorKind, ModifierKind, ConnectorKind, ContainerKind, CouplingKind, PairedBoundaryKind, CouplingForm, BoundarySide, CouplingOccupancy, CouplingPayload, EmptyBoundaryPayload, InhabitedBoundaryPayload, ActPlacement, OperatorCouplingPort, BoundaryCouplingPort, CouplingPort, CouplingDescriptor, OperatorCouplingDescriptor, BoundaryCouplingDescriptor, CouplingFrame, OperatorCouplingFrame, BoundaryCouplingFrame, BoundarySurfaceCoordinate, CouplingProfileStatus, CouplingDimensionValueType, CouplingDimensionDefinition, CouplingPortSemantics, CouplingDynamicsDefinition, CouplingKindSemantics, CouplingSemanticsProfile, CouplingProfileIssue, CouplingSemanticsProjection, ParseEvent, ParseEventType, TokenEventData, EnterEventData, ExitEventData, MatchEventData, BacktrackEventData, ErrorEventData, ASTNode, ASTNodeType, SeedNode, SeedExpressionNode, ExpressionNode, SlotAttachmentKind, OperationNode, ModifierChainNode, ScopeNode, FrameNode, BodyNode, SequenceNode, ReferenceNode, LiteralNode, IdentifierNode, AnnotationNode, ConditionNode, ParameterNode, ProseNode, ProseChunkNode, CapsuleNode, StreamNode, NRangeNode, MatchNode, MatchArmNode, WildcardNode, SpreadNode, PatternNode, ParseGenerator, ParseResult, ParseContextMode, ParserOptions, LexProfile, LexOptions, LexOutput, GapClass, TokenGapEdge, TokenGap, ParseEventPolicy, ParseEventCounts, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export { DEFAULT_OPTIONS, GAP_CLASSES, PARSE_EVENT_POLICIES, retainsParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export { isSignificantToken, significantTokens } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export { castToBrand, $register, $frame, $domain, $layer, RegisterId, FrameId, DomainId, LayerId } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export { lex, tokenize, DEFAULT_LEX_PROFILE, PROSE_LEX_PROFILE, registerLexProfile, resolveLexProfile, getLexProfile, listLexProfiles, buildOperatorMap, buildConnectorMap, appositionParts, classifyGap, classifyTokenGaps, } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/index";
  export type { AppositionParts } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/index";
  export type { TokenStream, Parser } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  export { createTokenStream, sequence, choice, many, many1, optional, map, sepBy, between, lazy, named, token, } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  export { seedNode, expressionNode, operationNode, scopeNode, frameNode, bodyNode, sequenceNode, referenceNode, literalNode, annotationNode, modifierChain, parameterNode, holesByPlace, closesOwed, } from "spw-release:2026.12.27/workbench/spw-seed/src/grammar/index";
  export type { ParseOutput, ParseCompletenessReceipt, ParseStop, OpenHole, KeyHole, ParseExpectedRootKind, LogFormatter, TraceNode, SourceProductDepth, SourceProductIdentity, SourceProductProfile, SourceProductDiagnostics, SourceProductEvents, SourceTokensData, SourceStructureData, SourceStructureCompleteness, SourceTraceData, SourceTokensProduct, SourceStructureProduct, SourceTraceProduct, SourceProduct, SourceProductObserver, SourceProductOptions, SourceProductResult, } from "spw-release:2026.12.27/workbench/spw-seed/src/parser";
  export { parse, produceSourceProducts, SOURCE_PRODUCT_DEPTHS, SOURCE_PRODUCT_IDS, parseExpression, parseStream, parseWithLog, textFormatter, jsonFormatter, compactFormatter, filterEvents, extractTokens, extractErrors, buildTrace, printAST, } from "spw-release:2026.12.27/workbench/spw-seed/src/parser";
  export type { InstrumentationHooks, ASTVisitor, AuditItem, ASTAuditResult, RuleCoverage, CoverageReport, TimingMetrics, RuleTiming, EventFilter, EventSubscriber, } from "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/index";
  export { noopHooks, createHooks, combineHooks, processEvent, walkAST, getNodeChildren, findNodes, getNodePath, getMaxDepth, countNodeTypes, auditAST, CoverageCollector, createCoverageHooks, MetricsCollector, createMetricsHooks, EventStream, eventFilters, createStreamHooks, } from "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/index";
  export { canonicalize, hashString, reflowProseBlocks, wrapWords, isProseCommentLine, isSlashLineComment, migrateSlashCommentsToHash, resolveFormatProfile, FORMAT_PROFILES, readAuthorityDeclarations, reconcileAuthority, AUTHORITY_FACETS, readMassDeclarations, measureMass, bootstrapMeasureRegistry, loadMeasureContextFromSpw, resolveFamily, reconcileMetric, reconcileFamily, contextForFamily, MASS_FAMILY, defaultScheme, CORE_SNIPPETS, getSnippet, listSnippets, hydrateSnippet, toVscodeSnippets, formatVscodeSnippetsJson, parseBindings, snippetSource, type SnippetFamily, type SpwSnippet, type SnippetBindings, type HydrateResult, reconcileMass, applyMassCorrections, MEASURABLE_KEYS, formatPulses, compareFormatProfiles, diffLines, FORMAT_CAPABILITIES, applyEdits, differentialFromSources, EVIDENCE_BASES, EVIDENCE_DOMAINS, EVIDENCE_ROLES, runMutationAutomata, planMutation, collectPlannedEdits, resolveMutationRules, BUILTIN_MUTATION_RULES, MUTATION_PROFILES, applyEquivScriptTransforms, mutationRulesAsSequenceContext, probeMutationTopography, snapshotTopography, topographyDelta, extractBraceProjection, braceProjectionDelta, classifyMutationUsefulness, APPOSITION_SCAN_VERSION, scanAppositions, appositionSpectrum, appositionMasksEqual, diffAppositionLattices, type AppositionSpan, type AppositionCell, type AppositionForm, type AppositionLattice, type AppositionSpectrum, type AppositionLatticeDelta, type ScanAppositionsOptions, FINGERPRINT_VERSION, fingerprintSource, formatFingerprintSignature, type FormFingerprint, type FingerprintSourceOptions, CITATION_RESOLVE_VERSION, classifyCitation, sourceDeclaresAnchor, type CitationKind, type ClassifiedCitation, ANNOTATION_LINT_VERSION, scanMalformedAxes, type MalformedAxisFinding, formatSpwCard, formatSpwCards, facet, STENCIL_VERSION, STENCIL_SCHEMA, buildStencilMask, cutStencil, gateStencilMask, stencilToAutomataConfig, applyStencil, formatStencilSpw, type StencilMask, type Stencil, type StencilMaskMode, type StencilMaskGate, COMPOSITION_FORM_VERSION, recognizeCompositionSequence, recognizeCompositionSource, compositionToProduct, formatCompositionSpw, hostLabel, actBodySketch, formatPopulationSpw, formatTopographySpw, formatCorpusProductSpw, type CompositionKind, type ConceptualProbeForm, type ActConsequenceForm, type CompositionForm, type SpwFacet, type SpwGroup, type SpwCardPart, type SpwFacetValue, type FormatSpwCardOptions, CHANGE_REPORT_VERSION, compareLex, compareAst, buildChangeReport, formatChangeReportSpw, type LexOpKind, type LexTokenKey, type LexOp, type LexChangeReport, type AstChangeReport, type ChangeReport, NEST_PATH_VERSION, NEST_PATH_ALPHABET, scanNestPaths, nestPathDelta, nestPathSpectrum, formatNestPathSpw, type NestPathKind, type NestPathGlyph, type NestPathNode, type NestPathLattice, type NestPathDelta, PATCH_VERSION, PATCH_SCHEMA, PATCH_PRODUCER, selectionFromSource, buildPatch, buildPatchFromEdits, filterEditsForSelection, applyPatch, applyPatchToFiles, PatchMemoryBank, formatPatchSpw, type PatchStore, type ApplyTargetKind, type AstSelection, type PatchNarrative, type Patch, type BuildPatchOptions, type ApplyPatchResult, type FilePatchTarget, inspectGeometry, formatGeometryReport, formatGeometrySpw, transformEdit, transformEditList, foldEdits, foldTransforms, composeEditLists, composeSequence, matrixFromVectors, matrixByStratum, matrixTranspose, formatMatrix, vectorMagnitude, runOperationalSequence, OPERATIONAL_SEQUENCES, BOUNDARY_LADDERS, OPERATOR_LADDERS, BOUNDARY_AXIS_IMPLICATIONS, FORM_LADDER_PROFILE, boundaryLadder, operatorLadder, listBoundaryLadders, listOperatorLadders, listFormLadders, probeFormLadder, probeBoundaryLadder, probeOperatorLadder, resolveLadderQuery, formatBoundaryAxisTable, formatAllLadderNotations, operatorLadderTable, boundaryLadderTable, implicationsForBoundary, MOBILITY_RULES, REFERENCE_PROGRESSIONS, HIGHER_ORDER_FORMS, FORM_GEOMETRY_PROFILE, FORM_MOBILITY_APPLICATION_PROFILE, mobilityRule, rulesFrom, rulesTo, rulesByMotion, rulesByStatus, applyMobilityRule, findNodeAtOffset, findNodePathAtOffset, positionToOffset, offsetToPosition, resolveLabelPosition, resolveLabelContext, isFormLabel, walkReferenceProgression, runHigherOrderForm, formatSiteGraph, formatHigherOrderForms, formatMobilityRules, computationalRuleIds, labelSiteGraph, contourFormLadder, reduceFormContour, expandFormContour, restoreFormContour, formatFormContour, contentHash, parseRangeFragment, splitPathFragment, spanToOffsets, resolveRange, planSpanTransform, applyRangePlan, formatRangePlan, INDEX_PRESETS, INDEX_TRADEOFFS, resolveIndexConfig, applyDialectIndexBias, type CanonicalOptions, type CanonicalResult, type FormatProfileId, type AuthorityKind, type AuthorityClaim, type AuthorityDeclaration, type ObservedAuthority, type AuthorityVerdict, type AuthorityFinding, type MassDeclaration, type MeasuredMass, type MassReconciliation, type MassVerdict, type MeasurableKey, type DeclaredMeasure, type FormatCapability, type FormatPulse, type FormatPulseSequence, type ProfileComparison, type DiffLine, type SourceEdit, type SourceDifferential, type MutationVector, type MutationAutomataConfig, type MutationRunResult, type MutationProfileId, type MutationRule, type DerivedEvidenceContribution, type DerivedEvidenceProvenance, type EvidenceArtifactRef, type EvidenceBasis, type EvidenceContribution, type EvidenceDomain, type EvidenceMethod, type EvidenceProducer, type EvidenceReporter, type EvidenceRole, type EvidenceUncertainty, type EffectGrade, type ObservedEvidenceContribution, type ObservedEvidenceProvenance, type ReportedEvidenceContribution, type ReportedEvidenceProvenance, type TopographySnapshot, type TopographyDelta, type TopographyMutationProbe, type ParseHealth, type PairedContainerCounts, type MutationMatrix, type LabeledMatrix, type TransposedMutationMatrix, type OperationalSequence, type SequenceRunResult, type OperatorLadder, type ResolvedFormLadder, type BoundaryLadder, type FormLadder, type FormLadderProbe, type OperatorLadderProbe, type EnrichmentRole, type LadderStep, type FormAxis, type BoundaryLadderId, type LabelSite, type LiminalShape, type MobilityRule, type MobilityApplication, type MobilityApplicationReceipt, type HigherOrderForm, type ReferenceProgression, type LabelPosition, type FormContourView, type FormContourEvidence, type FormContourPoint, type FormContourDimensions, type FormContour, type FormReductionPolicy, type FormContourReduction, type FormContourExpansion, type GeometryReport, type OperatorGeometryEntry, type BraceNestingStats, scanFlowProtocol, formatFlowProtocolSummary, type FlowRole, type FlowFixity, type FlowUnit, type FlowProtocolModule, detectGeometricResonances, buildResonanceContext, runResonanceDetectors, compileGeometryBytecode, bytecodeOpSimilarity, buildGeometryField, resolveWeightScheme, formatResonanceSummary, formatGeometryFieldSummary, formatResonanceAsSpw, formatGeometryFieldAsSpw, DEFAULT_RESONANCE_DETECTORS, WEIGHT_SCHEME_DEFAULT, WEIGHT_SCHEME_AGENT, WEIGHT_SCHEME_THRIFT, WEIGHT_SCHEMES, type GeometricResonanceType, type GeometricResonance, type GeometricResonanceReport, type GeometryBytecode, type ResonanceDetectionContext, type ResonanceDetector, type ResonanceWeightScheme, type ResonanceFeatureGains, type GeometrySurfaceCard, type GeometryStrand, type GeometryField, type BuildGeometryFieldOptions, type EvalScheme, type MeasureFamilyDef, type MeasureAlgorithmDef, type MeasureContextRegistry, type AttentionalScope, type PerceptivePlane, type RepresentationalForm, type RangeEncoding, type SourcePosition, type SourceSpan, type ResolvedRange, type SpanTransformId, type SpanTransformOptions, type RangePlan, type IndexDepth, type IndexConfig, readBias, type BiasEdge, type BiasTarget, type BiasSign, particleBindings, deixisTable, particleMix, particleMixTotal, type ParticleBinding, type ParticleMix, resolveFragment, type ResolvedFragment, planSemanticEdits, applySemanticPlan, renameMark, renameParticle, type SemanticRule, type SemanticRewrite, type SemanticEdit, type SemanticConflict, type SemanticPlan, type SemanticPlanOptions, renamePaths, rewriteCitationForMoves, mayCitePathMoves, mapThroughMoves, type PathMove, type PathRenameContext, type CitationForm, deriveMark, countOps, latestTimestamp, type MarkDeriver, type DeriveContext, SCENE_KINEMATICS_SCHEMA, measureSceneKinematics, formatSceneKinematicsSpw, auditXPostReadiness, type KinematicRegime, type SceneBeatMetrics, type XPostChannelReadiness, type MidjourneyChannelReadiness, type ModelBriefReadiness, type SceneChannelReadiness, type SceneKinematicsReport, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/index";
  export { previewAST } from "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/preview";
  export { graphFromEdges, adjacencyList, adjacencyMatrix, detectCycle, topologicalSort, walkGraph, shortestPath, fixedPoint, boundedWhile, rangeFold, orbit, detectPeriod, logisticOrbit, evalPolynomial, residual, bisectionRoot, solveLinearSystem, productConstraint, linearResidual, cosineSimilarity, zeros, cloneField, fieldNorm, fieldSum, decayField, halfLifeToRate, diffuseField, transfer, flux, cascadeChain, capacityStep, affinityAllocate, mixFields, fieldBeat, massConserved, graphFromLinks, degreeHubs, topoLayers, analyzeTopography, compareFamiliarity, heuristicSigilHistogram, heuristicFrameCount, heuristicAnnotationHints, CORPUS_PRODUCT_VERSION, CORPUS_PRODUCT_SCHEMA, rootShelfName, topSigils, populationRoleOf, buildPopulation, populationStats, sortPopulation, filterPopulation, buildCorpusProduct, FORMULA_CATALOG, scanFormulas, summarizeFormulaHits, aggregateFormulaPatterns, SPW_MATH_IDIOMS, idiomsForFamily, formatMathIdioms, type DirectedGraph, type GraphEdge, type CycleReport, type FixedPointResult, type FieldState, type Carrier, type BindingSite, type CorpusLink, type CorpusFileSignals, type TopographyReport, type FamiliarityCompare, type FamiliarityStrand, type HubScore, type PopulationRole, type PopulationRow, type PopulationStats, type CorpusProduct, type FormulaFamily, type FormulaHit, type FormulaCatalogEntry, type MathFamily, type SpwMathIdiom, } from "spw-release:2026.12.27/workbench/spw-seed/src/math/index";
  export { analyzeWorkspaceRootManifest, parseWorkspaceRootDeclarations, type WorkspaceRootDeclaration, type WorkspaceRootManifestAnalysis, type WorkspaceRootManifestDiagnostic, type WorkspaceRootManifestDiagnosticCode, } from "spw-release:2026.12.27/workbench/spw-seed/src/workspace-roots";
  export { DERIVED_SPW_KINDS, type DerivedSpwKind, isDerivedSurface, sourceSurfaceOf, derivedSurfaceName, SPW_GEN_ROOT, SPW_GEN_KINDS, type SpwGenKind, isGenPath, genSurfacePath, shouldSkipCorpusSurface, } from "spw-release:2026.12.27/workbench/spw-seed/src/derived-surface";
  export { projectONFForValue, type ONFValueProjectionReceipt } from "spw-release:2026.12.27/workbench/spw-seed/src/normalize-construction";
  export type { ONFConstructionFrame, PostfixAttachmentKind } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/onf";
  export { desugar, desugarWithMap, mapAuthoredOffsetToPrepared, mapPreparedSpanToAuthored, parseDesugared, normalizeToONF, type AuthoredOffsetMapping, type DesugarMapResult, type DesugarResult, type DesugarRewriteSpan, type DesugarRule, type PreparedSpanMapping, type ONFNode, type FrameMap, } from "spw-release:2026.12.27/workbench/spw-seed/src/normalize";
  export { produceNormalizedSourceProducts, SOURCE_NORMALIZE_PRODUCT, type NormalizationFocus, type NormalizeSourceOptions, type NormalizingSourceProduct, type ONFSpanEntry, type ONFSpanStatus, type SourceNormalizationData, type SourceNormalizeProduct, } from "spw-release:2026.12.27/workbench/spw-seed/src/source-normalization";
  export { PAIRED_BOUNDARY_KINDS, COUPLING_DESCRIPTORS, couplingFrame, withCoupling, occupancyFromArgs, classifyPayload, couplingDescriptor, boundaryCoordinateForSurface, boundarySetForProfile, validateCouplingSemanticsProfile, projectCouplingSemantics, isBoundaryCouplingFrame, readCouplingFrame, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/coupling";
  export type { DialectId, DialectSource, DialectDetection, ReviewProfileId, FormatProfileId as SurfaceFormatProfileId, MutationFamilyId, ReadingProfileId, DomainPackId, SurfaceProfileStack, MetasyntaxFlags, ResolveProfileOptions, } from "spw-release:2026.12.27/workbench/spw-seed/src/dialect/index";
  export { DEFAULT_DIALECT, DIALECT_IDS, detectDialect, isDialectId, applyDialectPreprocess, resolveSurfaceProfile, detectReviewProfile, detectDialectFromPath, collectMachineLintWarnings, } from "spw-release:2026.12.27/workbench/spw-seed/src/dialect/index";
  export { IR_KINDS, IR_EDGE_KINDS, irRef, irRefKey, asContentHash, asRequestEpoch, asSessionBeat, asProducerSchema, type ContentHash, type RequestEpoch, type SessionBeat, type ProducerSchema, type IrRefKeyParts, makeLens, openOptChannel, DEFAULT_OPT_CHANNELS, emptyInterconnect, putNode, link, neighbors, enableOpt, pushEffect, interconnectSummary, buildSurfaceInterconnect, resolveGranularity, grainWantsResonance, grainWantsEval, grainWantsInterconnect, formatGranularityAsSpw, type IrKind, type IrEdgeKind, type IrRef, type IrLens, FILE_FACTS_PARSER_VERSION, FILE_FACTS_SCHEMA, RESIDUE_SCHEMA, FileFactsStore, extractFileFacts, factsDeclaresAnchor, fileFactsCacheKey, type DependentAliasRecord, type ExtractFileFactsOptions, type FileAliasFact, type FileAnchorFact, type FileAnchorKind, type FileClaimFact, type FileFactsCacheKey, type FileFactsIR, type FileFactsLookupResult, type FileFactsStoreStats, type FileMeasureFact, type FilePathCitationFact, type FileReferenceFact, type FileWonderFact, type ResidueIR, type UndatedStreamEntryResidue, type IrChannelId, type OptChannel, type TraversalEffect, type InterconnectGraph, type SelectionIR, type StackIR, type FormIR, type GraphIR, type AttentionIR, type MeasureIR, type StreamIR, type CacheIR, type EnvelopeMeta, type SurfaceCardIR, type Granularity, type GranularityDepth, type GranularityPlane, type GranularityFollow, type GranularityDisclose, type ResolveGranularityInput, PROGRESSIVE_PRODUCT_SURFACE, buildProgressiveProduct, type ProgressiveProductStatus, type ProgressiveProductSequence, type ProgressiveProductCompleteness, type ProgressiveProductRecord, type BuildProgressiveProductInput, CACHE_LAYER_SURFACE, CACHE_PLANES, CACHE_LAYER_DEFAULTS, assembleCacheLayers, formatCacheLayerLines, omitCacheLayer, presentCacheLayer, type CachePlane, type CacheLayerCard, type CacheLayerStats, REFACTOR_PLAN_SURFACE, REFACTOR_PLAN_OMISSIONS, buildRefactorPlanCard, type RefactorPlanCard, type RefactorPlanFileCard, type RefactorPlanRuleCard, type RefactorPlanMoveCard, type RefactorPlanUnownedLink, type RefactorPlanMode, type RefactorRenameKind, } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/index";
  export type { ExpRuntimeHook, ExpStatus, SyntaxCatalogEntry, ScannedExpRef, ExperimentalScan, ColumnBands, ColumnName, ColumnsReceipt, ParseColumns, ParseColumnsJson, LikenessRung, RhymeSurface, Rhyme, RhymeHole, RhymeInstance, RhymeOptions, SurfaceReadings, ReadingsSnapshot, DriftStatus, SurfaceDrift, BraceEdge, BraceEvent, BraceKind, BracePair, PairCloseSpelling, PairLabelOptions, PairLabelScan, PairScanDirection, SpokenClause, SpokenLine, SpokenNames, SpokenOptions, SpokenRole, PairClick, PairSound, PairSoundSettings, RenderOptions, EarconProblem, EarconReading, GlyphClass, GlyphPosition, GlyphReading, GlyphSource, GlyphPercept, Heard, SenseCoverage, EarconWord, PairMove, ModalEvent, Texture, ShapeHit, ShapeMatch, ShapePattern, ShapePatternProblem, ShapeSurface, PairLabelAction, PairLabelEdits, EditSpan, TextEdit, SettingsLine, SettingsProblem, SettingsProblemKind, SettingsTerm, SettingsVocabulary, SettingWord, GpuColumns, UniformField, UniformLayout, NumberForm, NumberProblem, Derivation, Dimension, Quantity, QuantityProblem, CssPropertiesOptions, BaseQuantity, PhysicalDimension, PhysicalQuantity, QuantitySheet, SheetProblem, SheetProblemKind, NaturalReading, PiGroup, Rational, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/index";
  export { SYNTAX_CATALOG, getSyntaxCatalogEntry, listSyntaxCatalog, formatCatalogEntryMarkdown, scanExperimentalRefs, resolveCitedCatalogEntries, COLUMN_KINDS, COLUMN_NAMES, PARSE_COLUMNS_SCHEMA, childRows, columnsFromJson, columnsOfAst, columnsToJson, parseColumns, reduceUp, wordUnit, LIKENESS_RUNGS, likeness, findRhymes, READINGS_SCHEMA, compareReadings, driftedLines, nodeReading, readingsOf, readingsOfColumns, BRACE_CLOSE, PAIR_LABELS_SCHEMA, braceEdges, mirrorPairLabel, pairLabelsAround, scanBraceEdges, scanPairLabels, SPOKEN_NAMES, SPOKEN_NAMES_SITE, SPOKEN_SCHEMA, spokenLine, unsaid, REACTANT_SCHEMA, keyAffinity, readReactant, OVERTONES, PAIR_SOUND, PAIR_SOUND_SCHEMA, labelTimbre, pairSound, renderClick, renderPairSound, renderPhrase, wavBytes, EARCON_WORDS, EARCONS_SCHEMA, pairMoves, readEarcons, REST_SCALE, restsBetween, withRests, GLYPH_CLASSES, GLYPH_CLASSES_SCHEMA, GLYPH_POSITIONS, GLYPH_TABLE, UNCLASSIFIED, VACUUM_TEXT, glyphClassAt, glyphReadings, glyphsOfClass, GLYPH_SENSES_SCHEMA, glyphSenses, perceive, perceptLine, probeFor, senseCoverage, writeEarcons, MODAL_LEVEL_DB, PHRASE_LADDER, TEXTURES, labelPhrase, modalEvents, renderModalClick, WAYFIND_LADDER, WAYFIND_TEXTURES, mediumCutoff, renderWayfindClick, spanEchoLag, wayfindEvents, wayfindLabelPhrase, ADDRESS_SCHEMA, SAID_WITH_CLICKS_SCHEMA, addressAt, PARTIAL_COMPILE_SCHEMA, PART_PHASES, PART_READINGS, compileParts, parsePartSelector, partSelector, partTable, writePartValue, formatPartCard, caretWalkCues, resolvePairName, pairIdentifier, readContainers, relateContainers, containerPathText, describeContainerRelation, saidWithClicks, compareResonanceRegions, readResonanceRegion, regionResonance, resonanceClicks, MODAL_SCALES, MUSICAL_SOUND_SCHEMA, callNumberStamp, clozePalace, compareCallNumbers, renderCallNumberStamp, renderClozePalaceAudio, renderSeamAndCantus, renderSolfegeAudio, seamAndCantusNotes, spwSolfege, SHAPE_MATCH_SCHEMA, compileShape, findShape, isShapePattern, matchShape, matchShapeAt, wordHolePattern, COLUMNS_BYTES_SCHEMA, columnsFromBytes, columnsToBytes, STRUCTURAL_EDIT_SCHEMA, applyTextEdits, pairLabelEdits, selectionSpans, SETTINGS_LINE_SCHEMA, readSettingsLine, readSettingsTerms, writeSettingsLine, GPU_PACK_SCHEMA, GPU_ROW_FIELDS, GPU_ROW_WORDS, WGSL_ROW, columnsToGpu, packUniforms, uniformLayout, wgslStruct, NUMBER_FORM_SCHEMA, isNumberForm, readNumberForm, ACT_MARKS, PIVOTS_SCHEMA, PIVOT_NAMES, pivotReadCounts, pivotsOf, readFragments, splitMarks, COMMIT_LINES_SCHEMA, inCommitsBlockAt, landCommit, landedLineText, quoteSubject, readCommitLines, settingNumber, soundMeasures, FNV_BASIS, PEAK_CEILING, fnv1a, levelRms, mixedFnv1a, QUANTITY_SCHEMA, UNITS, cssNumber, derivationFactor, readDerivation, readQuantity, CSS_PROPERTIES_SCHEMA, cssDeclarations, writeCssProperties, PHYSICAL_BASE, PHYSICAL_UNITS, physicalDimension, formatDimension, isDimensionless, sameDimension, physicalUnit, QUANTITY_SHEET_SCHEMA, evaluateQuantity, inUnit, readQuantitySheet, uncertainty, formatUncertain, inNaturalUnits, piGroups, SI_CONSTANTS, nullSpace, parseRational, rational, solveRational, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/index";
  export type { SpwPattern, SpwSelector, SpwMatch, SpwMatchParticipant, SpwMatchEvidence, SpwMatchSpan, SpwTermSlotCoordinate, SpwSequenceSeparator, SigilSelector, BraceSelector, BoundarySelector, AttachedBoundarySelector, } from "spw-release:2026.12.27/workbench/spw-seed/src/query/index";
  export { spwq, matchAll, matchAt, and, or, not, descend, seq, anyNode, capture, assertSpwSelector, isSpwSelector, PATH_REFS, REFERENCES, NAVIGABLE, DOMAIN_ROOTS, DOMAIN_ROOTS_FULL, HYDRATE_OPS, DEFER_OPS, QUERY_OPS, CONFIG_OPS, BIAS, PARTICLES, ANCHORS, ANNOTATION_OPS, OPS_WITH_FRAMES, OPS_WITH_BODIES, SCOPES, BOON_OPS, BONE_OPS, ANY, } from "spw-release:2026.12.27/workbench/spw-seed/src/query/index";
  export { parseSelector, tryParseSelector, SelectorParseError, } from "spw-release:2026.12.27/workbench/spw-seed/src/query/selector-expr";
  export { MEDIAL_CAPSULE_CHANNELS, VALENCE_PARTICLES, TEMPLATE_SLOTS, SIGIL_SNIPPET_CATALOG, type MedialChannelDef, type ValenceParticleDef, type TemplateSlotDef, type SigilSnippetDef, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/index";
  export { CONTAINER_READER_NAMES, OPERATOR_READER_NAMES, QUEST_CHECKS, QuestFormatError, checkLine, checkStep, formatLineReading, loadQuest, readMarks, type CheckLineOptions, type LineReading, type Quest, type QuestCheckResult, type QuestLineRole, type QuestStep, type ReaderMark, } from "spw-release:2026.12.27/workbench/spw-seed/src/learn/index";
  export { TEXT_HASH_LENGTH, sha256Hex, sha256HexBytes, textHash, utf8ByteLength } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/content-hash";
  export { slotHash } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/slot-hash";
  export type { SlotHash, SlotHashOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/slot-hash";
  export { REGISTER_OF_CLOSER, REGISTER_STAMP_CONTRACT, readRegisterStamps, summarizeRegisterStamps, withoutRestatingStamps, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/register-stamp";
  export type { RegisterStamp, RegisterStampSummary, StampedCloser } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/register-stamp";
  export { readLine, readLineGroups, readAt, readRange, writeLine, writeAt, joinParts, SLOT_KEYS, SLOT_NAMES, PAIRS, JOIN_MARKS, BONDS, SEPARATORS, VALENCE_WORDS, } from "spw-release:2026.12.27/workbench/spw-seed/src/line/index";
  export type { SlotReading, SlotSpan, LinePart, LineCompound, LineGroup, LineGroupJoin, LineGroupsReading, LineChange, SlotKey, PairKey, JoinMark, BondName, Separator, } from "spw-release:2026.12.27/workbench/spw-seed/src/line/index";
  export { DEFAULT_REVISION_ID_FORMS, REVISION_ID_FORMS, revisionIdForm, type RevisionIdForm } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/commit-ref";
  export type { CommitLine } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/index";
  export { SPW_FRAME_LINE, multiCharacterMarks, spwWordPattern } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/word-pattern";
  export type { Pivot, PivotBond, PivotFragment, PivotKind, PivotNames, PivotOptions, PivotReadBack } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/index";
  export type { KeyAffinity, Reactant, ReactantAtom, ReactantCounts, ReactantKind, ReactantPocket, ReactantRole, ReactantSlots, ReactantVerdict } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/index";
  export type { AddressSegment, CompiledPart, CompiledPartFor, PartKind, PartMode, PartPhase, PartReading, PartReference, PartScene, WrittenReference, PartRef, PartSelector, PartTable, PartTableOptions, PartValue, SelectorReading, ContainerPath, ContainerReading, ContainerRelation, NamedContainer, RegionContainer, RegionResonance, ResonanceRegion, ResonanceRelation, CaretWalkStep, ExcitationKind, SaidWithClickItem, SaidWithClicks, SurfaceAddress, WayfindEvent, WayfindKind, WayfindTexture, ApupaComparison, ApupaZone, CallNumberStamp, ClozePalace, ModalScaleName, PalacePeg, SeamRenderOptions, SeamVoiceNote, SolfegeSyllable, } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/index";
  export { PARTICLE_AIM_NAMES, type ParticleAimGlyph, type ParticleAimName, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particles";
  export { PARTICLE_FIELD_SCHEMA, PARTICLE_ECOLOGY_SCHEMA, analyzeParticleField, analyzeCorpusParticles, formatParticleFieldSpw, formatParticleEcologySpw, type ParticleSlot, type ParticleStance, type StanceMark, type ParticleCouplet, type ParticleRun, type ParticleHazardKind, type ParticleHazard, type ParticleFieldReport, type LensValueMetrics, type ParticleLiftEdge, type EmergentSignatureCluster, type CorpusParticleEcology, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/particle-theory";
  export { isFormQuoteONF } from "spw-release:2026.12.27/workbench/spw-seed/src/normalize-construction";
  export { previewQuestionFold, applyQuestionFold, type QuestionSelection, type QuestionView, type QuestionFold } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/question-fold";
  export { inspectForm, quoteFormONF, type FormBinding, type FormInspection, type FormWord, type WordRole } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/form-inspection";
  export { formatSpw } from "spw-release:2026.12.27/workbench/spw-seed/src/experimental/format-spw";
  export type { SourceOccurrence } from "spw-release:2026.12.27/workbench/spw-seed/src/source-normalization";
  export { ancestryAtOffset, collectContainers, containerTokens, indexTokenBrackets, readActChain, type ASTAncestry, type ActChainStep, type ActChainView, type BracketSide, type ContainerTokenEdges, type IndexedContainer, type SelectionStep, type TokenBracketIndex, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/ast-affordances";
  export { buildLexerDispatch, describeLexerDispatch, type LexDispatchEntry, type LexDispatchRule, type LexerDispatchTable, } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/dispatch";
  export { CONTAINER_BOUNDARIES, asUniformContainer, fillTypedHole, invertPermutation, isContainerNode, permuteShells, readPairedShells, readShellStack, reverseShells, type ContainerBoundaryDescriptor, type ContainerCloseDelimiter, type ContainerJoinSpan, type ContainerNode, type ContainerOpenDelimiter, type ExplicitSpanTarget, type PairedShellsView, type ShellStack, type ShellTextEdit, type ShellTransformResult, type UniformContainer, type UniformContainerKind, } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/uniform-container";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/audit" {
  /**
   * AST Audit Utilities
   *
   * Tools for inspecting, validating, and analyzing AST nodes.
   */
  import type { ASTNode, SeedNode, Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * AST visitor callback type
   */
  export type ASTVisitor = (node: ASTNode, path: ASTNode[]) => void | false;
  /**
   * Audit warning/info item
   */
  export interface AuditItem {
      level: 'info' | 'warning' | 'error';
      message: string;
      node: ASTNode;
      span: Span;
  }
  /**
   * Result of an AST audit
   */
  export interface ASTAuditResult {
      nodeCount: number;
      maxDepth: number;
      nodeTypes: Map<string, number>;
      items: AuditItem[];
  }
  /**
   * Walk the AST tree, calling visitor for each node
   * Return false from visitor to skip children
   */
  export function walkAST(node: ASTNode, visitor: ASTVisitor, path?: ASTNode[]): void;
  /**
   * Get all child nodes of an AST node
   */
  export function getNodeChildren(node: ASTNode): ASTNode[];
  /**
   * Find all nodes matching a predicate
   */
  export function findNodes(node: ASTNode, predicate: (n: ASTNode) => boolean): ASTNode[];
  /**
   * Find the path from root to a target node
   */
  export function getNodePath(root: ASTNode, target: ASTNode): ASTNode[] | null;
  /**
   * Get the depth of the deepest node
   */
  export function getMaxDepth(node: ASTNode, currentDepth?: number): number;
  /**
   * Count nodes by type
   */
  export function countNodeTypes(node: ASTNode): Map<string, number>;
  /**
   * Perform a full audit of an AST
   */
  export function auditAST(ast: SeedNode): ASTAuditResult;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/coverage" {
  /**
   * Grammar Rule Coverage
   *
   * Track which grammar rules are exercised during parsing.
   */
  import type { ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Coverage data for a single grammar rule
   */
  export interface RuleCoverage {
      rule: string;
      enterCount: number;
      successCount: number;
      failCount: number;
      totalTime: number;
      avgTime: number;
  }
  /**
   * Overall coverage report
   */
  export interface CoverageReport {
      rules: Map<string, RuleCoverage>;
      coveredRules: number;
      totalRules: number;
      coveragePercent: number;
      totalEvents: number;
      duration: number;
  }
  /**
   * Coverage collector for tracking rule execution
   */
  export class CoverageCollector {
      private readonly rules;
      private ruleStack;
      private startTime;
      private eventCount;
      /**
       * Known grammar rules (for computing coverage percentage)
       */
      private static readonly knownRules;
      /**
       * Process a parse event for coverage tracking
       */
      processEvent(event: ParseEvent): void;
      private handleEnter;
      private handleExit;
      private normalizeRuleName;
      /**
       * Get the coverage report
       */
      getReport(): CoverageReport;
      /**
       * Reset the collector
       */
      reset(): void;
      /**
       * Get rules that were never entered
       */
      getUncoveredRules(): string[];
      /**
       * Get rules sorted by failure rate
       */
      getRulesByFailureRate(): RuleCoverage[];
      /**
       * Get rules sorted by average time
       */
      getRulesByTime(): RuleCoverage[];
  }
  /**
   * Create coverage tracking hooks
   */
  export function createCoverageHooks(): {
      collector: CoverageCollector;
      hooks: {
          onEvent: (event: ParseEvent) => void;
      };
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/hooks" {
  /**
   * Instrumentation Hooks
   *
   * Event-driven hooks for observing and reacting to parse operations.
   */
  import type { Token, ParseEvent, ASTNode, ErrorEventData } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/output";
  /**
   * Hook callbacks for parse instrumentation
   */
  export interface InstrumentationHooks {
      onParseStart?: (input: string) => void;
      onParseEnd?: (result: ParseOutput) => void;
      onEvent?: (event: ParseEvent) => void;
      onToken?: (token: Token) => void;
      onEnterRule?: (rule: string, depth: number) => void;
      onExitRule?: (rule: string, success: boolean, consumed: number) => void;
      onBacktrack?: (rule: string, reason: string) => void;
      onError?: (error: ErrorEventData) => void;
      onNodeCreated?: (node: ASTNode) => void;
  }
  /**
   * Default no-op hooks
   */
  export const noopHooks: InstrumentationHooks;
  /**
   * Create a hook set with selective overrides
   */
  export function createHooks(overrides: Partial<InstrumentationHooks>): InstrumentationHooks;
  /**
   * Combine multiple hook sets
   */
  export function combineHooks(...hookSets: InstrumentationHooks[]): InstrumentationHooks;
  /**
   * Process a parse event through hooks
   */
  export function processEvent(event: ParseEvent, hooks: InstrumentationHooks): void;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/index" {
  /**
   * Spw Instrumentation Layer
   *
   * Tools for observing, auditing, and analyzing parse operations.
   */
  export { type InstrumentationHooks, noopHooks, createHooks, combineHooks, processEvent, } from "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/hooks";
  export { type ASTVisitor, type AuditItem, type ASTAuditResult, walkAST, getNodeChildren, findNodes, getNodePath, getMaxDepth, countNodeTypes, auditAST, } from "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/audit";
  export { type RuleCoverage, type CoverageReport, CoverageCollector, createCoverageHooks, } from "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/coverage";
  export { type TimingMetrics, type RuleTiming, MetricsCollector, createMetricsHooks, } from "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/metrics";
  export { type EventFilter, type EventSubscriber, EventStream, eventFilters, createStreamHooks, } from "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/stream";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/metrics" {
  /**
   * Performance Metrics
   *
   * Track timing and performance data for parse operations.
   */
  import type { ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Timing metrics for parse operations
   */
  export interface TimingMetrics {
      totalTime: number;
      lexTime: number;
      parseTime: number;
      tokenCount: number;
      eventCount: number;
      tokensPerMs: number;
      eventsPerMs: number;
  }
  /**
   * Rule timing breakdown
   */
  export interface RuleTiming {
      rule: string;
      totalTime: number;
      selfTime: number;
      callCount: number;
      avgTime: number;
  }
  /**
   * Metrics collector for performance tracking
   */
  export class MetricsCollector {
      private startTime;
      private lexEndTime;
      private parseEndTime;
      private tokenCount;
      private eventCount;
      private readonly ruleTimings;
      private ruleStack;
      private childTimeStack;
      /**
       * Process a parse event for metrics
       */
      processEvent(event: ParseEvent): void;
      private handleRuleEnter;
      private handleRuleExit;
      private normalizeRuleName;
      /**
       * Mark the end of parsing
       */
      finish(): void;
      /**
       * Get timing metrics
       */
      getMetrics(): TimingMetrics;
      /**
       * Get rule timing breakdown
       */
      getRuleTimings(): RuleTiming[];
      /**
       * Get hotspots (rules taking most time)
       */
      getHotspots(limit?: number): RuleTiming[];
      /**
       * Reset the collector
       */
      reset(): void;
  }
  /**
   * Create metrics tracking hooks
   */
  export function createMetricsHooks(): {
      collector: MetricsCollector;
      hooks: {
          onEvent: (event: ParseEvent) => void;
          onParseEnd: () => void;
      };
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/preview" {
  import type { SeedNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Produce a lightweight natural language preview of a parsed AST.
   */
  export function previewAST(ast: SeedNode | null | undefined): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/instrumentation/stream" {
  /**
   * Event Streaming
   *
   * Real-time event streaming and filtering for parse operations.
   */
  import type { ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Event filter predicate
   */
  export type EventFilter = (event: ParseEvent) => boolean;
  /**
   * Event subscriber callback
   */
  export type EventSubscriber = (event: ParseEvent) => void;
  /**
   * Event stream for real-time event observation
   */
  export class EventStream {
      private readonly subscribers;
      private readonly filters;
      private buffer;
      private readonly bufferSize;
      private paused;
      constructor(options?: {
          bufferSize?: number;
      });
      /**
       * Subscribe to events
       */
      subscribe(callback: EventSubscriber): () => void;
      /**
       * Add a filter (events must pass all filters)
       */
      addFilter(filter: EventFilter): () => void;
      /**
       * Push an event to the stream
       */
      push(event: ParseEvent): void;
      /**
       * Pause event delivery (events still buffered)
       */
      pause(): void;
      /**
       * Resume event delivery
       */
      resume(): void;
      /**
       * Get buffered events
       */
      getBuffer(): ParseEvent[];
      /**
       * Clear the buffer
       */
      clearBuffer(): void;
      /**
       * Check if paused
       */
      isPaused(): boolean;
  }
  /**
   * Common event filters
   */
  export const eventFilters: {
      /**
       * Filter by event type
       */
      byType(...types: ParseEvent["type"][]): EventFilter;
      /**
       * Filter by rule name
       */
      byRule(...rules: string[]): EventFilter;
      /**
       * Filter by depth
       */
      byDepth(maxDepth: number): EventFilter;
      /**
       * Filter to only errors
       */
      errorsOnly(): EventFilter;
      /**
       * Filter to only tokens
       */
      tokensOnly(): EventFilter;
      /**
       * Filter to entry/exit events
       */
      ruleEvents(): EventFilter;
      /**
       * Exclude whitespace tokens
       */
      noWhitespace(): EventFilter;
  };
  /**
   * Create event stream hooks
   */
  export function createStreamHooks(options?: {
      bufferSize?: number;
  }): {
      stream: EventStream;
      hooks: {
          onEvent: (event: ParseEvent) => void;
      };
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/build" {
  /**
   * Build interconnect graphs from common stage products.
   */
  import { type InterconnectGraph } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/graph";
  import type { LensBundle } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/lens";
  import type { FormIR, SelectionIR, StackIR, SurfaceCardIR, CacheIR, PrecipitateCite, GeometryBytecodeIR, ResonanceIR } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/slices";
  import type { FlowProtocolModule } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/flow-protocol";
  export interface BuildSurfaceGraphInput {
      uri?: string;
      contentHash?: string;
      dialect?: string;
      channel?: string;
      stack?: StackIR;
      form?: FormIR;
      selection?: SelectionIR;
      flow?: FlowProtocolModule;
      phrases?: Record<string, number>;
      cache?: CacheIR;
      precipitates?: PrecipitateCite[];
      lenses?: LensBundle;
      /** Intermediate geometry bytecode (cache / dimensional index handle). */
      bytecode?: GeometryBytecodeIR;
      /** Weighted geometric resonances (post-scheme). */
      resonance?: ResonanceIR;
      /** =bias axes — opt handle for bias_rank. */
      biasAxes?: string[];
      /** Label / phrase anchors — opt handle for label_opt. */
      labels?: string[];
  }
  /**
   * Surface card → small interconnect graph (stack, form, flow, cache, precipitates).
   */
  export function buildSurfaceInterconnect(input: BuildSurfaceGraphInput): InterconnectGraph;
  export function surfaceCardToBuildInput(card: SurfaceCardIR, extra?: {
      contentHash?: string;
      channel?: string;
      cache?: CacheIR;
  }): BuildSurfaceGraphInput;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/cache-layer" {
  /**
   * Named cache planes for host and CLI receipts.
   *
   * Parity is of these four questions, not of editor chrome. A host that cannot
   * fill a plane still names it and says why.
   */
  export const CACHE_LAYER_SURFACE: "cache.layer/1";
  export const CACHE_PLANES: readonly [
      "editor_probe_cache",
      "lsp_session_reflection",
      "runtime_cache",
      "corpus_memo"
  ];
  export type CachePlane = (typeof CACHE_PLANES)[number];
  export interface CacheLayerStats {
      size?: number;
      hits?: number;
      misses?: number;
      [key: string]: number | string | boolean | undefined;
  }
  export interface CacheLayerCard {
      surface: typeof CACHE_LAYER_SURFACE;
      plane: CachePlane;
      present: boolean;
      source: string;
      omission?: string;
      next?: string;
      stats?: CacheLayerStats;
  }
  export const CACHE_LAYER_DEFAULTS: Record<CachePlane, Pick<CacheLayerCard, 'source' | 'omission' | 'next'>>;
  export function omitCacheLayer(plane: CachePlane, overrides?: Partial<Pick<CacheLayerCard, 'source' | 'omission' | 'next'>>): CacheLayerCard;
  export function presentCacheLayer(plane: CachePlane, source: string, stats?: CacheLayerStats): CacheLayerCard;
  export function assembleCacheLayers(present?: Partial<Record<CachePlane, {
      source: string;
      stats?: CacheLayerStats;
  }>>): CacheLayerCard[];
  export function formatCacheLayerLines(layers: readonly CacheLayerCard[]): string[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/field-brands" {
  /**
   * Field coordinate brands — nominal types for clocks and content identity.
   *
   * RequestEpoch (LSP protocol traffic) and SessionBeat (runtime retention)
   * must not be assignable to each other or used as product-key material.
   *
   * @see docs/theory/spw/operational-field.spw
   */
  import { type Brand } from "spw-release:2026.12.27/workbench/spw-seed/src/types/brand";
  /** Content-addressed source or product digest. */
  export type ContentHash = Brand<string, 'ContentHash'>;
  /** Monotonic count of handled JSON-RPC requests (observe only). */
  export type RequestEpoch = Brand<number, 'RequestEpoch'>;
  /** Runtime session retention / substrate tick (not protocol traffic). */
  export type SessionBeat = Brand<number, 'SessionBeat'>;
  /** Producer schema id, e.g. spw.lex/1 or spw.parse/1. */
  export type ProducerSchema = Brand<string, 'ProducerSchema'>;
  export function asContentHash(value: string): ContentHash;
  export function asRequestEpoch(value: number): RequestEpoch;
  export function asSessionBeat(value: number): SessionBeat;
  export function asProducerSchema(value: string): ProducerSchema;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/file-facts" {
  /**
   * Shared FileFactsIR & ResidueIR — content-hashed, immutable syntax facts for
   * spw-cli, spw-lsp, and browser hosts.
   *
   * Boundaries:
   * - Holds immutable syntax/file facts only (sha256, parserVersion, dialect,
   *   anchors, aliases, path citations, references, claims, %measures, wonders,
   *   and parse/projection residue).
   * - Never stores per-view or mutable session state (hover, camera, visit
   *   salience, retention tier).
   * - Dependent alias resolution records live in a separate target-indexed layer
   *   on `FileFactsStore`, so modifying a target file invalidates dependent
   *   alias resolutions even when the referring file is byte-identical.
   */
  import { type MalformedAxisFinding } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/annotation-lint";
  import { type CitationKind } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/resolve-citation";
  import { type KeyHole, type OpenHole, type ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/parser";
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export const FILE_FACTS_SCHEMA: "spw.file_facts/1";
  export const RESIDUE_SCHEMA: "spw.residue/1";
  export const FILE_FACTS_PARSER_VERSION: "0.3.0";
  export interface UndatedStreamEntryResidue {
      span: Span;
      line: number;
      text: string;
  }
  export interface ResidueIR {
      schema: typeof RESIDUE_SCHEMA;
      complete: boolean;
      proseFallback: boolean;
      openHoles: OpenHole[];
      keyHoles: KeyHole[];
      undatedStreamEntries: UndatedStreamEntryResidue[];
      malformedAxes: MalformedAxisFinding[];
      parseErrorCount: number;
      parseWarningCount: number;
  }
  export type FileAnchorKind = 'anchor' | 'frame' | 'binding';
  export interface FileAnchorFact {
      name: string;
      kind: FileAnchorKind;
      span: Span;
      /** 1-indexed line number. */
      line: number;
  }
  export interface FileAliasFact {
      /** Alias name without leading `@`. */
      name: string;
      rawTarget: string;
      targetPath: string;
      fragment: string | null;
      kind: CitationKind;
      span: Span;
      /** 1-indexed line number. */
      line: number;
  }
  export interface FilePathCitationFact {
      rawTarget: string;
      targetPath: string;
      fragment: string | null;
      kind: CitationKind;
      span: Span;
      /** 1-indexed line number. */
      line: number;
  }
  export interface FileReferenceFact {
      /** Reference text without leading `@`, e.g. `site/foo#bar` or `signals`. */
      raw: string;
      /** First slash-delimited segment. */
      root: string;
      span: Span;
      /** 1-indexed line number. */
      line: number;
      /** True when this reference sits in the key slot of `@name: ~"..."`. */
      isDeclaration: boolean;
  }
  export interface FileClaimFact {
      key: string;
      preview: string;
      span: Span;
      /** 1-indexed line number. */
      line: number;
  }
  export interface FileMeasureFact {
      name: string;
      raw: string;
      span: Span;
      /** 1-indexed line number. */
      line: number;
  }
  export interface FileWonderFact {
      preview: string;
      span: Span;
      /** 1-indexed line number. */
      line: number;
  }
  export interface FileFactsIR {
      schema: typeof FILE_FACTS_SCHEMA;
      sha256: string;
      parserVersion: string;
      dialect: string;
      dialectPreprocessed: boolean;
      utf16Length: number;
      anchors: FileAnchorFact[];
      aliases: FileAliasFact[];
      pathCitations: FilePathCitationFact[];
      references: FileReferenceFact[];
      claims: FileClaimFact[];
      measures: FileMeasureFact[];
      wonders: FileWonderFact[];
      residue: ResidueIR;
  }
  export interface ExtractFileFactsOptions {
      dialect?: string;
      /** Reuse an existing parse output (e.g. warm LSP parse) instead of re-parsing. */
      parseResult?: ParseOutput | null;
      /** Pre-computed SHA-256 hex digest if the caller already hashed `source`. */
      sha256?: string;
  }
  export interface FileFactsCacheKey {
      sha256: string;
      parserVersion: string;
      dialect: string;
  }
  export interface FileFactsLookupResult {
      facts: FileFactsIR;
      hit: boolean;
      key: string;
  }
  export interface DependentAliasRecord<T = unknown> {
      referringPath: string;
      aliasName: string;
      targetPath: string;
      value: T;
  }
  /**
   * Extract one immutable `FileFactsIR` + `ResidueIR` record from Spw source in a
   * single AST pass (reusing `options.parseResult` when supplied).
   */
  export function extractFileFacts(source: string, options?: ExtractFileFactsOptions): FileFactsIR;
  /** Check whether a parsed `FileFactsIR` declares `fragment` as an addressable anchor, frame, or binding. */
  export function factsDeclaresAnchor(facts: FileFactsIR, fragment: string): boolean;
  export function fileFactsCacheKey(parts: FileFactsCacheKey): string;
  export interface FileFactsStoreStats {
      entries: number;
      hits: number;
      misses: number;
      aliasDependencies: number;
      targetInvalidations: number;
  }
  /**
   * Content-addressed store for immutable `FileFactsIR` records plus a separate
   * target-indexed dependent-alias invalidation layer.
   *
   * - Identical source content in different files shares one immutable `FileFactsIR`.
   * - Per-view state (hover, camera, visit salience) never lives here.
   * - Calling `invalidateTarget(targetPath)` clears cached resolved alias facts for
   *   every referring file pointing at `targetPath`, even if the referring file is
   *   byte-identical.
   */
  export class FileFactsStore {
      private readonly maxEntries;
      private readonly factsByKey;
      private readonly aliasResolutions;
      private readonly dependentsByTarget;
      private hits;
      private misses;
      private targetInvalidations;
      constructor(options?: {
          maxEntries?: number;
      });
      getOrExtract(source: string, options?: ExtractFileFactsOptions): FileFactsLookupResult;
      /** Record a path-dependent alias resolution so edits to `targetPath` invalidate it. */
      setAliasResolution<T>(referringPath: string, aliasName: string, targetPath: string, value: T): void;
      getAliasResolution<T = unknown>(referringPath: string, aliasName: string): DependentAliasRecord<T> | undefined;
      /**
       * Invalidate every cached alias resolution that depends on `targetPath`
       * (without evicting the referring file's immutable `FileFactsIR`!).
       * Returns the sorted list of affected referring paths.
       */
      invalidateTarget(targetPath: string): string[];
      /** Clear all alias resolutions owned by `referringPath` (e.g. when referring file itself changes). */
      invalidateReferrer(referringPath: string): void;
      stats(): FileFactsStoreStats;
      clear(): void;
      private detachDependent;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/granularity" {
  /**
   * Configurable granularity — depth × plane × follow × disclose.
   *
   * Product of axes (same law as dimensional address): not a new flag per feature.
   * Resolves from dialect + channel + optional overrides; drives HotSession cite/follow,
   * CLI disclosure, and index depth bias.
   *
   * @see docs/theory/spw/reference-deref-geometry.spw
   */
  import type { IndexDepth } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/index-config";
  /** How much work / how far from source. */
  export type GranularityDepth = 'skim' | 'card' | 'field' | 'full';
  /** Which intermediate plane may materialize. */
  export type GranularityPlane = 'source' | 'bytecode' | 'resonance' | 'interconnect' | 'eval';
  /**
   * Point vs follow strength (ref/deref dual-read).
   * point = cite only; soft = resonance couples; hard = resolve/collapse under channel.
   */
  export type GranularityFollow = 'point' | 'soft' | 'hard';
  /** How results leave the session — Spw dual-read preferred. */
  export type GranularityDisclose = 'spw' | 'envelope' | 'silent';
  export interface Granularity {
      version: 'spw.granularity/1';
      depth: GranularityDepth;
      plane: GranularityPlane;
      follow: GranularityFollow;
      disclose: GranularityDisclose;
      /** Resonance edge cap (physics + readability). */
      resonanceLimit: number;
      /** Weight scheme when plane includes resonance. */
      resonanceScheme: string;
      /** Index depth bias for corpus walks. */
      indexDepth: IndexDepth;
      /** Beat demotion pressure 0..1 — higher = more volatile session memory. */
      volatility: number;
  }
  export interface ResolveGranularityInput {
      dialect?: string;
      channel?: string;
      /** Consumer mode when known. */
      consumerMode?: 'canonical' | 'mounted-consumer' | 'biome-regional';
      /** Explicit overrides (CLI / LSP). */
      depth?: GranularityDepth;
      plane?: GranularityPlane;
      follow?: GranularityFollow;
      disclose?: GranularityDisclose;
      resonanceScheme?: string;
      resonanceLimit?: number;
  }
  export function resolveGranularity(input?: ResolveGranularityInput): Granularity;
  /** Whether this grain materializes geometric resonance. */
  export function grainWantsResonance(g: Granularity): boolean;
  /** Whether this grain runs interpret/evaluate. */
  export function grainWantsEval(g: Granularity): boolean;
  /** Whether interconnect graph is built. */
  export function grainWantsInterconnect(g: Granularity): boolean;
  /** Spw-native card for granularity disclosure (obeys the Card Law). */
  export function formatGranularityAsSpw(g: Granularity): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/graph" {
  /**
   * Interconnect graph — internal model of IR nodes and typed edges.
   *
   * Encourages composition: each stage cites neighbors rather than re-deriving.
   */
  import type { IrEdgeKind, IrKind } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/kinds";
  import { type IrRef } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/ref";
  import type { LensBundle, OptChannel, TraversalEffect } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/lens";
  export interface IrNode {
      ref: IrRef;
      /** Optional payload (AST slice, table, envelope data). Keep small at graph level. */
      data?: unknown;
      /** Human/agent label. */
      label?: string;
  }
  export interface IrEdge {
      kind: IrEdgeKind;
      from: string;
      to: string;
      weight?: number;
      note?: string;
  }
  export interface InterconnectGraph {
      /** Schema stamp for evolving wire. */
      schema: 'spw.ir.interconnect/1';
      nodes: Record<string, IrNode>;
      edges: IrEdge[];
      /** Active lens/opt state for this graph snapshot. */
      lenses?: LensBundle;
      /** Open optimization channels at snapshot time. */
      optChannels?: OptChannel[];
      /** Pending traversal effects (applied by runtime walkers). */
      effects?: TraversalEffect[];
  }
  export function emptyInterconnect(lenses?: LensBundle): InterconnectGraph;
  export function putNode(graph: InterconnectGraph, node: IrNode): string;
  export function link(graph: InterconnectGraph, kind: IrEdgeKind, from: IrRef | string, to: IrRef | string, extra?: {
      weight?: number;
      note?: string;
  }): IrEdge;
  /** Neighbors along one edge kind (out or in). */
  export function neighbors(graph: InterconnectGraph, key: string, edgeKind?: IrEdgeKind, direction?: 'out' | 'in' | 'both'): IrNode[];
  /** Enable an opt channel on the graph (unique optimization surface). */
  export function enableOpt(graph: InterconnectGraph, channel: OptChannel): void;
  export function pushEffect(graph: InterconnectGraph, effect: TraversalEffect): void;
  /** Summarize kinds present — agent-facing interconnect density. */
  export function interconnectSummary(graph: InterconnectGraph): {
      nodeCount: number;
      edgeCount: number;
      kinds: Partial<Record<IrKind, number>>;
      edgeKinds: Partial<Record<IrEdgeKind, number>>;
      openOpts: string[];
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/index" {
  /**
   * Intermediate representation spine — shared types for seed, runtime, CLI, LSP.
   */
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/kinds";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/ref";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/field-brands";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/lens";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/graph";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/slices";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/build";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/granularity";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/progressive";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/cache-layer";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/refactor-plan";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/ir/file-facts";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/kinds" {
  /**
   * Named intermediate representation kinds — the composition spine.
   *
   * Not every kind is materialized on every path; the graph of refs is the model.
   *
   * @see docs/theory/spw/ir-interconnect.spw
   */
  export const IR_KINDS: readonly [
      "preprocess",
      "lex",
      "parse",
      "onf",
      "stack",
      "identity",
      "form",
      "graph",
      "population",
      "corpus",
      "file_facts",
      "residue",
      "attention",
      "bias",
      "measure",
      "probe",
      "resonance",
      "selection",
      "plan",
      "patch",
      "stream",
      "precipitate",
      "cache",
      "algo",
      "opt",
      "envelope",
      "kb",
      "flow",
      "phrase",
      "charge"
  ];
  export type IrKind = (typeof IR_KINDS)[number];
  /** Edge semantics between IR nodes — how interconnectedness is named. */
  export const IR_EDGE_KINDS: readonly [
      "produces",
      "consumes",
      "projects",
      "resonates",
      "precipitates",
      "optimizes",
      "traverses",
      "gates",
      "cites"
  ];
  export type IrEdgeKind = (typeof IR_EDGE_KINDS)[number];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/lens" {
  /**
   * Lens + optimization channels — open hooks for unique traversal effects.
   */
  import type { IrChannelId, IrLens, IrLensLevel } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/ref";
  import type { IrEdgeKind, IrKind } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/kinds";
  /** Named traversal effect applied when walking the IR graph under a lens. */
  export type TraversalEffectKind = 'promote_cache' | 'demote_cache' | 'rekey' | 'mutate_lens' | 'open_opt' | 'close_opt' | 'precipitate' | 'skip_stage' | 'bias_rank' | 'disclose';
  export interface TraversalEffect {
      kind: TraversalEffectKind;
      /** Target IR kind or edge, when scoped. */
      target?: IrKind | IrEdgeKind;
      strength?: number;
      note?: string;
      params?: Record<string, string | number | boolean>;
  }
  /**
   * Open channel for unique optimizations — not a stability channel.
   * Multiple opt channels may coexist on one traversal (e.g. phrase_opt + path_memo).
   */
  export interface OptChannel {
      id: string;
      /** What may be rewritten or memoized. */
      on: readonly IrKind[];
      /** Allowed edge kinds for this opt. */
      via?: readonly IrEdgeKind[];
      /** Cost budget hints (beats, nodes, ms). */
      budget?: {
          beats?: number;
          nodes?: number;
          ms?: number;
      };
      /** Scheme id for measure-gated accept (thrift, hold, …). */
      scheme?: string;
      /** Cache key fragment for OptCacheIR. */
      cacheFragment?: string;
      enabled: boolean;
  }
  export interface LensBundle {
      primary: IrLens;
      /** Stacked lenses (outer first). */
      stack?: readonly IrLens[];
      effects?: readonly TraversalEffect[];
      optChannels?: readonly OptChannel[];
      /** Stability/effect wall for the walk. */
      channel?: IrChannelId;
  }
  export function makeLens(level: IrLensLevel, id: string, extra?: Omit<IrLens, 'level' | 'id'>): IrLens;
  export function openOptChannel(id: string, on: readonly IrKind[], extra?: Omit<OptChannel, 'id' | 'on' | 'enabled'>): OptChannel;
  /** Default opt channels plans may enable without inventing new verbs. */
  export const DEFAULT_OPT_CHANNELS: readonly OptChannel[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/progressive" {
  import type { IrKind } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/kinds";
  export const PROGRESSIVE_PRODUCT_SURFACE: "spw.progressive-product/1";
  export type ProgressiveProductStatus = 'complete' | 'partial';
  export interface ProgressiveProductSequence {
      index: number;
      total: number;
  }
  export interface ProgressiveProductCompleteness {
      /** Completeness of the requested fields, not of every deeper product. */
      basis: 'requested-fields';
      value: number;
      included: readonly string[];
      omitted: readonly string[];
  }
  export interface ProgressiveProductRecord<ProductId extends string = string, Stage extends string = string, Data = unknown, Completeness extends ProgressiveProductCompleteness = ProgressiveProductCompleteness> {
      surface: typeof PROGRESSIVE_PRODUCT_SURFACE;
      product: ProductId;
      revision: number;
      ir: IrKind;
      sequence: ProgressiveProductSequence;
      stage: Stage;
      status: ProgressiveProductStatus;
      completeness: Completeness;
      /** Products or fields intentionally left for a deeper request. */
      deferred: readonly string[];
      /** Time from request start until this product became available. */
      elapsedMs: number;
      data: Data;
  }
  export interface BuildProgressiveProductInput<ProductId extends string, Stage extends string, Data> {
      product: ProductId;
      revision: number;
      ir: IrKind;
      sequence: ProgressiveProductSequence;
      stage: Stage;
      included: readonly string[];
      omitted?: readonly string[];
      deferred?: readonly string[];
      elapsedMs: number;
      data: Data;
  }
  export function buildProgressiveProduct<ProductId extends string, Stage extends string, Data>(input: BuildProgressiveProductInput<ProductId, Stage, Data>): ProgressiveProductRecord<ProductId, Stage, Data>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/ref" {
  /**
   * Addressable IR handles — portable identity for intermediates.
   *
   * Product identity (irRefKey) includes kind, uri, contentHash, dialect,
   * channel, lens, schema, and producer when present.
   * Retention stamps (bornBeat / session beat) and request epoch never key.
   *
   * @see docs/theory/spw/operational-field.spw
   * @see packages/spw-seed/src/ir/field-brands.ts
   */
  import type { IrKind } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/kinds";
  /** Stability / effect wall (aligned with runtime StabilityChannel). */
  export type IrChannelId = 'stable' | 'trial' | 'draft' | 'live' | 'experimental' | 'consumer' | 'ocean' | string;
  /** Lens that mutates what identifiers mean during traversal. */
  export type IrLensLevel = 'file' | 'frame' | 'body' | 'reg' | 'graph' | 'session' | 'corpus';
  export interface IrLens {
      level: IrLensLevel;
      /** Opaque id for cache keys (e.g. stack hash, bias axis, crawl depth). */
      id: string;
      labels?: readonly string[];
      biasAxis?: string;
      /** Optional free-form params for unique opt channels. */
      params?: Record<string, string | number | boolean>;
  }
  /**
   * Content-addressed + channel-keyed handle for any IR slice.
   * Prefer this over raw paths when composing CLI/LSP/runtime stages.
   */
  export interface IrRef {
      kind: IrKind;
      /** Repo-relative or opaque uri when surface-bound. */
      uri?: string;
      contentHash?: string;
      dialect?: string;
      channel?: IrChannelId;
      lens?: IrLens;
      /** Stage or producer id (parse, hot-session, lsp, …). */
      producer?: string;
      /**
       * Retention / birth stamp when known (session beat).
       * Never participates in irRefKey product identity.
       */
      bornBeat?: number;
      /** Schema version of payload shape (producer schema id). */
      schema?: string;
  }
  /** Fields that participate in durable product identity. */
  export type IrRefKeyParts = Pick<IrRef, 'kind' | 'uri' | 'contentHash' | 'dialect' | 'channel' | 'lens' | 'schema' | 'producer'>;
  /**
   * Stable string key for maps / product caches.
   * Excludes bornBeat (retention) and any request-epoch material.
   */
  export function irRefKey(ref: IrRefKeyParts): string;
  export function irRef(kind: IrKind, parts?: Omit<IrRef, 'kind'>): IrRef;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/refactor-plan" {
  /**
   * Versioned corpus-refactor plan card.
   *
   * This is the reviewable product hosts already open. Selection hashes,
   * parent plans, worktree apply, and rebase remain named omissions until that
   * lifecycle lands — they are not silently implied by JSON.
   *
   * A path rename re-aims citations but never moves the file: the card carries
   * the move as a command to run, and lists links in files the parser does not
   * own (Markdown, HTML) rather than editing them.
   */
  import type { EffectGrade } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/differential";
  import type { SemanticEdit } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/semantic-edit";
  export const REFACTOR_PLAN_SURFACE: "spw.refactor.plan/1";
  export const REFACTOR_PLAN_OMISSIONS: readonly [
      "selection_hashes",
      "parent_plan",
      "worktree_apply",
      "rebase"
  ];
  export type RefactorPlanMode = 'plan' | 'write';
  export type RefactorRenameKind = 'mark' | 'anchor' | 'case' | 'mood' | 'path';
  export interface RefactorPlanRuleCard {
      id: string;
      description: string;
      effectGrade: EffectGrade;
  }
  export interface RefactorPlanFileCard {
      file: string;
      edits: SemanticEdit[];
      conflicts: number;
      withheld: number;
      wrote: boolean;
  }
  /** A move the plan assumes; the host runs `command`, the refactor never does. */
  export interface RefactorPlanMoveCard {
      /** Consumer-root-relative. */
      from: string;
      /** Consumer-root-relative. */
      to: string;
      kind: 'file' | 'directory';
      /** `pending` until the path sits at `to`; a `moved` card's command is already spent. */
      state: 'pending' | 'moved';
      command: string;
  }
  /** A line in a file the parser does not own that names a moved path. Listed, never edited. */
  export interface RefactorPlanUnownedLink {
      file: string;
      line: number;
      text: string;
  }
  export interface RefactorPlanCard {
      surface: typeof REFACTOR_PLAN_SURFACE;
      mode: RefactorPlanMode;
      effect: EffectGrade;
      write: boolean;
      rules: RefactorPlanRuleCard[];
      files: number;
      totalEdits: number;
      totalConflicts: number;
      omitted: readonly string[];
      next: string[];
      report: RefactorPlanFileCard[];
      moves: RefactorPlanMoveCard[];
      unowned: RefactorPlanUnownedLink[];
  }
  export interface BuildRefactorPlanCardInput {
      write: boolean;
      rules: RefactorPlanRuleCard[];
      totalEdits: number;
      totalConflicts: number;
      report: RefactorPlanFileCard[];
      renameSpecs?: string[];
      moves?: RefactorPlanMoveCard[];
      unowned?: RefactorPlanUnownedLink[];
  }
  export function buildRefactorPlanCard(input: BuildRefactorPlanCardInput): RefactorPlanCard;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/ir/slices" {
  /**
   * Typed IR slice payloads — light shapes stages may attach to IrNode.data.
   * Prefer extending these over inventing parallel ad-hoc objects per command.
   */
  import type { IrRef } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/ref";
  import type { FlowProtocolModule } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/flow-protocol";
  import type { GeometricResonanceReport } from "spw-release:2026.12.27/workbench/spw-seed/src/canonical/geometric-resonance";
  /** Glob/list/stdin selection of surfaces (and optional AST node pin). */
  export interface SelectionIR {
      uris: string[];
      contentHashes?: Record<string, string>;
      globs?: string[];
      stdin?: boolean;
      /** Optional selector id or AST dump ref. */
      selector?: string;
      /** Byte span when selection is range-addressed (pairs with Patch). */
      span?: {
          start: number;
          end: number;
      };
      /** Nest-path skeleton pin from scanNestPaths. */
      nestSkeleton?: string;
  }
  /** Multi-axis stack (dialect × review × format × …). */
  export interface StackIR {
      dialect: string;
      dialectSource?: string;
      review?: string;
      format?: string;
      mutation?: string;
      reading?: string;
      domain?: string;
      contextMode?: string;
      lex?: string;
      metasyntax?: Record<string, boolean>;
  }
  /** Form geometry summary (not full GeometryReport). */
  export interface FormIR {
      maxDepth: number;
      braceKinds: string[];
      topOps: Array<{
          op: string;
          count: number;
      }>;
      lessons?: string[];
      method?: 'ast' | 'scan' | 'auto';
      /** Content hash of intermediate geometry bytecode when available. */
      contentHash?: string;
  }
  /**
   * Intermediate geometry bytecode citation — cache key + dense vectors for
   * later opt / workspace merge without retaining full GeometryReport.
   */
  export interface GeometryBytecodeIR {
      version: 'spw.geometry.bc/1';
      contentHash: string;
      maxDepth: number;
      unitCount: number;
      scheduleCount?: number;
      /** Optional cosine peer uris from field pass. */
      similar?: string[];
  }
  /**
   * Weighted geometric resonance edges (post-scheme).
   * Features allow reweight without re-scan (agent / thrift schemes).
   */
  export interface ResonanceIR {
      scheme: string;
      edges: Array<{
          type: string;
          ends: [
              string,
              string
          ];
          strength: number;
          features?: Record<string, number>;
          uri?: string;
          line?: number;
      }>;
  }
  /** Graph neighborhood / corpus topo slice. */
  export interface GraphIR {
      hubs?: string[];
      orphans?: string[];
      edges?: Array<{
          from: string;
          to: string;
          kind?: string;
      }>;
      ego?: {
          center: string;
          depth: number;
          neighbors: string[];
      };
  }
  /** Attention prior for multi-file crawls. */
  export interface AttentionIR {
      focusUri?: string;
      probeHeat?: number;
      editRecency?: number;
      hubPull?: number;
      order?: string[];
  }
  /**
   * Measure family observation / reconcile slice.
   * Family id comes from Spw registry (mass = thrift specialization).
   */
  export interface MeasureIR {
      family: string;
      /** Operator+identifier product, e.g. %mass */
      product?: string;
      scheme?: string;
      plane?: string;
      scopeKind?: string;
      algorithm?: string;
      form?: string;
      verdicts?: Array<{
          key: string;
          verdict: string;
          declared?: number;
          observed?: number;
      }>;
      missing?: string[];
      /** Attentional scope target when known. */
      scopeTarget?: string;
  }
  /** Stream window / ordered items. */
  export interface StreamIR {
      items: unknown[];
      cursor?: number;
      dialect?: string;
      window?: number;
  }
  /** Cache tier stats / entry citation. */
  export interface CacheIR {
      key: string;
      tier?: 'hot' | 'warm' | 'cold';
      hit?: boolean;
      stats?: {
          size: number;
          hits: number;
          misses: number;
      };
  }
  /** Precipitate citation (stage fallout without full payload). */
  export interface PrecipitateCite {
      stage: string;
      delta: string;
      at?: string;
      /** Ref to full precipitate if stored. */
      ref?: IrRef;
  }
  /** Envelope meta block for CLI/LSP v2-style disclosure. */
  export interface EnvelopeMeta {
      ir?: IrRef[];
      cache?: CacheIR;
      channel?: string;
      lens?: string;
      optChannels?: string[];
      interconnect?: {
          nodeCount: number;
          edgeCount: number;
          openOpts: string[];
      };
  }
  /** Bundle often returned by surface/hot inspect. */
  export interface SurfaceCardIR {
      uri?: string;
      stack: StackIR;
      form?: FormIR;
      graph?: GraphIR;
      phrases?: Record<string, number>;
      flow?: FlowProtocolModule;
      geometric?: GeometricResonanceReport;
      probeSummary?: string;
      experimental?: {
          known: string[];
          unknown: string[];
      };
      attention?: AttentionIR;
      cache?: CacheIR;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/learn/index" {
  /**
   * Learn — the quest steps and the reader vocabulary every host shares.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  export { CONTAINER_READER_NAMES, OPERATOR_READER_NAMES, formatLineReading, readMarks, type LineReading, type ReaderMark, } from "spw-release:2026.12.27/workbench/spw-seed/src/learn/readers";
  export { QUEST_CHECKS, QuestFormatError, checkLine, checkStep, literalText, loadQuest, type CheckLineOptions, type Quest, type QuestCheckResult, type QuestLineRole, type QuestStep, } from "spw-release:2026.12.27/workbench/spw-seed/src/learn/quest";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/learn/quest" {
  /**
   * Quest — the first steps into Spw, read from docs/learn/quest.spw.
   *
   * loadQuest walks the parsed quest file (never a regex over its text) and
   * returns the steps in file order. checkStep parses a line with the real parser
   * and tests it against the shape the step's `check` names in ^["checks"].
   * Every host — the CLI, the language server, an editor walkthrough — imports
   * these two functions so a step passes or fails the same way everywhere.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { SeedNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type LineReading } from "spw-release:2026.12.27/workbench/spw-seed/src/learn/readers";
  /** One quest step, fields as written in quest.spw. */
  export interface QuestStep {
      id: string;
      try: string;
      /** Follow-on lines checked with the same step (empty when the step has none). */
      then: string[];
      reads: string;
      notice: string;
      /** Name of the shape in ^["checks"] that a line must have. */
      check: string;
      grow: string;
      /** Panel fields a host may draw; absent when the step does not set them. */
      scene?: string;
      speaker?: string;
      bubble?: string;
      layer?: string;
      /** Every field as written, the optional ones included. */
      fields: Record<string, string | string[]>;
  }
  export interface Quest {
      /** The file's `#>` name. */
      name: string | null;
      steps: QuestStep[];
      /** Check name → the shape it describes, from ^["checks"]. */
      checks: Record<string, string>;
      /** Host name → what that host does, from ^["hosts"]. */
      hosts: Record<string, string>;
      /** Every other top-level ^["name"] frame's `key = "text"` fields (storyboard, intent). */
      frames: Record<string, Record<string, string>>;
  }
  /** Which line of a step a shape belongs to. */
  export type QuestLineRole = 'try' | 'then';
  export interface QuestCheckResult {
      step: string;
      check: string;
      line: string;
      pass: boolean;
      /** True when the parse succeeded. */
      parsed: boolean;
      /** Parser error messages, if any. */
      errors: string[];
      /** For checks with a separate `then` shape: which shape the line met. */
      matched?: QuestLineRole;
      /**
       * Set when the parser cannot decide the check: `commands` means a terminal or
       * agent host must run the commands and pass on their exit codes.
       */
      host?: 'commands';
      reading: LineReading;
  }
  export interface CheckLineOptions {
      /** Check against the `try` or the `then` shape; omitted, either shape passes. */
      role?: QuestLineRole;
  }
  export class QuestFormatError extends Error {
      constructor(message: string);
  }
  type Shape = (ast: SeedNode) => boolean;
  interface ShapeCheck {
      kind: 'shape';
      /** One shape for every line, or a shape per line role. */
      shape: Shape | Record<QuestLineRole, Shape>;
  }
  interface HostCheck {
      kind: 'commands';
  }
  /** The shapes ^["checks"] names, implemented over the parse result. */
  export const QUEST_CHECKS: Readonly<Record<string, ShapeCheck | HostCheck>>;
  /** Read the steps, checks and hosts from quest.spw source. Throws QuestFormatError. */
  export function loadQuest(source: string): Quest;
  /** Text inside a string or phrase token, with `\x` escapes undone. */
  export function literalText(raw: string): string;
  /** Check a line against one step of a loaded quest. */
  export function checkStep(quest: Quest, stepId: string, line: string, options?: CheckLineOptions): QuestCheckResult;
  /** Check a line against a named shape from ^["checks"]. */
  export function checkLine(checkName: string, line: string, options?: CheckLineOptions): Omit<QuestCheckResult, 'step'>;
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/learn/readers" {
  /**
   * Reader names — what a person calls each operator and container while reading.
   *
   * The names are the interpretive vocabulary of docs/theory/spw/operators.spw
   * (`operators` and `containers` facets). They are reader-facing labels, not a
   * runtime behavior table; learn/readers.test.ts parses that file and holds this
   * table to it.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /** Operator sigil → reader name (docs/theory/spw/operators.spw `operators`). */
  export const OPERATOR_READER_NAMES: Readonly<Record<string, string>>;
  /** Brace pair → reader name (docs/theory/spw/operators.spw `containers`). */
  export const CONTAINER_READER_NAMES: Readonly<Record<string, string>>;
  /** One mark found in a line, with the name a reader gives it. */
  export interface ReaderMark {
      /** The written sigil (`~`) or brace pair (`[]`). */
      mark: string;
      /** Reader name from operators.spw (`potential`, `mode`). */
      name: string;
  }
  /** What a reader sees in a parsed line: operators and containers, first-seen order. */
  export interface LineReading {
      operators: ReaderMark[];
      containers: ReaderMark[];
  }
  /**
   * Name the operators and containers in a parse tree.
   *
   * Operators come from Operation and PathRef nodes, `@` from Reference nodes,
   * `#` from particles (`#>name`), and `~ #` from annotations (`~#name`).
   * Containers come from Frame `[]`, Body `{}`, Scope `()` and Capsule `< >`.
   * Marks without a reader name (`<< >>`, `(( ))`) are left out, not renamed.
   */
  export function readMarks(root: ASTNode | undefined): LineReading;
  /** `~ potential, [] mode` — one line for terminals and hovers. */
  export function formatLineReading(reading: LineReading): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/commit-ref" {
  import type { Token } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * The shapes a version-control id is written in, as data. A caller passes the
   * shapes its workspace uses; the default is git's SHA-1 form, which is what
   * every plan file has written so far.
   *
   *   git_sha1    7 to 40 lowercase hex: a commit, abbreviated or whole
   *   git_sha256  7 to 64 lowercase hex: a commit in a repository whose object
   *               format is sha256 (git rev-parse --show-object-format)
   *   jj_change   a jj change id, which stays the same when the commit it names is
   *               rewritten; jj writes it in the letters k to z (reverse hex), 32
   *               long, shown abbreviated, so 8 to 32 here. Taken from jj's
   *               documentation, not from running jj: no jj was installed where
   *               this was written.
   *
   * A jj change id is only ever read in the landed position, never as a cited id
   * in prose: words such as "tomorrow" are made of the same letters.
   */
  export const REVISION_ID_FORMS: {
      readonly git_sha1: {
          readonly pattern: "[0-9a-f]{7,40}";
          readonly identity: "content";
      };
      readonly git_sha256: {
          readonly pattern: "[0-9a-f]{7,64}";
          readonly identity: "content";
      };
      readonly jj_change: {
          readonly pattern: "[k-z]{8,32}";
          readonly identity: "change";
      };
  };
  export type RevisionIdForm = keyof typeof REVISION_ID_FORMS;
  export const DEFAULT_REVISION_ID_FORMS: readonly RevisionIdForm[];
  /** Which form an id is in, among those given; the first that matches whole. */
  export function revisionIdForm(id: string, forms?: readonly RevisionIdForm[]): RevisionIdForm | null;
  /**
   * A landed commit in a plan file names the change it landed in as its
   * scene: `.[name](551bb419): "subject"`. Most short hashes start with a
   * digit, which the ordinary matchers split into a number and a word. When an
   * id in one of the workspace's forms exactly fills the parentheses, keep it
   * one identifier and mark it `commit_ref`, so editors can resolve, link and
   * check it.
   */
  export function readCommitRef(state: LexerState, forms?: readonly RevisionIdForm[]): Token<'IDENTIFIER'> | null;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/dispatch" {
  /**
   * Declarative First-Character Lexer Dispatch
   *
   * Replaces linear scanning across all token matchers with a profile-derived
   * first-character dispatch table. Every rule preserves the exact canonical
   * precedence order while making multi-matcher glyph overlaps (`#`, `~`, `.`,
   * `<`, `>`, `-`, `/`, `=`, `!`, `b`, `h`, `t`, `f`) explicit and inspectable.
   */
  import type { LexProfile } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type TokenMatcher } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/index";
  export interface LexDispatchRule {
      name: string;
      matcher: TokenMatcher;
      /** Leading characters that may trigger this rule, or `'whitespace'` for `/\s/`. */
      starts: ReadonlySet<string> | 'whitespace';
      /** Contextual guard checked by tokenize() before running this rule. */
      guard?: 'notHashStage';
  }
  export interface LexerDispatchTable {
      profileId: string;
      /** Ordered rules for each known leading character. */
      byChar: ReadonlyMap<string, readonly LexDispatchRule[]>;
      /** Fallback rule for non-ASCII whitespace matched by `/\s/`. */
      whitespaceRule: LexDispatchRule;
      /** Canonical precedence-ordered rule list for this profile. */
      rules: readonly LexDispatchRule[];
  }
  export interface LexDispatchEntry {
      char: string;
      rules: string[];
      /** True when more than one rule competes on this leading character. */
      ambiguous: boolean;
  }
  /**
   * Build (or retrieve cached) first-character dispatch table for a `LexProfile`.
   * Filtering the canonical ordered rule list per character guarantees identical
   * precedence to a linear scan for any built-in or custom profile.
   */
  export function buildLexerDispatch(profile?: LexProfile | string): LexerDispatchTable;
  /**
   * Introspect the first-character dispatch table for lexer design & debugging.
   * Lists every mapped leading character with its ordered candidate rules and
   * whether multiple rules compete on that character.
   */
  export function describeLexerDispatch(profile?: LexProfile | string): LexDispatchEntry[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/gaps" {
  import type { GapClass, Token, TokenGap } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * The class of one interval: tight with nothing in it, open within a line,
   * cadence across lines, episode across a blank line, a line holding nothing
   * but whitespace. A comment on a line of its own is commentary, not a break,
   * so a gap that crosses only comment lines is a cadence however many line
   * breaks it holds; TokenGap.lineBreaks still counts every one.
   */
  export function classifyGap(raw: string): GapClass;
  /**
   * Classify exact source intervals between adjacent lexical anchors.
   * Whitespace and comments remain available as trivia token indices rather than
   * being flattened into an anonymous width.
   */
  export function classifyTokenGaps(source: string, tokens: readonly Token[]): TokenGap[];
  /**
   * Stamp `leftGap` and `rightGap` directly onto every non-trivia, non-EOF anchor
   * token in `tokens` so downstream grammar rules and tools can inspect gap
   * topology in O(1) without rescanning trivia.
   */
  export function stampTokenGapEdges(source: string, tokens: Token[]): void;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/index" {
  /**
   * Spw Lexer
   *
   * Generator-based tokenizer that yields ParseEvents for each token.
   */
  export { type LexerState, createLexerState, getPosition, advance, peek, peekString, isAtEnd } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  export { type TokenMatcher } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/index";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/index";
  export { tokenize } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/tokenize";
  export { lex } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/lex";
  export { buildLexerDispatch, describeLexerDispatch, type LexDispatchEntry, type LexDispatchRule, type LexerDispatchTable, } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/dispatch";
  export { classifyGap, classifyTokenGaps } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/gaps";
  export { DEFAULT_LEX_PROFILE, PROSE_LEX_PROFILE, NRANGE_LEX_PROFILE, COMPARISON_LEX_PROFILE, registerLexProfile, resolveLexProfile, getLexProfile, listLexProfiles, buildOperatorMap, buildConnectorMap, } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/profiles";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/lex" {
  import type { LexOptions, LexOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Collect all tokens from input (convenience function)
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   * @spw:lens:syntactic - tokenization operates purely on form
   */
  export function lex(input: string, options?: LexOptions): LexOutput;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/apposition" {
  /**
   * Apposition Matcher
   *
   * `~#(nearest neighbor)` and `~#lens(living system)` — a label attached to a
   * container from outside it. `~#name: value` states a datum; an apposition states
   * how to hold the thing beside it, and the parens are the `@` container, so
   * the label is perspectival by construction rather than by convention.
   *
   * The body is taken raw to the matching paren. An apposition carries prose — an
   * apostrophe, a comma, a percent, an arrow — and lexing it as tokens would
   * make ordinary phrasing a syntax error, which is the failure that drove
   * people to comments in the first place.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /** The label text and name carried by an APPOSITION token. */
  export interface AppositionParts {
      /** Declared name, or null when the apposition is anonymous. */
      name: string | null;
      /** Raw label text between the parens. */
      body: string;
  }
  /**
   * Split an APPOSITION token's source text into its name and body.
   *
   * Consumers should read an apposition through this rather than re-deriving the
   * split, so the token stays the single description of the form.
   */
  export function appositionParts(value: string): AppositionParts;
  export function matchApposition(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/comments" {
  /**
   * Comment Matchers
   *
   * Spw has no block comments. `/` is unassigned in the operator lattice, so
   * `/*` must not open anything — a stray one used to swallow the rest of a
   * surface silently. Prose titles use `# ` (hash + space) line comments so
   * narrative headers do not collide with operator `#`, particles `#:`/`#>`,
   * or set forms `#[…]`. Inline notes also use `//` or annotations.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match line comment: // ...
   */
  export function matchLineComment(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
  /**
   * Match narrative hash-line prose: `# …` to end of line.
   *
   * Requires whitespace (or EOL) immediately after `#` so structural forms stay:
   * `#yes`, `#[a]`, `#:layer`, `#>id`, `#{…}`.
   */
  export function matchHashLineProse(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/connectors" {
  /**
   * Connector Matcher
   *
   * Spw connectors: .. | || / -> ~> ; (+ extras from profile)
   * Digraphs (`||`, `->`, `..`) win over single-char via longest-match sort.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match Spw connectors: .. | & / ->
   */
  export function createConnectorMatcher(connectorMap?: Record<string, string>): (state: LexerState, depth: number) => Generator<ParseEvent, Token | null, void>;
  export function matchConnector(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/containers" {
  /**
   * Container Matcher
   *
   * Container delimiters: ( ) [ ] { }
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match container delimiters: ( ) [ ] { } plus streaming/capsule shells.
   * Fused n-range `((` / `))` is opt-in via `state.nrangeDelimiters`; by default
   * doubled parens lex as plain nested `(` / `)`, matching `[[` and `{{`.
   */
  export function matchContainer(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/identifiers" {
  /**
   * Identifier Matchers
   *
   * Identifiers and annotations.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match identifier: letter (letter | digit | _ | -)* with optional tight
   * dot-connected segments. A dot belongs to the identifier only when another
   * identifier segment starts immediately after it, and a hyphen only when the
   * arrow -> does not start there: a->b is a, the join, b.
   * Also detects standalone _ as a HOLE token.
   */
  export function matchIdentifier(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
  /**
   * Match annotation: ~#identifier
   */
  export function matchAnnotation(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/index" {
  /**
   * Token Matchers
   *
   * Export all token matchers for the lexer.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  export type TokenMatcher = (state: LexerState, depth: number) => Generator<ParseEvent, Token | null, void>;
  export { matchWhitespace } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/whitespace";
  export { matchLineComment, matchHashLineProse } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/comments";
  export { matchApposition, appositionParts, type AppositionParts } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/apposition";
  export { matchParticle } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/particles";
  export { matchOperator, createOperatorMatcher } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/operators";
  export { matchConnector, createConnectorMatcher } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/connectors";
  export { matchContainer } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/containers";
  export { matchModifier } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/modifiers";
  export { matchHttpUrl, matchString, createStringMatcher, matchNumber, matchBoolean } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/literals";
  export { matchIdentifier, matchAnnotation } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/identifiers";
  export { matchPhrase } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/phrases";
  export { matchSpread, matchArrow } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/patterns";
  export { matchDot, matchColon, matchComma, matchComparison } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/punctuation";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/literals" {
  /**
   * Literal Matchers
   *
   * String, number, and boolean literals.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /** Bare HTTP(S) is one literal. Quote URLs containing Spw delimiters. */
  export function matchHttpUrl(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
  /**
   * Match string literals: "..." or '...'
   */
  export function createStringMatcher(allowedQuotes?: string[]): (state: LexerState, depth: number) => Generator<ParseEvent, Token | null, void>;
  export const matchString: (state: LexerState, depth: number) => Generator<ParseEvent, Token | null, void>;
  /**
   * Match number literals: 123, -30, 45.67, 1.5e-3, 280ms, -24dB, 440Hz
   */
  export function matchNumber(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
  /**
   * Match boolean literals: true, false
   */
  export function matchBoolean(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/modifiers" {
  /**
   * Modifier Matcher
   *
   * Spw modifiers (valence markers): bone, boon, bane, bonk, honk
   *
   * A valence word is a charge sign only when it stands alone. Inside a longer
   * word (boonberry) or a hyphenated name (bane-frame) it is part of that name.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match Spw modifiers: bone, boon, bane, bonk, honk
   */
  export function matchModifier(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/operators" {
  /**
   * Operator Matcher
   *
   * Spw operators: ! ^ ~ ? * = @ # . & $ %  (12 sigils)
   * Context-sensitive: .{ emits DOT (facet constructor), not part of identifier.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match Spw operators: ! ^ ~ <> ? * = @ #
   */
  export function createOperatorMatcher(operatorMap?: Record<string, string>): (state: LexerState, depth: number) => Generator<ParseEvent, Token | null, void>;
  export function matchOperator(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/particles" {
  /**
   * Particle Matcher
   *
   * The `#` particle lattice: `⟨stance⟩#⟨aim⟩name`. `#` is the resonance /
   * metadata plane; the postfix **aim** says what the mark does on that plane —
   * `>` deixis (points at the node that follows), `:` case (classifies its
   * bearer's role). See `.agents/plans/directive-lattice/PLAN.md`.
   *
   * Three aims lex here: `>` deixis, `:` case, and `!` mood (asserts pragmatic
   * force — migrated off the operator path 2026-07-23, ONF change user-approved).
   * `##` is unoccupied in the corpus and `~#` aspect keeps its bespoke
   * matchAnnotation until its value-binding semantics migrate deliberately.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /** Aims recognized as PARTICLE tokens. */
  export const PARTICLE_AIMS: ReadonlySet<string>;
  /**
   * Match `#⟨aim⟩name` (e.g. `#>anchor`, `#:layer`). The name is required —
   * a bare `#>` or `#:` is left for other matchers so no current parse shifts.
   */
  export function matchParticle(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/patterns" {
  /**
   * Pattern Matchers
   *
   * SPREAD (...) and ARROW (=>) tokens.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match spread: ...
   */
  export function matchSpread(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
  /**
   * Match arrow: =>
   */
  export function matchArrow(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/phrases" {
  /**
   * Phrase Matcher
   *
   * Matches backtick-delimited phrases: `...`
   * These are the canonical string form in Spw (guillemets normalize to backticks).
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   * @spw:lens:syntactic - phrase tokenization operates purely on form
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match backtick phrase: `...` → PHRASE token
   *
   * Supports multiline phrases (used across canon examples). Escaped backticks
   * (\`) are consumed literally; reaching EOF without a closing backtick emits
   * a recoverable lexer error instead of silently succeeding.
   */
  export function matchPhrase(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/punctuation" {
  /**
   * Punctuation Matchers
   *
   * Dot, colon, comma, and comparison operators.
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match dot (.)
   *
   * Used for modifier chains and dotpaths.
   * Note: `..` is handled by the connector matcher, and decimals are handled by the number matcher.
   */
  export function matchDot(_state: LexerState, _depth: number): Generator<ParseEvent, Token | null, void>;
  /**
   * Match colon
   */
  export function matchColon(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
  /**
   * Match comma
   */
  export function matchComma(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
  /**
   * Match two-char comparison digraphs: == != <= >=
   *
   * Kept non-core in the grammar: `<` / `>` are capsule delimiters, `=` is
   * configuration/binding, `!` is action, and `<=` collides with `<=>`
   * (see .spw/caches/journal/2026-11-14-marks-memory-timing.spw:508).
   */
  export function matchComparison(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/matchers/whitespace" {
  /**
   * Whitespace Matcher
   */
  import type { Token, ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { LexerState } from "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state";
  /**
   * Match whitespace characters
   */
  export function matchWhitespace(state: LexerState, depth: number): Generator<ParseEvent, Token | null, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/profiles" {
  /**
   * Lexer Profiles
   *
   * Registry and helpers for tunable lexing.
   */
  import type { LexProfile } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /** All Spw operator sigils — must stay consistent with OperatorKind in types/token.ts */
  export const DEFAULT_OPERATOR_MAP: {
      readonly '!': "!";
      readonly '^': "^";
      readonly '~': "~";
      readonly '?': "?";
      readonly '*': "*";
      readonly '=': "=";
      readonly '@': "@";
      readonly '#': "#";
      readonly '.': ".";
      readonly '&': "&";
      readonly $: "$";
      readonly '%': "%";
      readonly '<>': "<>";
  };
  export const DEFAULT_CONNECTOR_MAP: Record<string, string>;
  export const DEFAULT_LEX_PROFILE: LexProfile;
  export const PROSE_LEX_PROFILE: LexProfile;
  /** Opt-in profile retaining fused `((` / `))` n-range delimiters. */
  export const NRANGE_LEX_PROFILE: LexProfile;
  /** Opt-in profile retaining fused C-style `==`, `!=`, `<=`, `>=` comparison digraphs. */
  export const COMPARISON_LEX_PROFILE: LexProfile;
  export function registerLexProfile(profile: LexProfile): void;
  export function getLexProfile(id: string): LexProfile | undefined;
  export function listLexProfiles(): LexProfile[];
  export function resolveLexProfile(profile?: LexProfile | string): LexProfile;
  export function buildOperatorMap(profile?: LexProfile): Record<string, string>;
  export function buildConnectorMap(profile?: LexProfile): Record<string, string>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/state" {
  /**
   * Lexer State Management
   *
   * State tracking and position helpers for the lexer.
   */
  import type { ErrorEventData, ParseEvent, Position, Token, TokenEventData } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export interface LexerState {
      input: string;
      offset: number;
      line: number;
      column: number;
      /** N-ranges (( … )) open and not yet closed: )) closes one only while one is open, and is two ) otherwise. */
      nrangeDepth?: number;
      /** Opt-in flag to fuse `((` / `))` as n-range delimiters (default false: plain nested parens). */
      nrangeDelimiters?: boolean;
      /** Opt-in flag to fuse `==`, `!=`, `<=`, `>=` as COMPARISON digraphs (default false). */
      comparisonDigraphs?: boolean;
      /** Streams << … >> open and not yet closed: >> closes one only while one is open, and is two > otherwise. */
      streamDepth?: number;
      /** When false (eventPolicy !== 'trace'), matchers skip allocating and yielding per-token trace events. */
      trace?: boolean;
  }
  export function createLexerState(input: string): LexerState;
  export function getPosition(state: LexerState): Position;
  export function advance(state: LexerState, count?: number): void;
  export function peek(state: LexerState, offset?: number): string;
  export function peekString(state: LexerState, length: number): string;
  export function isAtEnd(state: LexerState): boolean;
  /** Build a lexer token trace event; callers gate with `if (state.trace !== false)`. */
  export function tokenEvent(rule: string, token: Token, depth: number): ParseEvent<TokenEventData>;
  /** Build a lexer error diagnostic event. */
  export function errorEvent(rule: string, position: Position, data: ErrorEventData, depth: number): ParseEvent<ErrorEventData>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/tokenize" {
  import type { Token, ParseEvent, LexOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Tokenize input, yielding ParseEvents for each token and returning all tokens.
   */
  export function tokenize(input: string, depth?: number, options?: LexOptions): Generator<ParseEvent, Token[], void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/lexer/word-pattern" {
  /**
   * The lexer's tokens as POSIX extended regular expressions, for tools that
   * split text without a Spw parser: git's word diff (diff.<driver>.wordRegex)
   * and hunk headers (diff.<driver>.xfuncname).
   *
   * The word pattern is derived from the operator and connector tables the lexer
   * reads (profiles.ts) and the particle aims, so a multi-character mark (`#>`,
   * `..`, `~>`) stays one word in a diff and a new mark in the tables reaches it.
   * The frame pattern matches an unindented line that opens a body (`^["commits"]{`,
   * `!["card"]{`, `^gravity{`) or an anchor (`#>name`): the nearest one above a hunk
   * is what the hunk sits in. Over this repository's last 60 commits touching .spw
   * files, git's default left 1,102 of 1,104 hunks with no header; this pattern
   * names a frame or anchor for 1,024.
   */
  /** Every mark the lexer reads as one token that is longer than one character, longest first. */
  export function multiCharacterMarks(): string[];
  /**
   * A word for git's word diff: a multi-character mark, a name, a number, a run of
   * bytes outside ASCII (an em dash stays whole), or any other single character.
   */
  export function spwWordPattern(): string;
  /** An unindented line that opens a body, or an anchor: what a hunk header should name. */
  export const SPW_FRAME_LINE = "^([~?!@.&*=$%^][^{]*[{].*|#>[A-Za-z_].*)$";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/line/index" {
  /**
   * line/ — slot reading: one line's word and pair slots, read in any order and
   * written back without losing a byte. A browser-safe text reader; the parser's
   * agreement with it is tracked in brace-slot-reading.
   */
  export { readLine, readLineGroups, readAt, readRange } from "spw-release:2026.12.27/workbench/spw-seed/src/line/read";
  export type { SlotReading, SlotSpan, LinePart, LineCompound, LineGroup, LineGroupJoin, LineGroupsReading } from "spw-release:2026.12.27/workbench/spw-seed/src/line/read";
  export { writeLine, writeAt, joinParts } from "spw-release:2026.12.27/workbench/spw-seed/src/line/write";
  export type { LineChange } from "spw-release:2026.12.27/workbench/spw-seed/src/line/write";
  export { SLOT_KEYS, SLOT_NAMES, PAIRS, JOIN_MARKS, BONDS, SEPARATORS, VALENCE_WORDS, } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
  export type { SlotKey, PairKey, JoinMark, BondName, Separator } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/line/names" {
  /**
   * The names a slot reading uses: the five slots of one line, the brace pair
   * each pair slot is written with, the joins between two lines and the bonds
   * they name, and the separators a body's parts are written with.
   *
   * Reader names agree with learn/readers.ts (CONTAINER_READER_NAMES,
   * OPERATOR_READER_NAMES); names.test.ts holds them together. They are copied
   * rather than imported so the reader slice does not pull in the AST walker.
   */
  /** The slots of one line: the word, and the four pairs that may follow or lead it. */
  export const SLOT_KEYS: readonly [
      "word",
      "mode",
      "body",
      "scene",
      "concept"
  ];
  export type SlotKey = (typeof SLOT_KEYS)[number];
  export type PairKey = Exclude<SlotKey, 'word'>;
  /** Which lite-scanner bound each pair slot is written with. */
  export type PairBound = 'frame' | 'body' | 'scope' | 'capsule';
  export const PAIRS: Readonly<Record<PairKey, {
      open: string;
      close: string;
      bound: PairBound;
  }>>;
  /** The pair slot a lite-scanner bound opens, if any. */
  export const PAIR_OF_BOUND: Readonly<Partial<Record<string, PairKey>>>;
  /**
   * Each slot's names: the brace pair it is written with, the name a reader
   * gives it (docs/theory/spw/operators.spw `containers`), and the key a
   * consumer's slot reader has used for it (subject, scope, projection).
   */
  export const SLOT_NAMES: Readonly<Record<SlotKey, {
      pair: string | null;
      reader: string;
      site: string;
  }>>;
  /** Marks that join two lines, and the bond each one names. */
  export const JOIN_MARKS: readonly [
      "~",
      "^",
      "&",
      "@"
  ];
  export type JoinMark = (typeof JOIN_MARKS)[number];
  export type BondName = 'potential' | 'ascension' | 'subject' | 'perspective';
  export const BONDS: Readonly<Record<JoinMark, BondName>>;
  /** Body separators, in the precedence a body is split by: a sequence, a list, a movement, a tight body. */
  export const SEPARATORS: readonly [
      ";",
      ",",
      "~>",
      "."
  ];
  export type Separator = (typeof SEPARATORS)[number] | '';
  /** Valence words that may lead a line as its charge: bone.boon home[x]. */
  export const VALENCE_WORDS: readonly [
      "bone",
      "boon",
      "bane",
      "bonk",
      "honk"
  ];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/line/read" {
  /**
   * Slot reading: what each brace pair of one line names, wherever it sits.
   *
   * A text reader, not the parser. It reads one line into its word and the four
   * pair slots — mode [ ], body { }, scene ( ), concept < > — with offsets, so a
   * writer can change one slot and leave every other byte as written. Pairs after
   * the word may come in any order, once each (the owner's call of 2026-11-05);
   * a scene or concept may lead the word. What it does not read is kept in
   * `rest`, never dropped. The parser's own reading of the same lines is held to
   * this table by brace-slot-reading's consumer_reader_parity.
   *
   * Joins are provisional (interpretation-trials, wonder_trial_joins): ~ ^ & @
   * join two lines only when spaced alike on both sides (a@b, a @ b); a mark
   * that touches one side stays with that word (plan = @plan, door~).
   */
  import { type BondName, type JoinMark, type PairKey, type Separator, type SlotKey } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
  /** One slot as written. For a pair, start/end include the braces and inner is the trimmed text between them. */
  export interface SlotSpan {
      text: string;
      start: number;
      end: number;
      innerStart: number;
      innerEnd: number;
  }
  /** One part of a body, read as a line of its own. */
  export interface LinePart {
      text: string;
      start: number;
      end: number;
      reading: SlotReading;
  }
  export interface LineCompound {
      mark: JoinMark;
      bond: BondName;
      /** Whether the mark is spaced (a @ b) rather than tight (a@b). */
      spaced: boolean;
      /** Offset of the mark in the source. */
      at: number;
      left: SlotReading;
      right: SlotReading;
  }
  export interface SlotReading {
      /** The whole text read from; every offset below is into it. */
      source: string;
      /** The range this reading covers. */
      start: number;
      end: number;
      /** A leading valence chain: bone.boon home[x] has charge ['bone', 'boon']. */
      charge: string[];
      chargeSpan?: {
          start: number;
          end: number;
      };
      /** Pairs written before the word: <person>home, (atlas)home. */
      lead: Array<'scene' | 'concept'>;
      /** The word; empty text, at the place a word would go, when none is written. */
      word: SlotSpan;
      slots: Partial<Record<PairKey, SlotSpan>>;
      /** Every slot in the order it was written, the word included when written. */
      order: SlotKey[];
      /** The body's parts, nesting and quotes respected; empty without a body. */
      parts: LinePart[];
      separator: Separator;
      /** Two readings joined by a mark; the slots above are then empty. */
      compound?: LineCompound;
      /** What no slot read, as written: the rest of this range, and for a whole line, every later line. */
      rest: string;
      restStart: number;
      /** Whether nothing but whitespace was left unread at this level. */
      whole: boolean;
  }
  /** Read the first line of `text`; later lines are kept in rest. */
  export function readLine(text: string): SlotReading;
  /** The reading at a path: 'a' and 'b' are the two sides of a join, a number is a body part. */
  export function readAt(text: string, path: ReadonlyArray<'a' | 'b' | number>): SlotReading | null;
  /** Read the range [start, end) of `source` as one expression. */
  export function readRange(source: string, start: number, end: number): SlotReading;
  /** A join separator between adjacent top-level groups in `readLineGroups`. */
  export interface LineGroupJoin {
      mark: ',' | ';' | '.';
      start: number;
      end: number;
  }
  /** One ordered group read by `readLineGroups`, with half-open UTF-16 offsets. */
  export interface LineGroup {
      text: string;
      start: number;
      end: number;
      reading: SlotReading;
  }
  /**
   * Multi-group single-line projection: reads all top-level comma/semicolon
   * peers and dot-joined container groups (`{...}.{...}`), preserving exact
   * half-open UTF-16 offsets and reporting any unread suffix explicitly.
   */
  export interface LineGroupsReading {
      source: string;
      groups: LineGroup[];
      joins: LineGroupJoin[];
      rest: string;
      restStart: number;
      whole: boolean;
  }
  /**
   * Project a line into ordered top-level groups and their exact UTF-16 joins.
   * Leaves `readLine()` single-expression semantics untouched while handling
   * multi-group lines such as `paired_turn` (`<({[a]})>,{[(<&>)]}`) and
   * `chamber_crawl` (`{...}.{...}.{...}<field>`) with zero silent truncation.
   */
  export function readLineGroups(text: string): LineGroupsReading;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/line/write" {
  /**
   * Writing a slot reading back: a change replaces only the bytes of the slots it
   * names, so a line keeps its author's order, spacing and every unread byte.
   *
   * With no change the source comes back as it was. A string replaces a slot's
   * text inside its braces (an empty string keeps the braces); null removes the
   * slot with its braces; a slot the line lacks is added after the last slot that
   * was read, before anything unread. A join's sides are written through
   * writeAt with the path 'a' or 'b'.
   */
  import { type Separator, type SlotKey } from "spw-release:2026.12.27/workbench/spw-seed/src/line/names";
  import { type SlotReading } from "spw-release:2026.12.27/workbench/spw-seed/src/line/read";
  export interface LineChange {
      /** The leading valence chain, written as one string: 'bone.boon'. */
      charge?: string | null;
      slots?: Partial<Record<SlotKey, string | null>>;
      /** The body's parts, joined back with the body's own separator. */
      parts?: readonly string[];
  }
  /** Join parts with a separator as a body writes it: a.b, a; b, a, b, a ~> b. */
  export function joinParts(parts: readonly string[], separator: Separator): string;
  /** The source with `change` written into this reading's slots; every other byte as it was. */
  export function writeLine(reading: SlotReading, change?: LineChange): string;
  /** Write a change at a path ('a' or 'b' for a join's side, a number for a body part); the whole text comes back. */
  export function writeAt(text: string, path: ReadonlyArray<'a' | 'b' | number>, change: LineChange): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/math/corpus" {
  /**
   * Corpus topography & familiarity — learn relationship interplay in a file set.
   *
   * Domain-agnostic: works for business/academic model packs and for novel
   * codebases that still share strands (path refs, roots, frames, sigils).
   *
   * @see docs/theory/spw/relationship-topography.spw
   */
  import { type DirectedGraph } from "spw-release:2026.12.27/workbench/spw-seed/src/math/graph";
  export type RelationKind = 'path' | 'root' | 'frame' | 'other';
  export interface CorpusLink {
      from: string;
      /** Target node. For file citations this is the file alone — never `file#anchor`. */
      to: string;
      kind: RelationKind;
      /** Optional line for navigation */
      line?: number;
      /** The citation as written (`./x.spw#a`, `@root/path`). */
      label?: string;
      /** Fragment the citation names inside `to`, kept off the node id. */
      anchor?: string;
  }
  export interface CorpusFileSignals {
      file: string;
      /** Operator sigil counts (prefix chars seen in source heuristically or from AST) */
      sigils: Record<string, number>;
      pathRefCount: number;
      rootRefCount: number;
      /**
       * Path refs that name no corpus file because they classify as external
       * (a URI scheme — or prose such as `~"Note: …"` that reads as one). Counted so
       * they stay visible though they make no edge. Absent when zero.
       */
      externalRefCount?: number;
      frameCount: number;
      annotationHints: number;
      lineCount: number;
  }
  export interface HubScore {
      id: string;
      inDegree: number;
      outDegree: number;
      total: number;
  }
  export interface FamiliarityStrand {
      id: string;
      score: number;
      detail: string;
  }
  export interface TopographyReport {
      files: number;
      links: number;
      graph: DirectedGraph;
      cyclic: boolean;
      cycleWitness?: string[];
      /** Topo layers if DAG; empty if cyclic */
      layers: string[][];
      hubs: HubScore[];
      orphans: string[];
      brokenTargets: string[];
      /** Shared path basenames / frame names / sigil mix */
      strands: FamiliarityStrand[];
      sigilHistogram: Record<string, number>;
  }
  export interface FamiliarityCompare {
      sharedStrands: FamiliarityStrand[];
      onlyA: string[];
      onlyB: string[];
      cosineSigils: number;
      pathOverlap: number;
      frameOverlap: number;
  }
  /** Build directed graph from corpus links (nodes = files or logical ids). */
  export function graphFromLinks(links: CorpusLink[], extraNodes?: string[]): DirectedGraph;
  export function degreeHubs(g: DirectedGraph, top?: number): HubScore[];
  /** Layers from topo sort: successive freelist removals (Kahn layers). */
  export function topoLayers(g: DirectedGraph): string[][];
  export function basename(p: string): string;
  export function stem(p: string): string;
  /**
   * Aggregate topography from links + optional per-file signals.
   * `knownFiles` used to flag broken targets (edges to missing files).
   */
  export function analyzeTopography(links: CorpusLink[], opts?: {
      knownFiles?: Set<string>;
      signals?: CorpusFileSignals[];
      hubTop?: number;
      /**
       * Root shelf usage (`@shelf/…` name → count) tallied from every root ref as
       * written, including refs that made no edge. Without it the root_shelves
       * strand is read from the root links alone.
       */
      rootShelves?: Readonly<Record<string, number>>;
  }): TopographyReport;
  /** The shelf a root ref names: `biome/query/hot.spw` → `biome`. */
  export function rootShelfName(written: string): string;
  /** Compare two corpora for shared familiarity strands. */
  export function compareFamiliarity(a: TopographyReport, b: TopographyReport): FamiliarityCompare;
  /** Cheap sigil histogram from source text (strand-of-familiarity, not full parse). */
  export function heuristicSigilHistogram(source: string): Record<string, number>;
  /** Count ^"frame" headers heuristically. */
  export function heuristicFrameCount(source: string): number;
  export function heuristicAnnotationHints(source: string): number;
  /**
   * Revision of the product's meaning. 2: a citation's node is the file alone
   * (`anchor` holds the fragment), relative targets try the citing file then the
   * consumer root, root refs resolve through declared roots or make no node.
   */
  export const CORPUS_PRODUCT_VERSION: "spw.corpus/2";
  export const CORPUS_PRODUCT_SCHEMA: "spw.corpus/1";
  export type PopulationRole = 'hub' | 'orphan' | 'leaf' | 'source' | 'node' | 'broken-target';
  /** One row of the population product (multi-file census IR). */
  export interface PopulationRow {
      file: string;
      lines: number;
      pathRefs: number;
      rootRefs: number;
      frames: number;
      annotations: number;
      sigilTop: string;
      role: PopulationRole;
      inDegree: number;
      outDegree: number;
  }
  export interface PopulationStats {
      files: number;
      lines: number;
      pathRefs: number;
      rootRefs: number;
      frames: number;
      byRole: Record<string, number>;
  }
  /**
   * Durable collate product: topography + population + link/signal evidence.
   * Sources (file text) stay outside — re-read or process-memo them separately.
   */
  export interface CorpusProduct {
      version: typeof CORPUS_PRODUCT_VERSION;
      schema: typeof CORPUS_PRODUCT_SCHEMA;
      /** Content-address of scan inputs (roots + options + file mtime/size digests). */
      fingerprint: string;
      roots: string[];
      hubTop: number;
      resolvePaths: boolean;
      indexDepth: string;
      scannedAt: string;
      links: CorpusLink[];
      signals: CorpusFileSignals[];
      topography: TopographyReport;
      population: PopulationRow[];
      stats: PopulationStats;
      /** Set when rehydrated from memo. */
      memoHit?: boolean;
      memoPlane?: 'memory' | 'disk' | 'fresh';
  }
  export function topSigils(sigils: Record<string, number>, n?: number): string;
  export function populationRoleOf(file: string, hubs: Set<string>, orphans: Set<string>, inDegree: number, outDegree: number): PopulationRole;
  /** Build population rows from signals + topography (pure). */
  export function buildPopulation(signals: CorpusFileSignals[], topo: TopographyReport): PopulationRow[];
  export function populationStats(rows: readonly PopulationRow[]): PopulationStats;
  export function sortPopulation(rows: PopulationRow[], key: 'file' | 'lines' | 'refs' | 'frames' | 'sigils' | 'degree'): PopulationRow[];
  export function filterPopulation(rows: PopulationRow[], role: PopulationRole | 'all' | undefined): PopulationRow[];
  /** Assemble corpus product from scan evidence (no sources). */
  export function buildCorpusProduct(input: {
      fingerprint: string;
      roots: string[];
      hubTop: number;
      resolvePaths: boolean;
      indexDepth: string;
      links: CorpusLink[];
      signals: CorpusFileSignals[];
      topography: TopographyReport;
      population?: PopulationRow[];
      scannedAt?: string;
      memoHit?: boolean;
      memoPlane?: CorpusProduct['memoPlane'];
  }): CorpusProduct;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/math/equation" {
  /**
   * Equation / residual probes — small closed systems for modeling tests.
   *
   * Spw mapping:
   *   %measure ≈ residual or normalized error
   *   Hold product ≈ multiplicative constraint satisfaction
   *   = bias ≈ assignment / configuration
   *
   * @see docs/theory/spw/math-modeling.spw
   * @see packages/spw-cli/src/emit/axes.ts (holdProduct)
   */
  /** Evaluate polynomial Σ c[i] x^i (low degree first). */
  export function evalPolynomial(coeffs: number[], x: number): number;
  /** Residual of f(x)=0. */
  export function residual(f: (x: number) => number, x: number): number;
  /**
   * Bisection root finder on [lo, hi] assuming sign change.
   */
  export function bisectionRoot(f: (x: number) => number, lo: number, hi: number, opts?: {
      tol?: number;
      maxIter?: number;
  }): {
      root: number;
      iterations: number;
      converged: boolean;
      fRoot: number;
  };
  /**
   * Solve A x = b for small dense systems (Gaussian elimination with partial pivot).
   * A is row-major n×n.
   */
  export function solveLinearSystem(A: number[][], b: number[]): number[];
  /** Multiplicative hold / constraint product (same spirit as emit F2). */
  export function productConstraint(factors: number[], exponents?: number[]): number;
  /** L2 residual ||Ax - b||. */
  export function linearResidual(A: number[][], x: number[], b: number[]): number;
  /**
   * Dot product / cosine similarity for small embedding comparisons (salience, valence).
   */
  export function cosineSimilarity(a: number[], b: number[]): number;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/math/field" {
  /**
   * Abstract field dynamics on discrete sites.
   *
   * Portable probes for coupling, decay, flux, cascades, capacity, and affinity.
   * Domain-agnostic by design — use for any multi-locus, multi-carrier model
   * (linguistic ensembles, production continuity, PE salience, …).
   *
   * @see docs/theory/spw/field-dynamics.spw
   * @see packages/spw-seed/src/math/graph.ts
   */
  import { type DirectedGraph } from "spw-release:2026.12.27/workbench/spw-seed/src/math/graph";
  /** Scalar amplitude per site id. */
  export type FieldState = Record<string, number>;
  /** Named carrier with free amplitude and optional site bias. */
  export interface Carrier {
      id: string;
      free: number;
      /** Preferential site weights (affinity); missing sites = 0 */
      affinity?: Record<string, number>;
  }
  /** Binding site with capacity and optional base affinity scale. */
  export interface BindingSite {
      id: string;
      capacity: number;
      /** Multiplier on carrier affinity (default 1) */
      receptivity?: number;
  }
  export function zeros(sites: string[]): FieldState;
  export function cloneField(state: FieldState): FieldState;
  export function fieldNorm(state: FieldState, p?: number): number;
  export function fieldSum(state: FieldState): number;
  /** Exponential decay: u ← u * exp(-λ Δt). λ from half-life via halfLifeToRate. */
  export function decayField(state: FieldState, rate: number, dt?: number): FieldState;
  /** Convert half-life T½ to decay rate λ (continuous). */
  export function halfLifeToRate(halfLife: number): number;
  /**
   * Graph diffusion step (explicit Euler).
   * Undirected (default): treat each edge once with conductance w; mass conserved.
   *   exchange = κ Δt w (u_j - u_i); u_i += exchange; u_j -= exchange
   * Directed: u_i ← u_i + κ Δt Σ_{i→j} w (u_j - u_i)  (may not conserve mass)
   */
  export function diffuseField(g: DirectedGraph, state: FieldState, kappa: number, dt?: number, opts?: {
      symmetric?: boolean;
  }): FieldState;
  /**
   * Conserved transfer along an edge: move `amount` (clamped) from → to.
   */
  export function transfer(state: FieldState, from: string, to: string, amount: number): FieldState;
  /**
   * Flux magnitude from permeability and gradient (downstream - upstream).
   * Positive means flow toward higher sink (or use signed as needed).
   */
  export function flux(permeability: number, upstream: number, downstream: number): number;
  /**
   * Cascade stages: each stage amplifies residual input then decays.
   * returns amplitude at each stage after `steps` micro-updates (default 1).
   */
  export function cascadeChain(input: number, stages: Array<{
      gain: number;
      decay?: number;
  }>, steps?: number): number[];
  /**
   * Capacity-limited step (logistic): x ← x + r x (1 - x/K) Δt
   */
  export function capacityStep(x: number, capacity: number, rate: number, dt?: number): number;
  /**
   * Competitive affinity binding: allocate each carrier's free mass to sites
   * proportional to affinity×receptivity, capped by remaining capacity.
   * Greedy by descending affinity product (stable, deterministic).
   */
  export function affinityAllocate(carriers: Carrier[], sites: BindingSite[]): {
      bound: Record<string, Record<string, number>>;
      occupancy: FieldState;
      free: Record<string, number>;
  };
  /**
   * Ensemble mix: weighted sum of field states (normalize weights if requested).
   */
  export function mixFields(parts: Array<{
      weight: number;
      state: FieldState;
  }>, opts?: {
      normalize?: boolean;
  }): FieldState;
  /**
   * One “show beat”: decay → optional diffuse → optional inject.
   * Useful as a discrete production / narrative clock without domain nouns.
   */
  export function fieldBeat(g: DirectedGraph | null, state: FieldState, opts?: {
      decayRate?: number;
      kappa?: number;
      dt?: number;
      inject?: FieldState;
  }): FieldState;
  /** Conserved mass check within tolerance (for transfer tests). */
  export function massConserved(a: FieldState, b: FieldState, tol?: number): boolean;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/math/formula-scan" {
  /**
   * Formula discovery — find named and surface-embedded math patterns in Spw text.
   *
   * Portable: no DOM/CLI deps. Used by `spw formula` and analysis inventories.
   *
   * Families align with docs/theory/spw/math-modeling.spw:
   *   hold | measure | field | graph | loop | literacy | axis | constraint
   */
  export type FormulaFamily = 'hold' | 'measure' | 'field' | 'graph' | 'loop' | 'literacy' | 'axis' | 'constraint';
  export interface FormulaHit {
      family: FormulaFamily;
      patternId: string;
      line: number;
      snippet: string;
      /** Heuristic confidence 0–1 */
      score: number;
  }
  export interface FormulaCatalogEntry {
      id: string;
      family: FormulaFamily;
      formula: string;
      meaning: string;
      machine: string;
  }
  /** Named formulas the machine already owns (emit axes + seed math). */
  export const FORMULA_CATALOG: FormulaCatalogEntry[];
  /**
   * Scan source text for formula-like patterns (line-oriented heuristics).
   * Dedupes (family, patternId, line). Caps hits for large files.
   */
  export function scanFormulas(source: string, opts?: {
      maxHits?: number;
  }): FormulaHit[];
  export function summarizeFormulaHits(hits: FormulaHit[]): Record<FormulaFamily, number>;
  /** Aggregate pattern frequency across many files. */
  export function aggregateFormulaPatterns(reports: Array<{
      file: string;
      hits: FormulaHit[];
  }>): Array<{
      patternId: string;
      family: FormulaFamily;
      count: number;
      files: number;
  }>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/math/graph" {
  /**
   * Directed graph probes — portable modeling substrate for Spw relations.
   *
   * Spw mapping (interpretive → testable):
   *   nodes ≈ frames / registers / path targets
   *   edges ≈ ~path, @root hops, & confluence, <> couple
   *   cycles ≈ forbidden selector graphs / bad promote loops
   *
   * @see docs/theory/spw/math-modeling.spw
   */
  export interface GraphEdge {
      from: string;
      to: string;
      /** Optional non-negative weight (default 1) */
      weight?: number;
      /** Optional label (e.g. operator sigil, relation name) */
      label?: string;
  }
  export interface DirectedGraph {
      nodes: string[];
      edges: GraphEdge[];
  }
  export function graphFromEdges(edges: GraphEdge[], extraNodes?: string[]): DirectedGraph;
  export function adjacencyList(g: DirectedGraph): Map<string, GraphEdge[]>;
  /** Adjacency matrix over sorted node order; missing edge = Infinity, self = 0. */
  export function adjacencyMatrix(g: DirectedGraph): {
      order: string[];
      matrix: number[][];
  };
  export interface CycleReport {
      cyclic: boolean;
      /** One witness cycle if found (node ids) */
      cycle?: string[];
  }
  /**
   * DFS cycle detection. Returns whether a directed cycle exists.
   */
  export function detectCycle(g: DirectedGraph): CycleReport;
  /**
   * Kahn topological sort. Throws if cyclic.
   */
  export function topologicalSort(g: DirectedGraph): string[];
  /**
   * Bounded BFS/DFS walk from start (BFS by default via queue).
   */
  export function walkGraph(g: DirectedGraph, start: string, opts?: {
      maxSteps?: number;
      mode?: 'bfs' | 'dfs';
  }): {
      path: string[];
      truncated: boolean;
  };
  /**
   * Dijkstra shortest path (non-negative weights).
   */
  export function shortestPath(g: DirectedGraph, source: string, target: string): {
      distance: number;
      path: string[];
  } | null;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/math/idioms" {
  /**
   * Spw algorithmic idioms — surfaces that map cleanly to seed math probes.
   *
   * Ethos: each idiom names a Spw form people already write and a machine
   * entrypoint (graph / loop / equation / field). Not automatic evaluation of
   * prose; a binding table for tools and agents.
   *
   * @see docs/theory/spw/math-modeling.spw
   */
  export type MathFamily = 'graph' | 'loop' | 'equation' | 'field' | 'hold';
  export interface SpwMathIdiom {
      id: string;
      family: MathFamily;
      /** Compact Spw surface example */
      surface: string;
      /** Seed / emit machine */
      machine: string;
      meaning: string;
      /** What would falsify a claim that uses this idiom */
      falsify: string;
  }
  export const SPW_MATH_IDIOMS: SpwMathIdiom[];
  export function idiomsForFamily(family: MathFamily): SpwMathIdiom[];
  export function formatMathIdioms(family?: MathFamily): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/math/index" {
  /**
   * Portable math probes for Spw modeling (graphs, loops, equations).
   * No runtime/DOM deps — safe in seed kernel tests and CLI tooling.
   */
  export { graphFromEdges, adjacencyList, adjacencyMatrix, detectCycle, topologicalSort, walkGraph, shortestPath, type DirectedGraph, type GraphEdge, type CycleReport, } from "spw-release:2026.12.27/workbench/spw-seed/src/math/graph";
  export { fixedPoint, boundedWhile, rangeFold, orbit, detectPeriod, logisticOrbit, type FixedPointResult, } from "spw-release:2026.12.27/workbench/spw-seed/src/math/loop";
  export { evalPolynomial, residual, bisectionRoot, solveLinearSystem, productConstraint, linearResidual, cosineSimilarity, } from "spw-release:2026.12.27/workbench/spw-seed/src/math/equation";
  export { zeros, cloneField, fieldNorm, fieldSum, decayField, halfLifeToRate, diffuseField, transfer, flux, cascadeChain, capacityStep, affinityAllocate, mixFields, fieldBeat, massConserved, type FieldState, type Carrier, type BindingSite, } from "spw-release:2026.12.27/workbench/spw-seed/src/math/field";
  export { graphFromLinks, degreeHubs, topoLayers, analyzeTopography, compareFamiliarity, basename, stem, heuristicSigilHistogram, heuristicFrameCount, heuristicAnnotationHints, CORPUS_PRODUCT_VERSION, CORPUS_PRODUCT_SCHEMA, rootShelfName, topSigils, populationRoleOf, buildPopulation, populationStats, sortPopulation, filterPopulation, buildCorpusProduct, type RelationKind, type CorpusLink, type CorpusFileSignals, type HubScore, type FamiliarityStrand, type TopographyReport, type FamiliarityCompare, type PopulationRole, type PopulationRow, type PopulationStats, type CorpusProduct, } from "spw-release:2026.12.27/workbench/spw-seed/src/math/corpus";
  export { FORMULA_CATALOG, scanFormulas, summarizeFormulaHits, aggregateFormulaPatterns, type FormulaFamily, type FormulaHit, type FormulaCatalogEntry, } from "spw-release:2026.12.27/workbench/spw-seed/src/math/formula-scan";
  export { SPW_MATH_IDIOMS, idiomsForFamily, formatMathIdioms, type MathFamily, type SpwMathIdiom, } from "spw-release:2026.12.27/workbench/spw-seed/src/math/idioms";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/math/loop" {
  /**
   * Loop / iteration probes — fixed points, bounded while, discrete dynamics.
   *
   * Spw mapping:
   *   saga observe→mutate→measure→decide ≈ fixed-point search under budget
   *   effect.l0–l2 ceilings ≈ maxIter / effect ceiling
   *   !bonk multi-axis ≈ escape hatch when one-coordinate loop fails
   *
   * @see docs/theory/spw/math-modeling.spw
   * @see prompts/sagas/schema.spw
   */
  export interface FixedPointResult<T> {
      value: T;
      iterations: number;
      converged: boolean;
      history: T[];
  }
  /**
   * Iterate x ← f(x) until |Δ| < eps (number) or equals (via eq) or maxIter.
   */
  export function fixedPoint<T>(f: (x: T) => T, x0: T, opts?: {
      maxIter?: number;
      eps?: number;
      eq?: (a: T, b: T) => boolean;
      /** Keep history of iterates (capped) */
      record?: boolean;
  }): FixedPointResult<T>;
  /**
   * Bounded while: run body while pred, maxSteps hard stop.
   */
  export function boundedWhile(pred: () => boolean, body: () => void, maxSteps?: number): {
      steps: number;
      exhausted: boolean;
  };
  /**
   * Discrete range fold: reduce over [start, end) with step.
   */
  export function rangeFold<T>(start: number, end: number, step: number, init: T, f: (acc: T, i: number) => T): T;
  /**
   * Map-scan dynamics: x_{t+1} = f(x_t, t), length n+1 including x0.
   */
  export function orbit<T>(f: (x: T, t: number) => T, x0: T, steps: number): T[];
  /**
   * Check whether a discrete orbit entered a cycle of period p within window.
   */
  export function detectPeriod(seq: number[], period: number, tol?: number): boolean;
  /**
   * Logistic map sample (chaos / discrete dynamics exhibit).
   * x ← r x (1-x)
   */
  export function logisticOrbit(r: number, x0: number, steps: number): number[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/normalize-construction" {
  import type { ASTNode, ExpressionNode, OperationNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  import type { ONFNode, PostfixAttachmentKind } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/onf";
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/position";
  /** args[0] is the head; subsequent args follow the authored attachment order. */
  export function preserveExpressionConstruction(expression: ExpressionNode, head: ONFNode, normalize: (node: ASTNode) => ONFNode): ONFNode;
  /** The label names the act. The observer and body keep their roles in every slot order. */
  export function normalizePerspective(op: OperationNode, lower: (node: ASTNode) => ONFNode): ONFNode;
  export interface ONFValueOmission {
      /** Argument path to the construction in the unprojected ONF. */
      path: number[];
      source: Span;
      /** Each omitted attachment includes its entire subtree. */
      attachments: Array<{
          kind: PostfixAttachmentKind;
          source: Span;
      }>;
      reason: 'postfix-attachments-not-evaluated' | 'perspective-context-not-evaluated';
  }
  export interface ONFValueProjectionReceipt {
      profile: 'spw.onf.value/1';
      omissions: ONFValueOmission[];
  }
  export function isFormQuoteONF(node: ONFNode): boolean;
  /**
   * A construction contributes its head. A perspective observes its body while
   * retaining its act label, coupling mode, and valence. A `$[form]{…}` quotation
   * preserves its enclosed ONF unprojected so form reflection sees every written slot.
   */
  export function projectONFForValue(node: ONFNode): {
      node: ONFNode;
      receipt: ONFValueProjectionReceipt;
  };
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/normalize" {
  import { type ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/parser";
  import type { SeedNode, Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { ONFNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/onf";
  export interface DesugarResult {
      source: string;
      ast: ParseOutput<SeedNode>;
  }
  export type DesugarRule = 'guillemet' | 'label-sugar' | 'intrinsic-sugar';
  /** One disjoint rewrite interval mapping original authored UTF-16 offsets to prepared offsets. */
  export interface DesugarRewriteSpan {
      rule: DesugarRule;
      authoredStart: number;
      authoredEnd: number;
      preparedStart: number;
      preparedEnd: number;
  }
  export interface DesugarMapResult {
      source: string;
      changed: boolean;
      rewrites: DesugarRewriteSpan[];
  }
  export type PreparedSpanMapping = {
      status: 'authored';
      authored: Span;
  } | {
      status: 'rewritten';
      authored: Span;
      prepared: Span;
      rewriteRule?: DesugarRule;
  } | {
      status: 'generated';
      enclosingAuthored: Span;
      prepared: Span;
      rewriteRule: DesugarRule;
  };
  export type AuthoredOffsetMapping = {
      status: 'authored';
      preparedOffset: number;
  } | {
      status: 'rewritten';
      edit: DesugarRewriteSpan;
  };
  interface LineTable {
      starts: number[];
  }
  export function spanFromOffsets(text: string, start: number, end: number, table?: LineTable): Span;
  /**
   * Apply sugar/alias rewrites to Spw source while tracking exact authored ↔ prepared
   * UTF-16 rewrite intervals.
   * - «phrase» -> `phrase`
   * - A{} -> {_A }_A
   * - ?_op -> ?(op)
   */
  export function desugarWithMap(source: string): DesugarMapResult;
  /**
   * Map a half-open UTF-16 span in desugared (prepared) text back to original authored coordinates.
   * Never returns prepared offsets as authored spans: any span whose endpoint falls strictly inside
   * a generated replacement is explicitly marked `generated` with its enclosing authored rewrite span.
   */
  export function mapPreparedSpanToAuthored(preparedSpan: Span, rewrites: readonly DesugarRewriteSpan[], authoredText: string, authoredTable?: LineTable): PreparedSpanMapping;
  /** Map an original authored UTF-16 offset to its prepared offset or covering desugar rewrite. */
  export function mapAuthoredOffsetToPrepared(authoredOffset: number, rewrites: readonly DesugarRewriteSpan[]): AuthoredOffsetMapping;
  /**
   * Apply sugar/alias rewrites to Spw source before parsing.
   * - A{} -> {_A }_A
   * - ?_op -> ?(op)
   */
  export function desugar(source: string): string;
  /**
   * Parse with desugaring step.
   */
  export function parseDesugared(input: string): DesugarResult;
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  /**
   * Normalize an AST to Operator Normal Form.
   * Converts structural nodes (Operation, Capsule, Expression) into uniform σ(args)[frames].
   *
   * @see docs/theory/spw/onf.spw (tiered normalization)
   */
  export function normalizeToONF(node: ASTNode): ONFNode;
  /** Observe each AST-to-ONF lowering without adding metadata to the normalized form. */
  export function observeNormalization(node: ASTNode, observe: (input: ASTNode, output: ONFNode) => void): ONFNode;
  export type { ONFNode, FrameMap } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/onf";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser" {
  /**
   * Spw Parser
   *
   * Re-exports from modularized parser/ directory.
   * This file is kept for backward compatibility.
   */
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/parser/index";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/formatters" {
  /**
   * Event Log Formatters
   *
   * Different formatting strategies for parse events.
   */
  import type { ParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Interface for event formatters
   */
  export interface LogFormatter {
      format(event: ParseEvent): string;
  }
  /**
   * Simple text formatter for console logging
   */
  export const textFormatter: LogFormatter;
  /**
   * JSON formatter for structured logging
   */
  export const jsonFormatter: LogFormatter;
  /**
   * Compact formatter showing only key events
   */
  export const compactFormatter: LogFormatter;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/index" {
  /**
   * Spw Parser
   *
   * Main parser entry point. Combines lexer and grammar to produce AST.
   * Provides utilities for logging, debugging, and error collection.
   */
  import type { LogFormatter } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/formatters";
  export type { ParseOutput, ParseCompletenessReceipt, ParseExpectedRootKind, } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/output";
  export type { OpenHole, ParseStop } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  export type { KeyHole } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/key-holes";
  export type { SourceProductDepth, SourceProductIdentity, SourceProductProfile, SourceProductDiagnostics, SourceProductEvents, SourceTokensData, SourceStructureData, SourceStructureCompleteness, SourceTraceData, SourceTokensProduct, SourceStructureProduct, SourceTraceProduct, SourceProduct, SourceProductObserver, SourceProductOptions, SourceProductResult, } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/products";
  export { SOURCE_PRODUCT_DEPTHS, SOURCE_PRODUCT_IDS, produceSourceProducts } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/products";
  export type { LogFormatter } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/formatters";
  export { textFormatter, jsonFormatter, compactFormatter } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/formatters";
  export type { TraceNode } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/trace";
  export { filterEvents, extractTokens, extractErrors, buildTrace, printAST, } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/trace";
  export { parse } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/parse";
  export { parseExpression } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/parse-expression";
  export { parseStream } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/parse-stream";
  export function parseWithLog(input: string, formatter?: LogFormatter): import("spw-release:2026.12.27/workbench/spw-seed/src/parser/output").ParseOutput<import("spw-release:2026.12.27/workbench/spw-seed/src/index").SeedNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/key-holes" {
  /**
   * Key Holes
   *
   * A key written with its colon and no value (`role:` before `]`, `,`, `;`,
   * `>` or the end) reads as a binding owed its value, the way an open `[`
   * reads as owed its `]`. The grammar marks such a binding or parameter with
   * `hole: true` and an empty value placed where the value goes; this pass
   * gathers them for the parse receipt, so a host can offer the open key
   * (`spwashi[29, role:` waiting on a value for `role`) instead of guessing it
   * from text.
   */
  import type { ASTNode, Position } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /** A key whose value is owed. */
  export interface KeyHole {
      /** The key as written (`role`, `"a b"`). */
      key: string;
      /** A frame parameter (`spwashi[role:]`) or a binding (`role:`, `<role:>`). */
      kind: 'parameter' | 'binding';
      /** Where the key starts. */
      position: Position;
      /** Where the value goes: just after the colon. */
      at: Position;
      /** How many containers stand around the key: 0 at the top of the surface. */
      depth: number;
  }
  /** Every owed key under `root`, in source order. */
  export function gatherKeyHoles(root: ASTNode | undefined, source: string): KeyHole[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/output" {
  /**
   * Parser Output Types
   *
   * Result types for parser operations.
   */
  import type { Token, TokenGap, ParseEvent, ParseEventCounts, ParseEventPolicy, SeedNode, ASTNodeType, Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { OpenHole, ParseStop } from "spw-release:2026.12.27/workbench/spw-seed/src/combinators/index";
  import type { KeyHole } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/key-holes";
  export type ParseExpectedRootKind = 'Seed' | 'Expression';
  /** Coverage in lexer input coordinates, after dialect preparation, and root validity. */
  export interface ParseCompletenessReceipt {
      complete: boolean;
      consumed: Span;
      remaining: {
          span: Span;
          text: string;
      };
      expectedRootKind: ParseExpectedRootKind;
      actualRootKind?: ASTNodeType;
      proseFallback: boolean;
      /** Present on a prose fallback or an open hole: where the structured read stopped, and why it could not go on. */
      stop?: ParseStop;
      /**
       * Present when brackets had no close of their own and the surface was read
       * as structure with the owed closes supplied: one hole per bracket, in the
       * order they open. Each says where its close is owed: at the end, or before
       * the outer close it ran into (`met`). `complete` is false while any hole
       * stands.
       */
      holes?: OpenHole[];
      /**
       * Present when a key stands with its colon and no value (`role:` before
       * `]`, `,` or the end): one hole per owed value, in source order. The tree
       * holds the binding or parameter with `hole: true` and an empty value.
       * `complete` is false while any key hole stands.
       */
      keyHoles?: KeyHole[];
  }
  /**
   * Result of a parse operation
   */
  export interface ParseOutput<T = SeedNode> {
      success: boolean;
      completeness: ParseCompletenessReceipt;
      ast?: T;
      tokens: Token[];
      gaps: TokenGap[];
      events: ParseEvent[];
      eventPolicy: ParseEventPolicy;
      eventCounts: ParseEventCounts;
      errors: ParseEvent[];
      warnings: ParseEvent[];
      error?: {
          message: string;
          expected?: string[];
          found?: string;
      };
      duration: number;
      lexProfile?: string;
      /** Resolved dialect after detection (Spw.b, Spw.l, …). */
      dialect?: string;
      /** How dialect was chosen: header | pragma | path | option | default */
      dialectSource?: string;
      /** True when newline-as-space (or other) preprocess rewrote the input. */
      dialectPreprocessed?: boolean;
      /** Experimental / plan syntax ids cited via =exp[ id: … ] (and known catalog hits). */
      experimentalRefs?: string[];
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/parse-expression" {
  import type { ParserOptions, SeedExpressionNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/output";
  /**
   * Parse only an expression (not full seed)
   */
  export function parseExpression(input: string, options?: Partial<ParserOptions>): ParseOutput<SeedExpressionNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/parse-stream" {
  import type { ParseEvent, SeedNode, ParserOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/output";
  /**
   * Streaming parser - yields events as they occur
   */
  export function parseStream(input: string, options?: Partial<ParserOptions>): Generator<ParseEvent, ParseOutput<SeedNode>, void>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/parse" {
  import type { ParserOptions, SeedNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/output";
  /**
   * Parse Spw source code into AST.
   *
   * The implementation shares one source pipeline with progressive products so
   * lexical inspection and structural parsing cannot drift into separate kernels.
   *
   * @spw:portable:seed[layer=parser,system=seed-parser,extract=candidate,basis=no-dom|core-invariants]
   * @spw:seed:kernel[system=seed-parser,extract=candidate,density=kernel,basis=core-invariants]
   * @spw:lens:syntactic
   */
  export function parse(input: string, options?: Partial<ParserOptions>): ParseOutput<SeedNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/products" {
  import type { ParseEvent, ParseEventCounts, ParseEventPolicy, ParserOptions, SeedNode, Token, TokenGap } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import { type ProgressiveProductCompleteness, type ProgressiveProductRecord } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/progressive";
  import type { ParseCompletenessReceipt, ParseOutput } from "spw-release:2026.12.27/workbench/spw-seed/src/parser/output";
  export const SOURCE_PRODUCT_DEPTHS: readonly [
      "tokens",
      "structure",
      "trace"
  ];
  export type SourceProductDepth = (typeof SOURCE_PRODUCT_DEPTHS)[number];
  export const SOURCE_PRODUCT_IDS: {
      readonly tokens: "source.tokens/1";
      readonly structure: "source.structure/1";
      readonly trace: "source.trace/1";
  };
  export interface SourceProductIdentity {
      uri: string;
      sourceLength: number;
  }
  export interface SourceProductProfile {
      dialect?: string;
      dialectSource?: string;
      lexProfile: string;
      dialectPreprocessed: boolean;
  }
  export interface SourceProductDiagnostics {
      errors: ParseEvent[];
      warnings: ParseEvent[];
  }
  export interface SourceProductEvents {
      policy: ParseEventPolicy;
      generated: number;
      retained: number;
  }
  export interface SourceTokensData {
      source: SourceProductIdentity;
      profile: SourceProductProfile;
      tokens: Token[];
      gaps: TokenGap[];
      diagnostics: SourceProductDiagnostics;
      events: SourceProductEvents;
  }
  export interface SourceStructureData {
      source: SourceProductIdentity;
      profile: SourceProductProfile;
      success: boolean;
      ast?: SeedNode;
      error?: ParseOutput['error'];
      diagnostics: SourceProductDiagnostics;
      events: SourceProductEvents;
      experimentalRefs?: string[];
  }
  /** Requested-field disclosure plus source-consumption truth for structure products. */
  export interface SourceStructureCompleteness extends ProgressiveProductCompleteness, ParseCompletenessReceipt {
  }
  export interface SourceTraceData {
      source: SourceProductIdentity;
      profile: SourceProductProfile;
      events: ParseEvent[];
      counts: ParseEventCounts;
  }
  export type SourceTokensProduct = ProgressiveProductRecord<typeof SOURCE_PRODUCT_IDS.tokens, 'lex', SourceTokensData>;
  export type SourceStructureProduct = ProgressiveProductRecord<typeof SOURCE_PRODUCT_IDS.structure, 'parse', SourceStructureData, SourceStructureCompleteness>;
  export type SourceTraceProduct = ProgressiveProductRecord<typeof SOURCE_PRODUCT_IDS.trace, 'trace', SourceTraceData>;
  export type SourceProduct = SourceTokensProduct | SourceStructureProduct | SourceTraceProduct;
  export type SourceProductObserver = (product: SourceProduct) => void;
  export interface SourceProductOptions extends Partial<ParserOptions> {
      through?: SourceProductDepth;
      /** @deprecated Use through. */
      product?: SourceProductDepth;
      uri?: string;
  }
  export interface SourceProductResult {
      through: SourceProductDepth;
      /** @deprecated Use through. */
      request: SourceProductDepth;
      products: SourceProduct[];
      /** Input to the lexer after the surface profile's layout preprocessing. */
      preparedSource: string;
      output?: ParseOutput<SeedNode>;
  }
  export function produceSourceProducts(input: string, options?: SourceProductOptions, observe?: SourceProductObserver): SourceProductResult;
  /** Parser-compatible path that avoids allocating progressive records. */
  export function parseSourceStructure(input: string, options?: Partial<ParserOptions>): ParseOutput<SeedNode>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/parser/trace" {
  /**
   * Trace and Debug Utilities
   *
   * Tools for analyzing parse events and AST.
   */
  import type { Token, ParseEvent, ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /**
   * Filter events by type
   */
  export function filterEvents(events: ParseEvent[], types: ParseEvent['type'][]): ParseEvent[];
  /**
   * Get all tokens from events
   */
  export function extractTokens(events: ParseEvent[]): Token[];
  /**
   * Get all errors from events
   */
  export function extractErrors(events: ParseEvent[]): ParseEvent[];
  /**
   * Trace node for building hierarchical trace tree
   */
  export interface TraceNode {
      rule: string;
      success?: boolean;
      consumed?: number;
      children: TraceNode[];
      events: ParseEvent[];
  }
  /**
   * Build a trace tree from events
   */
  export function buildTrace(events: ParseEvent[]): TraceNode;
  /**
   * Pretty print AST
   */
  export function printAST(node: ASTNode, indent?: number): string;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/query/index" {
  /**
   * Spw Query — barrel export
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  export type { SpwPattern, SpwSelector, SpwAnd, SpwOr, SpwNot, SpwDescend, SpwSequence, SpwAny, SpwCapture, SpwMatch, SpwMatchParticipant, SpwMatchEvidence, SpwMatchSpan, SpwTermSlotCoordinate, SpwSequenceSeparator, SigilSelector, BraceSelector, BoundarySelector, AttachedBoundarySelector, } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  export { and, or, not, descend, seq, anyNode, capture, isAnd, isAny, isCapture, isOr, isNot, isDescend, isSequence, isPattern, } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  export { assertSpwSelector, isSpwSelector } from "spw-release:2026.12.27/workbench/spw-seed/src/query/validate";
  export { matchAll, matchAt } from "spw-release:2026.12.27/workbench/spw-seed/src/query/match";
  export { spwq } from "spw-release:2026.12.27/workbench/spw-seed/src/query/spwq";
  export { PATH_REFS, REFERENCES, NAVIGABLE, DOMAIN_ROOTS, DOMAIN_ROOTS_FULL, HYDRATE_OPS, DEFER_OPS, QUERY_OPS, CONFIG_OPS, BIAS, PARTICLES, ANCHORS, ANNOTATION_OPS, OPS_WITH_FRAMES, OPS_WITH_BODIES, SCOPES, BOON_OPS, BONE_OPS, ANY, } from "spw-release:2026.12.27/workbench/spw-seed/src/query/presets";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/query/match" {
  /**
   * Structural Spw query matcher.
   *
   * Atomic selectors match AST nodes. Programmatic `seq(a, b)` matches adjacent
   * parser-owned term slots within one Sequence (or one otherwise-unowned
   * Expression). It never crosses into another nested sequence or source AST.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import { type ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { SpwMatch, SpwSelector } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  /** Find all node or ordered-group matches, sorted by source position. */
  export function matchAll(root: ASTNode, selector: SpwSelector): SpwMatch[];
  /** Find the smallest evidence envelope containing a source position. */
  export function matchAt(root: ASTNode, line: number, character: number, selector: SpwSelector): SpwMatch | null;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/query/presets" {
  /**
   * Spw Query Presets
   *
   * Common selector patterns built from Spw's structural vocabulary.
   * Each preset is a plain object — serializable for lore-remote dispatch.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { SpwAny, SpwSelector, SpwPattern } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  /** All PathRefs; textual `$~"_"` additionally records `_` provenance. */
  export const PATH_REFS: SpwPattern;
  /** All References; textual `$@_` additionally records `_` provenance. */
  export const REFERENCES: SpwPattern;
  /** All navigable references (PathRefs or References), without text provenance. */
  export const NAVIGABLE: SpwSelector;
  /** Domain roots carrying Frames; textual `$^[_]` also records `_` provenance. */
  export const DOMAIN_ROOTS: SpwPattern;
  /** Domain roots carrying both Frame and Body, without text provenance. */
  export const DOMAIN_ROOTS_FULL: SpwPattern;
  /** All hydrate Operations, without text provenance. */
  export const HYDRATE_OPS: SpwPattern;
  /** All defer/tilde Operations, without text provenance. */
  export const DEFER_OPS: SpwPattern;
  /** All query/stream Operations, without text provenance. */
  export const QUERY_OPS: SpwPattern;
  /** All config/binding Operations, without text provenance. */
  export const CONFIG_OPS: SpwPattern;
  /** Bias edges: every `=` carrying a body (the verb-neutral resolution edge). */
  export const BIAS: SpwPattern;
  /** Every particle mark: #>deixis, #:case, #!mood. */
  export const PARTICLES: SpwPattern;
  /** Deixis particles — the anchors fragments resolve to. */
  export const ANCHORS: SpwPattern;
  /** All annotation/set Operations, without text provenance. */
  export const ANNOTATION_OPS: SpwPattern;
  /** Operations carrying Frames, without text provenance. */
  export const OPS_WITH_FRAMES: SpwPattern;
  /** Operations carrying Bodies, without text provenance. */
  export const OPS_WITH_BODIES: SpwPattern;
  /** Scope boundary nodes, without text provenance. */
  export const SCOPES: SpwPattern;
  /** Boon-labelled hydrate Operations. */
  export const BOON_OPS: SpwPattern;
  /** Bone-labelled hydrate Operations. */
  export const BONE_OPS: SpwPattern;
  /** Programmatic wildcard; textual `$_` additionally records `_` provenance. */
  export const ANY: SpwAny;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/query/selector-expr" {
  /**
   * Closed text parser for the experimental Spw.q selector surface.
   *
   * Candidate contract: `docs/design/spw-q-candidate-spec.md`.
   * Status remains experimental; promotion requires semantic fingerprints,
   * migration fixtures, and compatibility gates in addition to syntax goldens.
   *
   * `$` opens the query envelope and `_` is its anonymous placeholder:
   *
   *   $@_       references
   *   $![_]     hydrate operations carrying a Frame
   *   $<_>      Capsule boundaries
   *   $_        any node
   *
   * Bare sigil atoms (`@`, `![]`) retain their legacy projections. Standalone
   * boundary atoms select the boundary node itself.
   *
   * Candidate gaps still open in this experimental surface (fail closed when added):
   *   - `?name:$atom` captures (programmatic `capture()` exists)
   *   - comma-driven `(A, B)` sequences (programmatic `seq()` + match slots exist)
   *   - composite marks `$~#name`, `$#>name`, `$#:name`, `$#!name`
   *   - valence-only modifiers (bone|boon|bane|bonk|honk); non-valence → label
   *   - child combinator `A > B` (descendant `/` already works)
   *   - caret diagnostics (line/column), not offset-only errors
   *
   * Reserved: `..` range/slice, `>>` stream. Spaced `&` is conjunction; bare `&` is integrate.
   *
   * @spw:surface:query[system=selector-expr,semantic=prolog|sql|css,status=experimental] - Selector expressions are a user-facing query surface
   * @spw:portable:seed[layer=query,system=selector-engine,extract=candidate,basis=no-dom|pure-data] - No DOM or app-specific imports allowed
   * @spw:seed:starter[system=selector-engine,extract=candidate,next=match,density=sparse] - Strong sparse starting point for later query extraction
   */
  import type { SpwSelector } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  export class SelectorParseError extends Error {
      readonly position: number;
      constructor(message: string, position: number);
  }
  /** Parse a selector only when every character belongs to the closed grammar. */
  export function parseSelector(input: string): SpwSelector;
  export function tryParseSelector(input: string): SpwSelector | null;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/query/spwq" {
  /**
   * spwq — Spw Query Entry Points
   *
   * The main API for querying Spw ASTs with pattern-based selectors.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  import type { SpwSelector, SpwMatch } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  /**
   * Query an AST for all nodes matching a selector.
   *
   * @example
   * // All ! operations with frames
   * spwq(ast, { sigil: '!', brace: '[]' })
   *
   * // All path references
   * spwq(ast, { sigil: '~' })
   *
   * // All @ references OR ~"..." paths
   * spwq(ast, or({ sigil: '@' }, { sigil: '~' }))
   */
  export function spwq(ast: ASTNode, selector: SpwSelector): SpwMatch[];
  export namespace spwq {
      var at: (ast: ASTNode, position: {
          line: number;
          character: number;
      }, selector: SpwSelector) => SpwMatch | null;
      var fromSource: (source: string, selector: SpwSelector) => SpwMatch[];
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/query/types" {
  /**
   * Spw Query Types
   *
   * Pattern-based selectors using Spw's own structural vocabulary:
   * sigils, braces, modifiers, and wildcards.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   */
  import type { ASTNode, ASTNodeType, OperatorKind, ModifierKind, PairedBoundaryKind, CouplingDescriptor } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  /** Operator sigils that identify node semantic role. `*` remains collapse. */
  export type SigilSelector = OperatorKind;
  /** Legacy three-shape projection for nodes carrying Frame/Body or representing Scope. */
  export type BraceSelector = '[]' | '{}' | '()';
  /** Canonical six-way paired-boundary identity, including angle and compound forms. */
  export type BoundarySelector = PairedBoundaryKind;
  /** Boundaries the current Operation/Capsule AST can carry directly. */
  export type AttachedBoundarySelector = Extract<BoundarySelector, 'frame' | 'body'>;
  /**
   * A SpwPattern matches AST nodes by structural shape.
   *
   * Patterns mirror Spw's own syntax:
   * Programmatic patterns omit textual placeholder provenance unless
   * `placeholder: true` is supplied explicitly.
   *
   * - `{ sigil: '!' }` matches any ! node
   * - `{ sigil: '!', brace: '[]' }` matches a ! node carrying a Frame
   * - `{ sigil: '^', brace: '[]', brace2: '{}' }` matches a ^ node carrying both
   * - `{ sigil: '~', value: './path' }` matches ~"./path"
   * - `{ modifier: 'boon' }` matches boon-modified nodes
   */
  export interface SpwPattern {
      /** Match by operator sigil (!, ~, @, ^, #, ., ?, =, &, *, $, %, <>) */
      sigil?: SigilSelector;
      /** Match by concrete AST node type (PathRef, Reference, Operation, Scope, ...) */
      nodeType?: ASTNodeType;
      /** Match by the legacy primary container projection. */
      brace?: BraceSelector;
      /** Match by secondary container (e.g. ^[_]{_} has brace=[] brace2={}) */
      brace2?: BraceSelector;
      /** Match a boundary constructor itself. */
      boundary?: BoundarySelector;
      /** Require boundary products directly carried by an operation or capsule. */
      withBoundaries?: readonly AttachedBoundarySelector[];
      /**
       * Anonymous `_` occurred in this atomic query surface. This is query
       * provenance, not a claim that the matched AST node itself is unoccupied.
       */
      placeholder?: true;
      /** Match by modifier valence */
      modifier?: ModifierKind | string;
      /**
       * Match the named Act·Bound product a node normalizes to (e.g. 'bias', 'facet',
       * 'select'). Derived from the AST to mirror normalize.ts without normalizing.
       */
      product?: string;
      /** Match a particle's aim: `>` deixis, `:` case, `!` mood. */
      aim?: '>' | ':' | '!';
      /**
       * Match an exact scalar: path/reference/literal/identifier value, Operation
       * label, Capsule tag, or the first descendant scalar of a boundary node.
       */
      value?: string;
      /** Match by tree depth (0 = root) */
      depth?: number;
      /** Match by depth range [min, max] inclusive */
      depthRange?: [
          number,
          number
      ];
  }
  /**
   * Selector is the union of all matchable forms.
   *
   * Atomic: SpwPattern
   * Composite: and, or, not, descend, sequence
   */
  export type SpwSelector = SpwPattern | SpwAny | SpwCapture | SpwAnd | SpwOr | SpwNot | SpwDescend | SpwSequence;
  /** Explicit wildcard. This is distinct from the `*` collapse operator. */
  export interface SpwAny {
      any: true;
      /** Present only when the wildcard came from an explicit anonymous `_`. */
      placeholder?: true;
  }
  /** Named participant evidence; `_` remains an anonymous query placeholder. */
  export interface SpwCapture {
      capture: {
          name: string;
          selector: SpwSelector;
      };
  }
  export interface SpwAnd {
      and: [
          SpwSelector,
          SpwSelector
      ];
  }
  export interface SpwOr {
      or: [
          SpwSelector,
          SpwSelector
      ];
  }
  export interface SpwNot {
      not: SpwSelector;
  }
  /** Descendant path: parent / child */
  export interface SpwDescend {
      descend: [
          SpwSelector,
          SpwSelector
      ];
  }
  /**
   * Adjacent term slots under one Sequence, or an otherwise-unowned Expression;
   * text spelling is unassigned.
   */
  export interface SpwSequence {
      seq: [
          SpwSelector,
          SpwSelector,
          ...SpwSelector[]
      ];
  }
  /** One concrete AST participant in a match group. */
  export interface SpwMatchParticipant {
      /** The matched AST node */
      node: ASTNode;
      /** Span in source text */
      span: SpwMatchSpan;
      /** Ancestors from the root through this node's parent. */
      path: ASTNode[];
      /** Tree depth (0 = root) */
      depth: number;
      /**
       * True when the selecting atomic query surface contained anonymous `_`.
       * This does not localize that hole to an AST boundary port.
       */
      placeholder: boolean;
      /** Every programmatic capture name assigned to this participant. */
      captureNames: readonly string[];
      /** Ordered-term coordinates for sequence evidence. */
      slot?: SpwTermSlotCoordinate;
      /** Structural coupling identity; dynamics remain profile-owned. */
      coupling?: CouplingDescriptor;
  }
  export type SpwSequenceSeparator = {
      kind: 'expression';
  } | {
      kind: 'connector';
      value: string;
  };
  export interface SpwTermSlotCoordinate {
      ownerKind: 'sequence' | 'expression';
      ownerSpan: SpwMatchSpan;
      expressionIndex: number;
      termIndex: number;
      separatorBefore: SpwSequenceSeparator | null;
  }
  export interface SpwMatchEvidence {
      /**
       * Local AST evidence. Transport consumers must project a compact DTO rather
       * than serialize participant nodes and ancestor paths wholesale.
       */
      relation: 'node' | 'adjacent-term-slots';
      envelope: SpwMatchSpan;
      participants: [
          SpwMatchParticipant,
          ...SpwMatchParticipant[]
      ];
      /** Capture name to participant index. */
      captures: Record<string, number>;
  }
  /** Compatibility aliases point to the first participant in the evidence. */
  export interface SpwMatch extends SpwMatchParticipant {
      evidence: SpwMatchEvidence;
  }
  export interface SpwMatchSpan {
      startOffset: number;
      endOffset: number;
      startLine: number;
      startCharacter: number;
      endLine: number;
      endCharacter: number;
  }
  export function isAnd(s: SpwSelector): s is SpwAnd;
  export function isAny(s: SpwSelector): s is SpwAny;
  export function isCapture(s: SpwSelector): s is SpwCapture;
  export function isOr(s: SpwSelector): s is SpwOr;
  export function isNot(s: SpwSelector): s is SpwNot;
  export function isDescend(s: SpwSelector): s is SpwDescend;
  export function isSequence(s: SpwSelector): s is SpwSequence;
  export function isPattern(s: SpwSelector): s is SpwPattern;
  export function and(a: SpwSelector, b: SpwSelector): SpwAnd;
  export function or(a: SpwSelector, b: SpwSelector): SpwOr;
  export function not(s: SpwSelector): SpwNot;
  export function descend(parent: SpwSelector, child: SpwSelector): SpwDescend;
  export function seq(first: SpwSelector, second: SpwSelector, ...rest: SpwSelector[]): SpwSequence;
  export function anyNode(): SpwAny;
  export function capture(name: string, selector: SpwSelector): SpwCapture;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/query/validate" {
  import type { SpwSelector } from "spw-release:2026.12.27/workbench/spw-seed/src/query/types";
  /** Validate programmatic selectors before matcher dispatch. */
  export function assertSpwSelector(value: unknown): asserts value is SpwSelector;
  export function isSpwSelector(value: unknown): value is SpwSelector;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/source-normalization" {
  import { type ProgressiveProductRecord } from "spw-release:2026.12.27/workbench/spw-seed/src/ir/progressive";
  import { type DesugarRewriteSpan, type DesugarRule, type ONFNode } from "spw-release:2026.12.27/workbench/spw-seed/src/normalize";
  import { type SourceProduct, type SourceProductOptions } from "spw-release:2026.12.27/workbench/spw-seed/src/parser";
  import type { ASTNode, Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/index";
  export const SOURCE_NORMALIZE_PRODUCT: "source.normalize/1";
  type CoordinateSpace = 'authored' | 'prepared';
  type SourceSelection = {
      node: ASTNode['type'];
      span: Span;
  };
  export type ONFSpanStatus = 'authored' | 'rewritten' | 'generated' | 'unmapped';
  /**
   * Original UTF-16 span entry for one ONF node path.
   * `authored` is present ONLY when the mapping to original authored text is known
   * (`status: 'authored' | 'rewritten'`); generated and dialect-unmapped nodes never
   * silently emit prepared offsets as authored spans.
   */
  export interface ONFSpanEntry {
      path: number[];
      sigil: ONFNode['sigil'];
      status: ONFSpanStatus;
      authored?: Span;
      enclosingAuthored?: Span;
      prepared?: Span;
      rewriteRule?: DesugarRule;
  }
  export type NormalizationFocus = {
      offset: number;
      status: 'mapped';
      origin?: 'authored' | 'rewritten';
      source: SourceSelection;
      preparedSpan?: Span;
      rewriteRule?: DesugarRule;
      onf: Array<{
          path: number[];
          sigil: ONFNode['sigil'];
      }>;
  } | {
      offset: number;
      status: 'unmapped';
      reason: 'incomplete-structure' | 'preparation-changed-text' | 'outside-source' | 'no-source-node' | 'no-onf-argument';
      source?: SourceSelection;
      rewrite?: {
          rule: DesugarRule;
          authored: Span;
          prepared: Span;
      };
  };
  export type SourceOccurrence = SourceSelection & {
      /** Whether the authored range passed through unchanged or came from a known desugar rewrite. */
      origin?: 'authored' | 'rewritten';
      /** Prepared-source span when `origin === 'rewritten'`. */
      preparedSpan?: Span;
      /** Empty for written nodes omitted from the normalized argument tree. */
      onf: Array<{
          path: number[];
          sigil: ONFNode['sigil'];
      }>;
  };
  export interface SourceNormalizationData {
      /** Only present when requested and authored spans are recoverable (`identity` or `mapped`). */
      occurrences?: SourceOccurrence[];
      /** Per-ONF-node span provenance (`authored`, `rewritten`, `generated`, or `unmapped`). */
      onfSpans?: ONFSpanEntry[];
      original: {
          uri: string;
          length: number;
          sha256: string;
      };
      prepared: {
          length: number;
          sha256: string;
          text?: string;
      };
      offsetUnit: 'utf16';
      spanMapping: 'identity' | 'mapped' | 'unmapped';
      rewrites: {
          desugar: boolean;
          dialect: boolean;
          spans?: DesugarRewriteSpan[];
      };
      onf?: ONFNode;
      reason?: 'incomplete-structure';
      focus?: NormalizationFocus;
  }
  export type SourceNormalizeProduct = ProgressiveProductRecord<typeof SOURCE_NORMALIZE_PRODUCT, 'normalize', SourceNormalizationData> & {
      coordinateSpace: CoordinateSpace;
  };
  export type NormalizingSourceProduct = (SourceProduct & {
      coordinateSpace?: CoordinateSpace;
  }) | SourceNormalizeProduct;
  export interface NormalizeSourceOptions extends Pick<SourceProductOptions, 'uri' | 'path' | 'dialect' | 'eventPolicy'> {
      /** Zero-based UTF-16 offset in the original source. */
      at?: number;
      /** Collect authored occurrences in source order, including repeated references. */
      occurrences?: boolean;
  }
  /**
   * Inspect the runtime's default preparation and normalization without creating a
   * register bank or interpreting the result. Keep this deeper entry out of the
   * parser's normal lexical and structural path.
   */
  export function produceNormalizedSourceProducts(source: string, options?: NormalizeSourceOptions, observe?: (product: NormalizingSourceProduct) => void): NormalizingSourceProduct[];
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index" {
  /**
   * AST Base Types
   *
   * Core AST node type and enumeration.
   */
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/position";
  export type ASTNodeType = 'Seed' | 'Expression' | 'Binding' | 'Bullet' | 'PathRef' | 'Operation' | 'Capsule' | 'Stream' | 'NRange' | 'Scope' | 'Frame' | 'Body' | 'Sequence' | 'ModifierChain' | 'Reference' | 'Literal' | 'Identifier' | 'Annotation' | 'Particle' | 'Condition' | 'Parameter' | 'Comment' | 'Prose' | 'ProseChunk' | 'Match' | 'MatchArm' | 'Wildcard' | 'Spread';
  export interface ASTNode {
      type: ASTNodeType;
      span: Span;
      children?: ASTNode[];
  }
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/nodes";
  export type { ONFNode, FrameMap } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/onf";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/nodes" {
  /**
   * AST Node Types
   *
   * Specific node interfaces for each Spw grammar construct.
   */
  import type { Token } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  export interface SeedNode extends ASTNode {
      type: 'Seed';
      annotations: AnnotationNode[];
      expression: SeedExpressionNode;
  }
  /** The grammar-owned expression surface carried by a seed or standalone parse. */
  export type SeedExpressionNode = ExpressionNode | SequenceNode | ProseNode;
  export type TermNode = BindingNode | BulletNode | PathRefNode | OperationNode | ScopeNode | ReferenceNode | CapsuleNode | StreamNode | NRangeNode | BodyNode | FrameNode | LiteralNode | IdentifierNode | ProseChunkNode | AnnotationNode | ParticleNode | MatchNode | WildcardNode | SpreadNode;
  export interface MatchNode extends ASTNode {
      type: 'Match';
      input: ExpressionNode;
      arms: MatchArmNode[];
  }
  export interface MatchArmNode extends ASTNode {
      type: 'MatchArm';
      pattern: PatternNode;
      handler: ExpressionNode | BodyNode;
  }
  export type PatternNode = WildcardNode | ReferenceNode | LiteralNode | SpreadNode | FrameNode | ScopeNode | OperationNode;
  export interface WildcardNode extends ASTNode {
      type: 'Wildcard';
  }
  export interface SpreadNode extends ASTNode {
      type: 'Spread';
      capture?: ReferenceNode;
  }
  export type SlotAttachmentKind = 'frame' | 'body' | 'scope' | 'capsule';
  export interface ExpressionNode extends ASTNode {
      type: 'Expression';
      terms: TermNode[];
      connectors: Token<'CONNECTOR'>[];
      /**
       * Charge-sign: a valence chain (`boon`, `boon.honk`) riding this expression.
       * It is not a noun slot and does not replace subject, mode, body, scope, or capsule.
       */
      modifiers?: ModifierChainNode;
      /** Same-line postfix `[…]` on an identifier-led noun. */
      frame?: FrameNode;
      /** Same-line postfix `{…}` on an identifier-led noun. */
      body?: BodyNode;
      /** Same-line postfix `(…)` on an identifier-led noun. */
      scope?: ScopeNode;
      /** Same-line postfix shell `<…>` when not a two-arm medial capsule. */
      capsule?: CapsuleNode;
      /** Preserved author order of same-line postfix brace slots. */
      slotOrder?: SlotAttachmentKind[];
  }
  /**
   * Sequence of sibling steps.
   *
   * Steps are joined by a separator from one table (`,`, `=>`, and the `;` / `||`
   * schedule pair); `separators[i]` is the mark written between `expressions[i]`
   * and `expressions[i + 1]`, or absent when steps were merely juxtaposed. Plain
   * chain connectors (`..`, `->`, `~>`, `|`, `/`) are *not* separators — they bind
   * inside a single Expression at chain level. `;` and `||` lex as CONNECTOR but
   * rank here (see grammar/expressions.ts `isScheduleSeparator`).
   */
  export interface SequenceNode extends ASTNode {
      type: 'Sequence';
      expressions: ExpressionNode[];
      /** Written separator marks, positionally aligned to the gaps between steps. */
      separators?: (Token<'COMMA'> | Token<'ARROW'> | Token<'CONNECTOR'> | undefined)[];
      /** A separator written after the last step (`{ a, b, }`); it joins nothing. */
      trailing?: Token<'COMMA'> | Token<'ARROW'> | Token<'CONNECTOR'>;
  }
  export interface BindingNode extends ASTNode {
      type: 'Binding';
      key: TermNode;
      value: ExpressionNode;
      /**
       * The value is not written yet (`role:` before `]`, `,` or the end). `value`
       * is then an empty expression placed where the value goes, and the parse
       * receipt lists the key among its `keyHoles`.
       */
      hole?: true;
  }
  /**
   * Line-level item: `.. text`, or a stream entry `>>[stamp] verb — text` in any
   * dialect (docs/theory/spw/line-items.spw).
   *
   * `>>` only marks an entry outside `<<…>>` bounds, where it closes nothing.
   */
  export interface BulletNode extends ASTNode {
      type: 'Bullet';
      marker: Token<'CONNECTOR'> | Token<'STREAM_CLOSE'>;
      item: ExpressionNode | ProseChunkNode;
  }
  export interface PathRefNode extends ASTNode {
      type: 'PathRef';
      operator: Token<'OPERATOR'>;
      tag?: Token<'IDENTIFIER'>;
      path: LiteralNode;
  }
  export interface ProseNode extends ASTNode {
      type: 'Prose';
      chunks: (ProseChunkNode | ExpressionNode | OperationNode | CapsuleNode | ReferenceNode | ScopeNode | StreamNode | NRangeNode | BodyNode)[];
  }
  export interface ProseChunkNode extends ASTNode {
      type: 'ProseChunk';
      text: string;
  }
  export interface OperationNode extends ASTNode {
      type: 'Operation';
      /** Explicit observer in a tight perspective, independent of the optional act label. */
      observer?: IdentifierNode;
      position?: 'prefix' | 'postfix';
      /** Intrinsic (`?_temperature`, `@_label`) vs referential (`?temperature`, `!save`) label coupling. */
      coupling?: 'intrinsic' | 'referential';
      modifiers?: ModifierChainNode;
      operator: Token<'OPERATOR'>;
      operatorLabel?: Token<'IDENTIFIER'>;
      frame?: FrameNode;
      body?: BodyNode;
      scope?: ScopeNode;
      capsule?: CapsuleNode;
      slotOrder?: SlotAttachmentKind[];
      /**
       * On a postfix mark, the slots written after the mark (`x%[count]`,
       * `x.{role}`) rather than on its subject before it (`x[count]%`).
       */
      afterMark?: SlotAttachmentKind[];
      subject?: TermNode;
      linePayload?: ProseChunkNode;
  }
  /**
   * Capsule boundary `<…>`.
   *
   * Modes:
   * - **shell** — standalone `<tag>`, `<n>`, `<tag>[…]{…}`
   * - **medial** — composite `left<channel>right` (e.g. `bagel<scent>coffee`, `foo<5>bar`)
   *
   * Channel is the inspectable relation/quality/measure between arms.
   * Identifier channels also populate `tag` for backward-compatible tooling.
   */
  export interface CapsuleNode extends ASTNode {
      type: 'Capsule';
      open: Token<'CAPSULE_OPEN'>;
      /** Retained close delimiter when parse succeeded with a pair. */
      close?: Token<'CAPSULE_CLOSE'>;
      /** Identifier channel (also set when channel is an IdentifierNode). */
      tag?: Token<'IDENTIFIER'>;
      /**
       * Atom channel when the interior is a single identifier or literal
       * (numbers for quantitative composites, strings for quoted labels).
       */
      channel?: LiteralNode | IdentifierNode;
      /**
       * Full interior sequence when the channel is richer than a single atom
       * (`<X@1>`, `<Module|null>`, `<scheduled Record>`). Set only on the general
       * path; atom capsules keep `tag`/`channel` and leave this undefined.
       */
      interior?: SequenceNode;
      frame?: FrameNode;
      body?: BodyNode;
      /** Left arm of a medial composite (before `<`). */
      left?: TermNode;
      /** Right arm of a medial composite (after `>`). */
      right?: TermNode;
      /** `shell` default; `medial` when left and/or right arms are bound. */
      placement?: 'shell' | 'medial';
  }
  export interface StreamNode extends ASTNode {
      type: 'Stream';
      open: Token<'STREAM_OPEN'>;
      sequence: SequenceNode;
      close: Token<'STREAM_CLOSE'>;
      sink?: ReferenceNode;
  }
  export interface NRangeNode extends ASTNode {
      type: 'NRange';
      /** Optional interior — empty `(())` is structured empty occupancy. */
      expression?: ExpressionNode;
      open: Token<'NRANGE_OPEN'>;
      close: Token<'NRANGE_CLOSE'>;
  }
  export interface ModifierChainNode extends ASTNode {
      type: 'ModifierChain';
      modifiers: Token<'MODIFIER'>[];
  }
  export interface ScopeNode extends ASTNode {
      type: 'Scope';
      /** Complete written scene, including parentheses, when the token stream is lossless. */
      raw?: string;
      name?: Token<'IDENTIFIER' | 'STRING'>;
      openLabel?: Token<'IDENTIFIER'>;
      closeLabel?: Token<'IDENTIFIER'>;
      sequence: SequenceNode;
  }
  export interface FrameNode extends ASTNode {
      type: 'Frame';
      openLabel?: Token<'IDENTIFIER'>;
      closeLabel?: Token<'IDENTIFIER'>;
      content: (PatternNode | ParameterNode | ConditionNode)[];
      /**
       * Written separators between items, aligned to the gaps as on a Sequence:
       * `separators[i]` sits between `content[i]` and `content[i + 1]`, undefined
       * where the items were juxtaposed, so `#[a ; b]`, `#[a, b]` and `#[a b]` keep
       * what was written.
       */
      separators?: (Token<'COMMA'> | Token<'CONNECTOR'> | undefined)[];
      /** A separator written after the last item (`[a, b,]`); it joins nothing. */
      trailing?: Token<'COMMA'> | Token<'CONNECTOR'>;
  }
  export interface BodyNode extends ASTNode {
      type: 'Body';
      openLabel?: Token<'IDENTIFIER'>;
      closeLabel?: Token<'IDENTIFIER'>;
      sequence: SequenceNode;
  }
  export interface ReferenceNode extends ASTNode {
      type: 'Reference';
      path: Token<'IDENTIFIER'>[];
      raw?: string;
  }
  export interface LiteralNode extends ASTNode {
      type: 'Literal';
      /** `PHRASE` is the backtick string form — canon writes notation examples in it. */
      token: Token<'STRING'> | Token<'NUMBER'> | Token<'BOOLEAN'> | Token<'PHRASE'>;
  }
  export interface IdentifierNode extends ASTNode {
      type: 'Identifier';
      token: Token<'IDENTIFIER'>;
  }
  /**
   * A reading laid alongside the thing it reads — `~#(nearest neighbor)` or
   * `~#lens(living system)`.
   *
   * Where `~#name: value` states a datum, an apposition states how to hold what sits
   * beside it, and the parens are the `@` container, so the reading is
   * perspectival by construction. The body is prose the parser keeps whole; an
   * anonymous apposition has no key because its text is its entire meaning.
   */
  export interface AppositionLabel {
      /** Raw label text between the parens. */
      body: string;
      /** True when no name was declared. */
      anonymous: boolean;
  }
  export interface AnnotationNode extends ASTNode {
      type: 'Annotation';
      name: Token<'IDENTIFIER'>;
      value?: LiteralNode | ReferenceNode | PathRefNode;
      /** Present when written as `~#(phrase)` or `~#name(phrase)`. */
      apposition?: AppositionLabel;
  }
  export interface ParameterNode extends ASTNode {
      type: 'Parameter';
      name?: Token<'IDENTIFIER' | 'STRING'>;
      value: LiteralNode | ReferenceNode | PathRefNode | ExpressionNode;
      /** The named value is not written yet (`role:` before `]` or `,`); `value` is then empty. */
      hole?: true;
  }
  /**
   * Particle: the `⟨stance⟩#⟨aim⟩name` lattice on the resonance/metadata plane.
   * A particle binds to the expression that follows it in its sequence —
   * `#>anchor` (deixis) names the node after it; `#:layer` (case) classifies it.
   * The binding is derived, not stored: see canonical/particles.ts.
   */
  export interface ParticleNode extends ASTNode {
      type: 'Particle';
      /** Optional tightly coupled stance sigil preceding `#` (`$#:lens`, `=#:claim`, `@#>anchor`). */
      stance?: Token<'OPERATOR'>;
      token: Token<'PARTICLE'>;
      /** Postfix aim: `>` deixis (points), `:` case (classifies), `!` mood (asserts). */
      aim: '>' | ':' | '!';
      /** The particle's name, e.g. `spw_index` in `#>spw_index`. */
      name: Token<'IDENTIFIER'>;
  }
  export interface ConditionNode extends ASTNode {
      type: 'Condition';
      left: ExpressionNode;
      operator: Token<'COMPARISON'>;
      right: ExpressionNode;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/onf" {
  /**
   * Operator Normal Form (ONF) Types
   *
   * The canonical internal representation for Spw expressions.
   * Every surface expression reduces to: σ(args...)[frames...]
   *
   * Sigil is the callee. No named verbs. Arguments are positional.
   * Frames carry register bindings and semantic metadata.
   *
   * @spw:portable:seed - No DOM or app-specific imports allowed
   * @see src/lang/grammar/onf-spec.md for the full specification
   */
  import type { ModifierKind, OperatorKind } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/position";
  export type PostfixAttachmentKind = 'frame' | 'body' | 'scope' | 'capsule';
  /** AST-local provenance; offsets use the parser's source coordinate system. */
  export interface ONFConstructionFrame {
      version: 'spw.onf.construction/1';
      source: Span;
      head: Span;
      /** Positional metadata for args[1..], sorted by original source offset. */
      attachments: Array<{
          kind: PostfixAttachmentKind;
          source: Span;
      }>;
  }
  /**
   * Key-value metadata attached to an ONF node.
   *
   * Standard frame keys:
   *   reg      — register binding (e.g. 'proj', 'hydrate', 'inner', 'couple')
   *   coupling — discriminated structural projection:
   *              operator { kind, form='operator', surface, arity }
   *              boundary { kind, form='boundary', occupancy, payload, surface, actPlacement? }
   *   actPlacement — the Act's side of its Bound; fixity — its side of the subject (x%[n]: fixity postfix, actPlacement prefix)
   *   rewrite  — surface form this was desugared from
   *   momentum — ephemeral runtime data (excluded from semantic hash)
   */
  export type FrameMap = {
      reg?: string;
      valence?: ModifierKind[];
      label?: string;
      rewrite?: string;
      momentum?: unknown;
      /** With reg=construction: args[0] is the head; args[1..] are postfix attachments. */
      construction?: ONFConstructionFrame;
      /** On -> only. Count the nested prefix subjects leading to the open act. */
      pipe?: {
          depth: number;
          role: 'operand' | 'condition' | 'form';
      };
      /** args[0] is the observer, remaining slots are in source order. */
      perspective?: {
          version: 'spw.onf.perspective/1';
          source: Span;
          attachments: ONFConstructionFrame['attachments'];
      };
      [key: string]: unknown;
  };
  /**
   * Operator Normal Form node.
   *
   * Invariants:
   *   - sigil is the callee (operator character or '_' for hole)
   *   - args are positional, left-to-right
   *   - frames carry register bindings and metadata
   *   - momentum frames are excluded from semantic hash
   *
   * @example
   *   surface: x / y
   *   ONF:     { sigil: '/', args: [x, y], frames: { reg: 'proj' } }
   *
   *   surface: x!
   *   ONF:     { sigil: '!', args: [x], frames: { reg: 'hydrate' } }
   *
   *   surface: _
   *   ONF:     { sigil: '_', args: [], frames: { reg: 'hole' } }
   */
  export interface ONFNode {
      /** The operator sigil (callee). '_' for hole/wildcard. */
      sigil: OperatorKind | '_';
      /** Positional arguments, left-to-right. */
      args: ONFNode[];
      /** Register bindings and semantic metadata. */
      frames: FrameMap;
  }
  /**
   * Surface → ONF normalization targets.
   * Implemented in packages/spw-seed/src/normalize.ts normalizeToONF().
   *
   * | Surface       | ONF                                                              |
   * |---------------|------------------------------------------------------------------|
   * | x[a]{b}     | _(x, [a], {b})[reg=construction, construction={source,head,attachments}] |
   * | x / y         | /(x, y)[reg=proj]                                                |
   * | x!            | !(x)[reg=hydrate]                                                |
   * | ~x            | ~(x)[reg=defer]                                                  |
   * | #[a, b]       | #(a, b)[reg=set, coupling.kind=frame]                            |
   * | .{k: v}       | .({k: v})[reg=facet, coupling.kind=body]                         |
   * | <<a, b>>      | ?(a, b)[reg=stream, coupling.kind=stream]  (? sigil historical)  |
   * | <> / couple   | <>(…)[reg=couple, coupling={kind:couple,form:operator,arity:n}]  |
   * | <…> capsule   | …[reg=capsule, coupling.kind=capsule]                            |
   * | [] / {} / ()  | _[reg=inner|around|scope, coupling.kind=frame|body|scope]        |
   * | _             | _()[reg=hole]                                                    |
   *
   * All paired Bounds and the digraph operator share a tagged coupling interface
   * while retaining distinct lexical forms (see types/coupling.ts).
   */
  export type _ONFNormalizationTable = never;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/brand" {
  /**
   * Branding Utility
   *
   * Provides nominal typing (branding) for primitive types without runtime overhead.
   */
  /**
   * Brands a base type with a unique identifier.
   */
  export type Brand<K, T> = K & {
      __brand: T;
  };
  /**
   * Casts a value to a branded type.
   * Use sparingly and only at boundaries where the type is known.
   */
  export function castToBrand<K, T>(value: K): Brand<K, T>;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/coupling" {
  /**
   * Structural coupling coordinates shared by the explicit `<>` relation and
   * paired container boundaries.
   *
   * Symmetry lives in the common `kind` / `form` / `ports` interface. Nuance is
   * retained by the discriminated variants:
   *
   *   - `<>` is an operator coupling with positional operands.
   *   - `()`, `[]`, `{}`, `<…>`, `<<…>>`, and `((…))` are boundary couplings
   *     with an interior, occupancy, and payload class.
   *
   * Physical readings such as charge, capacitance, tense, or evaluation policy
   * are intentionally not Seed facts. Tools may add those through named,
   * revisioned profiles without changing the portable structural record.
   *
   * @see docs/theory/spw/operator-brace-composition.spw
   * @see docs/theory/spw/coupling-constructors.spw
   */
  /** Canonical paired-boundary registry; consumers can test six-way coverage. */
  export const PAIRED_BOUNDARY_KINDS: readonly [
      "frame",
      "body",
      "scope",
      "capsule",
      "stream",
      "nrange"
  ];
  /** Paired boundaries are coupling constructors, but not lexical operators. */
  export type PairedBoundaryKind = (typeof PAIRED_BOUNDARY_KINDS)[number];
  /** Structural kind of a coupling constructor. */
  export type CouplingKind = 'couple' | PairedBoundaryKind;
  /** The lexical/structural form prevents symmetry from erasing kind. */
  export type CouplingForm = 'operator' | 'boundary';
  export type BoundarySide = 'open' | 'close';
  export type OperatorCouplingPort = 'before_operator' | 'operand' | 'after_operator';
  export type BoundaryCouplingPort = 'before_open' | 'open_boundary' | 'inside' | 'close_boundary' | 'after_close';
  export type CouplingPort = OperatorCouplingPort | BoundaryCouplingPort;
  /** Whether a paired boundary carries an interior payload. */
  export type CouplingOccupancy = 'empty' | 'inhabited';
  /**
   * Structural class of a boundary interior after ONF reduction.
   *
   * `space` is reserved for a future trivia-preserving projection. The current
   * AST collapses whitespace-only interiors to `void`.
   */
  export type CouplingPayload = 'void' | 'space' | 'act' | 'term' | 'multi';
  export type EmptyBoundaryPayload = Extract<CouplingPayload, 'void' | 'space'>;
  export type InhabitedBoundaryPayload = Exclude<CouplingPayload, EmptyBoundaryPayload>;
  /** Position of an Act relative to a paired boundary. */
  export type ActPlacement = 'interior' | 'prefix' | 'postfix' | 'none' | 'membrane';
  export interface OperatorCouplingDescriptor {
      kind: 'couple';
      form: 'operator';
      surface: '<>';
      reg: 'couple';
      ports: readonly OperatorCouplingPort[];
  }
  export interface BoundaryCouplingDescriptor {
      kind: PairedBoundaryKind;
      form: 'boundary';
      /** Generic inhabited rendering, not a source reconstruction. */
      surface: string;
      /** Generic empty rendering, not proof that a particular source used it. */
      emptySurface: string;
      openSurface: string;
      closeSurface: string;
      reg: string;
      ports: readonly BoundaryCouplingPort[];
  }
  export type CouplingDescriptor = OperatorCouplingDescriptor | BoundaryCouplingDescriptor;
  /**
   * Portable structural descriptors. Kind-specific meaning is deliberately
   * represented by the tag rather than fixed biological or physical labels.
   */
  export const COUPLING_DESCRIPTORS: {
      readonly couple: {
          readonly kind: "couple";
          readonly form: "operator";
          readonly surface: "<>";
          readonly reg: "couple";
          readonly ports: readonly [
              "before_operator",
              "operand",
              "after_operator"
          ];
      };
      readonly frame: {
          readonly kind: "frame";
          readonly form: "boundary";
          readonly surface: "[…]";
          readonly emptySurface: "[]";
          readonly openSurface: "[";
          readonly closeSurface: "]";
          readonly reg: "inner";
          readonly ports: readonly [
              "before_open",
              "open_boundary",
              "inside",
              "close_boundary",
              "after_close"
          ];
      };
      readonly body: {
          readonly kind: "body";
          readonly form: "boundary";
          readonly surface: "{…}";
          readonly emptySurface: "{}";
          readonly openSurface: "{";
          readonly closeSurface: "}";
          readonly reg: "around";
          readonly ports: readonly [
              "before_open",
              "open_boundary",
              "inside",
              "close_boundary",
              "after_close"
          ];
      };
      readonly scope: {
          readonly kind: "scope";
          readonly form: "boundary";
          readonly surface: "(…)";
          readonly emptySurface: "()";
          readonly openSurface: "(";
          readonly closeSurface: ")";
          readonly reg: "scope";
          readonly ports: readonly [
              "before_open",
              "open_boundary",
              "inside",
              "close_boundary",
              "after_close"
          ];
      };
      readonly capsule: {
          readonly kind: "capsule";
          readonly form: "boundary";
          readonly surface: "<…>";
          readonly emptySurface: "< >";
          readonly openSurface: "<";
          readonly closeSurface: ">";
          readonly reg: "capsule";
          readonly ports: readonly [
              "before_open",
              "open_boundary",
              "inside",
              "close_boundary",
              "after_close"
          ];
      };
      readonly stream: {
          readonly kind: "stream";
          readonly form: "boundary";
          readonly surface: "<<…>>";
          readonly emptySurface: "<<>>";
          readonly openSurface: "<<";
          readonly closeSurface: ">>";
          readonly reg: "stream";
          readonly ports: readonly [
              "before_open",
              "open_boundary",
              "inside",
              "close_boundary",
              "after_close"
          ];
      };
      readonly nrange: {
          readonly kind: "nrange";
          readonly form: "boundary";
          readonly surface: "((…))";
          readonly emptySurface: "(())";
          readonly openSurface: "((";
          readonly closeSurface: "))";
          readonly reg: "range";
          readonly ports: readonly [
              "before_open",
              "open_boundary",
              "inside",
              "close_boundary",
              "after_close"
          ];
      };
  };
  /** ONF projection for the explicit relation operator. */
  export interface OperatorCouplingFrame {
      kind: 'couple';
      form: 'operator';
      surface: '<>';
      /** Number of normalized operands; zero is not boundary emptiness. */
      arity: number;
  }
  /** ONF projection for a paired boundary. */
  interface BoundaryCouplingFrameBase {
      kind: PairedBoundaryKind;
      form: 'boundary';
      surface: string;
      actPlacement?: ActPlacement;
      /** Named Act·Bound product this boundary normalizes to (e.g. 'select', 'facet'). */
      product?: string;
  }
  export type BoundaryCouplingFrame = BoundaryCouplingFrameBase & ({
      occupancy: 'empty';
      payload: EmptyBoundaryPayload;
  } | {
      occupancy: 'inhabited';
      payload: InhabitedBoundaryPayload;
  });
  export type CouplingFrame = OperatorCouplingFrame | BoundaryCouplingFrame;
  export interface BoundarySurfaceCoordinate {
      kind: PairedBoundaryKind;
      form: 'boundary';
      side: BoundarySide;
      surface: string;
  }
  /** Evidence posture of a semantic profile; never inferred from its vocabulary. */
  export type CouplingProfileStatus = 'interpretive' | 'measured' | 'operational';
  export type CouplingDimensionValueType = 'number' | 'category' | 'boolean' | 'text';
  export interface CouplingDimensionDefinition {
      id: string;
      description: string;
      valueType: CouplingDimensionValueType;
      unit?: string;
      /** Reproducible observation or computation that produces the dimension. */
      method: string;
      /** Observation that would count against the proposed interpretation. */
      falsifier: string;
  }
  export interface CouplingPortSemantics {
      role: string;
      direction: 'in' | 'out' | 'bidirectional' | 'neutral';
      description: string;
  }
  export interface CouplingDynamicsDefinition {
      operation: string;
      input: string;
      output: string;
      /** effect.l0.measure | effect.l1.memory | effect.l2.workspace | effect.l3.external */
      effectGrade: 'effect.l0.measure' | 'effect.l1.memory' | 'effect.l2.workspace' | 'effect.l3.external';
      /** Named implementation, experiment, or trace contract supporting the law. */
      evidence: string;
  }
  export interface CouplingKindSemantics {
      kind: CouplingKind;
      name: string;
      description: string;
      portRoles?: Partial<Record<CouplingPort, CouplingPortSemantics>>;
      dimensions?: readonly CouplingDimensionDefinition[];
      dynamics?: readonly CouplingDynamicsDefinition[];
  }
  /**
   * Serializable, revisioned semantics layered over structural coupling facts.
   * `includedKinds` is also the disclosed boundary-set definition: a profile may
   * intentionally omit Capsule when its local "brace" vocabulary excludes angle
   * boundaries.
   */
  export interface CouplingSemanticsProfile {
      id: string;
      revision: string;
      status: CouplingProfileStatus;
      includedKinds: readonly CouplingKind[];
      semantics: Partial<Record<CouplingKind, CouplingKindSemantics>>;
  }
  export interface CouplingProfileIssue {
      path: string;
      message: string;
  }
  export interface CouplingSemanticsProjection {
      structure: CouplingFrame;
      profile: {
          id: string;
          revision: string;
          status: CouplingProfileStatus;
          boundarySet: PairedBoundaryKind[];
      };
      semantics: CouplingKindSemantics | null;
      issues: CouplingProfileIssue[];
  }
  export interface OperatorCouplingFrameOptions {
      arity?: number;
  }
  export interface BoundaryCouplingFrameOptions {
      occupancy?: CouplingOccupancy;
      payload?: CouplingPayload;
      actPlacement?: ActPlacement;
      product?: string;
  }
  export function couplingFrame(kind: 'couple', options?: OperatorCouplingFrameOptions): OperatorCouplingFrame;
  export function couplingFrame(kind: PairedBoundaryKind, occupancyOrOptions?: CouplingOccupancy | BoundaryCouplingFrameOptions): BoundaryCouplingFrame;
  export interface WithCouplingOptions {
      /** Override boundary occupancy. Ignored for the relation operator. */
      occupancy?: CouplingOccupancy;
      /** Number of normalized interior values or operator operands. */
      argCount?: number;
      /** Override boundary payload classification. */
      payload?: CouplingPayload;
      /** ONF values used for automatic boundary payload classification. */
      args?: readonly PayloadArg[];
      /** Act placement relative to a paired boundary. */
      actPlacement?: ActPlacement;
      /** Named Act·Bound product this boundary normalizes to (e.g. 'select', 'facet'). */
      product?: string;
  }
  type PayloadArg = {
      sigil?: string;
      frames?: Record<string, unknown>;
      args?: readonly PayloadArg[];
  };
  /**
   * Classify a paired boundary's interior from normalized values.
   * Parameter wrappers are peeled so `[x]` is a term and `[!]` is an Act.
   */
  export function classifyPayload(args: readonly PayloadArg[]): CouplingPayload;
  /** Attach the structural coupling projection without changing register identity. */
  export function withCoupling(frames: Record<string, unknown>, kind: CouplingKind, options?: WithCouplingOptions): Record<string, unknown>;
  export function occupancyFromArgs(args: readonly unknown[]): CouplingOccupancy;
  export function couplingDescriptor(kind: CouplingKind): CouplingDescriptor;
  /**
   * Resolve the common boundary coordinate for a delimiter surface. Exact token
   * classification still belongs to the lexer; notably, `<>` has no coordinate
   * here because it is the relation operator rather than two boundary tokens.
   */
  export function boundaryCoordinateForSurface(surface: string): BoundarySurfaceCoordinate | undefined;
  export function boundarySetForProfile(profile: CouplingSemanticsProfile): PairedBoundaryKind[];
  /** Validate profile traceability and prevent roles from attaching to invalid ports. */
  export function validateCouplingSemanticsProfile(profile: CouplingSemanticsProfile): CouplingProfileIssue[];
  /** Project named semantics without changing or replacing the structural frame. */
  export function projectCouplingSemantics(structure: CouplingFrame, profile: CouplingSemanticsProfile): CouplingSemanticsProjection;
  export function isBoundaryCouplingFrame(frame: CouplingFrame): frame is BoundaryCouplingFrame;
  /** Read and validate a structural coupling projection from an ONF frame map. */
  export function readCouplingFrame(frames: Record<string, unknown> | undefined | null): CouplingFrame | undefined;
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/events" {
  /**
   * Parse Event Types
   *
   * Event types yielded by generators for logging and instrumentation.
   */
  import type { Position } from "spw-release:2026.12.27/workbench/spw-seed/src/types/position";
  import type { Token } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  export type ParseEventType = 'token' | 'enter' | 'exit' | 'match' | 'backtrack' | 'error' | 'warning' | 'debug';
  /** How much of the generated event stream a parser product retains. */
  export const PARSE_EVENT_POLICIES: readonly [
      "none",
      "diagnostics",
      "trace"
  ];
  export type ParseEventPolicy = (typeof PARSE_EVENT_POLICIES)[number];
  export interface ParseEventCounts {
      generated: number;
      retained: number;
  }
  export interface ParseEvent<T = unknown> {
      type: ParseEventType;
      rule: string;
      position: Position;
      data: T;
      timestamp: number;
      depth: number;
  }
  export function retainsParseEvent(policy: ParseEventPolicy, event: ParseEvent): boolean;
  /** Data for 'token' events */
  export interface TokenEventData {
      token: Token;
  }
  /** Data for 'enter' events */
  export interface EnterEventData {
      input: string;
  }
  /** Data for 'exit' events */
  export interface ExitEventData {
      success: boolean;
      consumed: number;
      result?: unknown;
  }
  /** Data for 'match' events */
  export interface MatchEventData {
      matched: string;
      expected?: string;
  }
  /** Data for 'backtrack' events */
  export interface BacktrackEventData {
      reason: string;
      alternatives: string[];
      tried: number;
  }
  /** Data for 'error' events */
  export interface ErrorEventData {
      message: string;
      expected?: string[];
      found?: string;
      recoverable: boolean;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps" {
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/position";
  /**
   * Observable spacing classes between adjacent lexical anchors.
   *
   * Width may collapse within a class. Moving between classes is a separate,
   * potentially semantic operation for profiles that opt into gap affinity.
   */
  export const GAP_CLASSES: readonly [
      "tight",
      "open",
      "cadence",
      "episode"
  ];
  export type GapClass = (typeof GAP_CLASSES)[number];
  /** Edge gap class attached directly to each anchor token ('start' / 'end' at surface bounds). */
  export const TOKEN_GAP_EDGES: readonly [
      "start",
      "end",
      "tight",
      "open",
      "cadence",
      "episode"
  ];
  export type TokenGapEdge = (typeof TOKEN_GAP_EDGES)[number];
  /** The exact source interval between two non-trivia, non-EOF tokens. */
  export interface TokenGap {
      index: number;
      class: GapClass;
      raw: string;
      span: Span;
      /** Indices into the sibling LexOutput/ParseOutput token array. */
      leftTokenIndex: number;
      rightTokenIndex: number;
      /** Token indices for whitespace and comments contained by the interval. */
      triviaTokenIndices: number[];
      lineBreaks: number;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/ids" {
  import { Brand } from "spw-release:2026.12.27/workbench/spw-seed/src/types/brand";
  type BrandTemplateValue = string | number | boolean;
  /**
   * Branded Identifier Types
   *
   * Nominal types for core workbench entities. These provide type safety
   * without runtime overhead, ensuring that different ID kinds are not
   * mixed accidentally.
   */
  /** A reference to an Spw Frame block. */
  export type FrameId = Brand<string, 'SpwFrame'>;
  /** A reference to a register cell in the RegisterBank. */
  export type RegisterId = Brand<string, 'SpwRegister'>;
  /** A reference to a domain or imprint name. */
  export type DomainId = Brand<string, 'SpwDomain'>;
  /** A reference to a document layer or semantic facet. */
  export type LayerId = Brand<string, 'SpwLayer'>;
  /** Template literal tag for Register IDs: $register`key` */
  export const $register: (strings: TemplateStringsArray, ...values: BrandTemplateValue[]) => Brand<string, "SpwRegister">;
  /** Template literal tag for Frame IDs: $frame`key` */
  export const $frame: (strings: TemplateStringsArray, ...values: BrandTemplateValue[]) => Brand<string, "SpwFrame">;
  /** Template literal tag for Domain IDs: $domain`key` */
  export const $domain: (strings: TemplateStringsArray, ...values: BrandTemplateValue[]) => Brand<string, "SpwDomain">;
  /** Template literal tag for Layer IDs: $layer`key` */
  export const $layer: (strings: TemplateStringsArray, ...values: BrandTemplateValue[]) => Brand<string, "SpwLayer">;
  /** Identity factory for dynamic register IDs */
  export const RegisterId: {
      (key: string): Brand<string, "SpwRegister">;
      (strings: TemplateStringsArray, ...values: BrandTemplateValue[]): Brand<string, "SpwRegister">;
  };
  /** Identity factory for dynamic frame IDs */
  export const FrameId: {
      (key: string): Brand<string, "SpwFrame">;
      (strings: TemplateStringsArray, ...values: BrandTemplateValue[]): Brand<string, "SpwFrame">;
  };
  /** Identity factory for dynamic domain IDs */
  export const DomainId: {
      (key: string): Brand<string, "SpwDomain">;
      (strings: TemplateStringsArray, ...values: BrandTemplateValue[]): Brand<string, "SpwDomain">;
  };
  /** Identity factory for dynamic layer IDs */
  export const LayerId: {
      (key: string): Brand<string, "SpwLayer">;
      (strings: TemplateStringsArray, ...values: BrandTemplateValue[]): Brand<string, "SpwLayer">;
  };
  export {};
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/index" {
  export type { Brand } from "spw-release:2026.12.27/workbench/spw-seed/src/types/brand";
  export { castToBrand } from "spw-release:2026.12.27/workbench/spw-seed/src/types/brand";
  export { $register, $frame, $domain, $layer, RegisterId, FrameId, DomainId, LayerId } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ids";
  export type { CouplingKind, PairedBoundaryKind, CouplingForm, BoundarySide, CouplingOccupancy, CouplingPayload, EmptyBoundaryPayload, InhabitedBoundaryPayload, ActPlacement, OperatorCouplingPort, BoundaryCouplingPort, CouplingPort, CouplingDescriptor, OperatorCouplingDescriptor, BoundaryCouplingDescriptor, CouplingFrame, OperatorCouplingFrame, BoundaryCouplingFrame, BoundarySurfaceCoordinate, CouplingProfileStatus, CouplingDimensionValueType, CouplingDimensionDefinition, CouplingPortSemantics, CouplingDynamicsDefinition, CouplingKindSemantics, CouplingSemanticsProfile, CouplingProfileIssue, CouplingSemanticsProjection, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/coupling";
  export { PAIRED_BOUNDARY_KINDS, COUPLING_DESCRIPTORS, couplingFrame, withCoupling, occupancyFromArgs, classifyPayload, couplingDescriptor, boundaryCoordinateForSurface, boundarySetForProfile, validateCouplingSemanticsProfile, projectCouplingSemantics, isBoundaryCouplingFrame, readCouplingFrame, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/coupling";
  export type { Position, Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/position";
  export type { OperatorKind, ModifierKind, ConnectorKind, ContainerKind, TokenType, Token, IdentifierTokenData, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  export { isSignificantToken, significantTokens } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  export type { LexProfile, LexOptions, LexOutput, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/lex";
  export type { GapClass, TokenGapEdge, TokenGap } from "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps";
  export { GAP_CLASSES, TOKEN_GAP_EDGES } from "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps";
  export type { ParseEventType, ParseEvent, TokenEventData, EnterEventData, ExitEventData, MatchEventData, BacktrackEventData, ErrorEventData, ParseEventPolicy, ParseEventCounts, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/events";
  export { PARSE_EVENT_POLICIES, retainsParseEvent } from "spw-release:2026.12.27/workbench/spw-seed/src/types/events";
  export type { ASTNodeType, ASTNode, SeedNode, ExpressionNode, SequenceNode, OperationNode, CapsuleNode, StreamNode, NRangeNode, ModifierChainNode, ScopeNode, FrameNode, BodyNode, ReferenceNode, LiteralNode, IdentifierNode, AnnotationNode, AppositionLabel, ParameterNode, ConditionNode, ProseNode, ProseChunkNode, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  export * from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/nodes";
  export type { ParserState, ParserContext, ParseContextMode, ParserOptions, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/state";
  export { DEFAULT_OPTIONS } from "spw-release:2026.12.27/workbench/spw-seed/src/types/state";
  export type { ParseGenerator, ParseResult, } from "spw-release:2026.12.27/workbench/spw-seed/src/types/results";
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/lex" {
  import type { ParseEvent, ParseEventCounts, ParseEventPolicy } from "spw-release:2026.12.27/workbench/spw-seed/src/types/events";
  import type { TokenGap } from "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps";
  import type { Token } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  /**
   * Lexing Profiles
   *
   * Tunable lexing for experimental syntax and subparsing.
   */
  export interface LexProfile {
      id: string;
      name: string;
      /**
       * Override or extend operator tokens. Keys are literal operator strings.
       * Values are semantic kinds (string) attached to Token.kind.
       */
      operators?: Record<string, string>;
      /**
       * Override or extend connector tokens. Keys are literal connector strings.
       * Values are semantic kinds (string) attached to Token.kind.
       */
      connectors?: Record<string, string>;
      /** Additional operator tokens to include (kind defaults to token string). */
      extraOperators?: string[];
      /** Additional connector tokens to include (kind defaults to token string). */
      extraConnectors?: string[];
      /** Operator tokens to disable for this profile. */
      disabledOperators?: string[];
      /** Connector tokens to disable for this profile. */
      disabledConnectors?: string[];
      /** Treat unknown characters as text tokens instead of errors. */
      unknownAsText?: boolean;
      /**
       * Fuse `((` / `))` into n-range delimiters instead of plain nested `(` / `)`.
       * Defaults to `false` so doubling `(` matches `[[` and `{{` (nesting).
       */
      nrangeDelimiters?: boolean;
      /**
       * Fuse `==`, `!=`, `<=`, `>=` into C-style `COMPARISON` digraphs instead of
       * keeping Spw's operators and capsule delimiters separate (`<x>=`, `<=x>`,
       * `!=name`, `==name`). Defaults to `false`.
       */
      comparisonDigraphs?: boolean;
      /** Allowed quote characters for string literals (default: ["\"", "'"]). */
      stringQuotes?: string[];
  }
  export interface LexOptions {
      profile?: LexProfile | string;
      /** Lex plan-file tokens: commit refs `.[name](hash)`. Stream entries lex in every dialect. */
      planStream?: boolean;
      /** The id forms a landed commit ref may take (lexer/commit-ref.ts); git's SHA-1 form when omitted. */
      commitRefForms?: readonly ('git_sha1' | 'git_sha256' | 'jj_change')[];
      /** Retained event detail; generation counts remain visible for cost accounting. */
      eventPolicy?: ParseEventPolicy;
  }
  export interface LexOutput {
      tokens: Token[];
      gaps: TokenGap[];
      events: ParseEvent[];
      eventPolicy: ParseEventPolicy;
      eventCounts: ParseEventCounts;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/position" {
  /**
   * Position Tracking Types
   *
   * Types for tracking locations within source text.
   */
  /** Character position within source text */
  export interface Position {
      offset: number;
      line: number;
      column: number;
  }
  /** Range spanning two positions */
  export interface Span {
      start: Position;
      end: Position;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/results" {
  /**
   * Parse Result Types
   *
   * Types for parser results and generator return values.
   */
  import type { ParseEvent, ErrorEventData } from "spw-release:2026.12.27/workbench/spw-seed/src/types/events";
  import type { ASTNode } from "spw-release:2026.12.27/workbench/spw-seed/src/types/ast/index";
  export type ParseGenerator<T = ASTNode> = Generator<ParseEvent, ParseResult<T>, void>;
  export interface ParseResult<T = ASTNode> {
      success: boolean;
      value?: T;
      error?: ErrorEventData;
      consumed: number;
  }
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/state" {
  /**
   * Parser State Types
   *
   * Types for parser state, context, and configuration.
   */
  import type { Position } from "spw-release:2026.12.27/workbench/spw-seed/src/types/position";
  import type { Token } from "spw-release:2026.12.27/workbench/spw-seed/src/types/token";
  import type { ParseEvent, ErrorEventData, ParseEventPolicy } from "spw-release:2026.12.27/workbench/spw-seed/src/types/events";
  import type { LexProfile } from "spw-release:2026.12.27/workbench/spw-seed/src/types/lex";
  export interface ParserState {
      input: string;
      position: Position;
      depth: number;
      tokens: Token[];
      errors: ParseEvent<ErrorEventData>[];
  }
  export interface ParserContext {
      state: ParserState;
      options: ParserOptions;
      emit: (event: Omit<ParseEvent, 'timestamp' | 'depth'>) => void;
  }
  export type ParseContextMode = 'low' | 'high';
  export interface ParserOptions {
      includeComments: boolean;
      includeWhitespace: boolean;
      maxErrors: number;
      debug: boolean;
      /** Retained event detail; diagnostics remain available in errors/warnings. */
      eventPolicy: ParseEventPolicy;
      /** Optional lex profile for experimental syntax. */
      lexProfile?: LexProfile | string;
      /**
       * Parsing strictness mode for context-sensitive sugar.
       * low: strict, explicit syntax only
       * high: accepts ergonomic sugar and desugars into canonical forms
       */
      contextMode: ParseContextMode;
      /**
       * When true (default), detect Spw dialect from source headers/pragmas and
       * apply dialect metasyntax (e.g. newline-as-space for Spw.l / Spw.q).
       * Set false to disable auto-detection.
       */
      autoDialect?: boolean;
      /** Explicit dialect id (Spw.b | Spw.l | …); overrides auto-detection when set. */
      dialect?: string;
      /** Optional path for path-based dialect/review defaults (repo-relative preferred). */
      path?: string;
  }
  export const DEFAULT_OPTIONS: ParserOptions;
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/types/token" {
  /**
   * Token Types
   *
   * Lexical token definitions for Spw language.
   */
  import type { Span } from "spw-release:2026.12.27/workbench/spw-seed/src/types/position";
  import type { TokenGapEdge } from "spw-release:2026.12.27/workbench/spw-seed/src/types/gaps";
  /**
   * Spw operators — must stay consistent with OperatorSigil in core/types/branded.ts
   * 12 sigils: ! ^ ~ ? * = @ # . & $ %
   */
  export type OperatorKind = '!' | '^' | '~' | '?' | '*' | '=' | '@' | '#' | '.' | '&' | '$' | '%' | '<>';
  /** Spw modifiers: valence markers */
  export type ModifierKind = 'bone' | 'boon' | 'bane' | 'bonk' | 'honk';
  /**
   * Spw connectors: sequence, alternative, parallel, path, mapping, schedule.
   * `;` = sequential schedule (streams / CA pipelines); `||` = parallel schedule.
   */
  export type ConnectorKind = '..' | '|' | '/' | '->' | '~>' | ';' | '||' | '+' | '-';
  /** Container delimiters */
  export type ContainerKind = '(' | ')' | '[' | ']' | '{' | '}' | '<<' | '>>' | '((' | '))' | '<' | '>';
  export type TokenType = 'OPERATOR' | 'MODIFIER' | 'CONNECTOR' | 'SPREAD' | 'ARROW' | 'TEXT' | 'DOT' | 'CONTAINER_OPEN' | 'CONTAINER_CLOSE' | 'STREAM_OPEN' | 'STREAM_CLOSE' | 'NRANGE_OPEN' | 'NRANGE_CLOSE' | 'CAPSULE_OPEN' | 'CAPSULE_CLOSE' | 'IDENTIFIER' | 'PHRASE' | 'HOLE' | 'STRING' | 'NUMBER' | 'BOOLEAN' | 'REFERENCE' | 'ANNOTATION' | 'APPOSITION' | 'PARTICLE' | 'COMMENT' | 'WHITESPACE' | 'COLON' | 'COMMA' | 'COMPARISON' | 'EOF' | 'ERROR';
  export interface IdentifierTokenData {
      /** Tight dot-connected segments; `a.b.c` becomes `['a', 'b', 'c']`. */
      segments: string[];
      qualified: boolean;
  }
  export interface Token<T extends TokenType = TokenType> {
      type: T;
      value: string;
      span: Span;
      /** Type-specific metadata (operator kind, modifier kind, etc.) */
      kind?: OperatorKind | ModifierKind | ConnectorKind | ContainerKind | string;
      /** Segment data is present only on IDENTIFIER tokens. */
      identifier?: IdentifierTokenData;
      /** Unit suffix when a NUMBER literal carries an inline unit (e.g. 'ms' in '280ms', 'dB' in '-24dB'). */
      unit?: string;
      /** Gap immediately before this anchor token ('start' at BOF). */
      leftGap?: TokenGapEdge;
      /** Gap immediately after this anchor token ('end' at EOF). */
      rightGap?: TokenGapEdge;
  }
  /**
   * Whether a token carries structure worth scanning — everything but the
   * whitespace and end-of-file padding a token walk almost always drops first.
   *
   * The `tokens.filter(t => t.type !== 'WHITESPACE' && t.type !== 'EOF')` this
   * replaces was written out at a dozen call sites; naming it makes a token scan
   * read as what it is and gives consumers of the kernel one definition of
   * "significant" to share.
   */
  export function isSignificantToken(token: Token): boolean;
  /** The significant tokens of a stream, in order. */
  export function significantTokens(tokens: readonly Token[]): Token[];
}

declare module "spw-release:2026.12.27/workbench/spw-seed/src/workspace-roots" {
  export interface WorkspaceRootDeclaration {
      sigil: string;
      relativePath: string;
  }
  export type WorkspaceRootManifestDiagnosticCode = 'parse_error' | 'missing_roots_frame' | 'unterminated_roots_frame' | 'empty_roots_frame' | 'invalid_root_declaration' | 'duplicate_root_sigil';
  export interface WorkspaceRootManifestDiagnostic {
      code: WorkspaceRootManifestDiagnosticCode;
      message: string;
      sigil?: string;
  }
  export interface WorkspaceRootManifestAnalysis {
      status: 'valid' | 'invalid';
      declarations: WorkspaceRootDeclaration[];
      diagnostics: WorkspaceRootManifestDiagnostic[];
  }
  /** Parse @root: ~"path" declarations from the first ^"roots" or ^["roots"] frame. */
  export function parseWorkspaceRootDeclarations(source: string): WorkspaceRootDeclaration[];
  /**
   * Analyze the contents of an existing workspace manifest.
   *
   * File absence belongs to the caller's I/O layer. Once a manifest exists, an
   * unusable roots frame is invalid and must not be silently reinterpreted as an
   * absent manifest. Duplicate sigils are invalid because root identity must be
   * deterministic across CLI, LSP, and editor clients.
   */
  export function analyzeWorkspaceRootManifest(source: string): WorkspaceRootManifestAnalysis;
}
