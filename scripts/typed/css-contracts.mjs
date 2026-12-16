import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { renderTemplate } from '../template.mjs';
import { collectTagAttributes, splitList, stripQueryHash, } from './site-contracts/helpers.mjs';
import { shouldIgnoreValidationPath, toPosixPath, } from './shared/build-topology.mjs';
import { collectCssBuildPlan } from './css-build.mjs';
import { BEHAVIOR_SCOPES, listBundleTargets, ROUTE_SCOPES, } from './css-manifest.mjs';
import { collectCssCustomProperties } from './style-property-contract.mjs';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const CSS_DIR = path.join(ROOT_DIR, 'public/css');
const STYLE_SOURCE_DIR = path.join(ROOT_DIR, 'src/styles');
const STYLE_MANIFEST = path.join(CSS_DIR, 'style.css');
const STYLE_CORE_MANIFEST = path.join(CSS_DIR, 'style-core.css');
const DEFERRED_STYLES_MODULE = path.join(ROOT_DIR, 'public/js/kernel/deferred-styles.js');
const PSEUDO_IN_LOGICAL_BASELINE = path.join(ROOT_DIR, 'scripts/css-pseudo-in-logical-baseline.json');
const EXPECTED_LAYER_ORDER = 'reset, tokens, shell, typography, grammar, components, systems, routes, handles, effects, ornament';
const ALLOWED_ROOT_CSS_FILES = new Set([
    'compose.css',
    'style-core.css',
    'style.css',
]);
const EXPECTED_LAYER_BY_CSS_DIR = new Map([
    ['reset', 'reset'],
    ['tokens', 'tokens'],
    ['shell', 'shell'],
    ['modes', 'shell'],
    ['typography', 'typography'],
    ['grammar', 'grammar'],
    ['components', 'components'],
    ['systems', 'systems'],
    ['routes', 'routes'],
    ['handles', 'handles'],
    ['effects', 'effects'],
    ['ornament', 'ornament'],
    // Deferred palettes: token overrides loaded on demand, never in core.
    ['themes', 'tokens'],
]);
const INTENTIONAL_STANDALONE_CSS = new Set([
    '/public/css/compose.css',
]);
function relativeRepoPath(absolutePath) {
    return toPosixPath(path.relative(ROOT_DIR, absolutePath));
}
function rootRelativeCssPath(absolutePath) {
    return `/${relativeRepoPath(absolutePath)}`;
}
function getCssTopLevelDir(rootRelativePath) {
    const parts = rootRelativePath.replace(/^\/+/, '').split('/');
    if (parts[0] !== 'public' || parts[1] !== 'css')
        return null;
    return parts[2]?.endsWith('.css') ? null : parts[2] || null;
}
function expectedLayerForCssPath(rootRelativePath) {
    const topLevelDir = getCssTopLevelDir(rootRelativePath);
    return topLevelDir ? EXPECTED_LAYER_BY_CSS_DIR.get(topLevelDir) || null : null;
}
async function walk(directoryPath, predicate, results = []) {
    const entries = await fs.readdir(directoryPath, { withFileTypes: true });
    for (const entry of entries) {
        const absolutePath = path.join(directoryPath, entry.name);
        const relativePath = relativeRepoPath(absolutePath);
        if (shouldIgnoreValidationPath(relativePath))
            continue;
        if (entry.isDirectory()) {
            await walk(absolutePath, predicate, results);
            continue;
        }
        if (entry.isFile() && predicate(absolutePath)) {
            results.push(absolutePath);
        }
    }
    return results;
}
async function collectCssFiles() {
    return (await walk(CSS_DIR, (absolutePath) => absolutePath.endsWith('.css'))).sort();
}
async function collectStyleSourceFiles() {
    try {
        return (await walk(STYLE_SOURCE_DIR, (absolutePath) => /\.(?:css|pcss|postcss|scss)$/i.test(absolutePath))).sort();
    }
    catch {
        return [];
    }
}
async function collectRouteFiles() {
    return (await walk(ROOT_DIR, (absolutePath) => path.basename(absolutePath) === 'index.html')).sort();
}
function parseStyleImports(source) {
    const imports = [];
    const importPattern = /@import\s+url\((['"]?)([^'")]+)\1\)\s*(?:layer\(([^)]+)\))?\s*;/g;
    for (const match of source.matchAll(importPattern)) {
        const [, , file, layer] = match;
        if (!file.startsWith('/public/css/'))
            continue;
        imports.push({
            file: stripQueryHash(file),
            layer: layer?.trim() || null,
        });
    }
    return imports;
}
/**
 * Discover deferred CSS from the runtime that actually requests it. Imported
 * pack members are followed recursively, so adding a sheet to flourish-pack
 * does not require copying that fact into a second registry here.
 */
async function collectDeferredRuntimeCss(errors) {
    const source = await fs.readFile(DEFERRED_STYLES_MODULE, 'utf8');
    const registrationPattern = /ensureDeferredStyles\(\s*['"]([^'"]+)['"]\s*,\s*['"](\/public\/css\/[^'"]+\.css)['"]\s*\)/g;
    const registrations = [...source.matchAll(registrationPattern)].map((match) => ({
        id: match[1],
        href: stripQueryHash(match[2]),
    }));
    const invocationCount = [...source.matchAll(/\bensureDeferredStyles\s*\(/g)].length - 1;
    if (!registrations.length) {
        errors.push('public/js/kernel/deferred-styles.js has no literal deferred stylesheet registrations.');
        return new Set();
    }
    if (registrations.length !== invocationCount) {
        errors.push('Every ensureDeferredStyles() call must use literal id and /public/css/*.css arguments '
            + 'so deferred ownership remains statically inspectable.');
    }
    const hrefById = new Map();
    const idByHref = new Map();
    for (const { id, href } of registrations) {
        const priorHref = hrefById.get(id);
        if (priorHref && priorHref !== href) {
            errors.push(`Deferred stylesheet id ${id} maps to both ${priorHref} and ${href}.`);
        }
        const priorId = idByHref.get(href);
        if (priorId && priorId !== id) {
            errors.push(`Deferred stylesheet ${href} is registered as both ${priorId} and ${id}.`);
        }
        hrefById.set(id, href);
        idByHref.set(href, id);
    }
    const directlyRegistered = new Set(registrations.map(({ href }) => href));
    const discovered = new Set();
    const pending = registrations.map(({ href }) => href);
    while (pending.length) {
        const href = pending.pop();
        if (!href || discovered.has(href))
            continue;
        discovered.add(href);
        try {
            const cssSource = await fs.readFile(path.join(ROOT_DIR, href.replace(/^\/+/, '')), 'utf8');
            const deferredImports = parseStyleImports(cssSource);
            if (directlyRegistered.has(href)) {
                const expectedLayer = expectedLayerForCssPath(href);
                const layerOrder = `@layer ${EXPECTED_LAYER_ORDER};`;
                if (!cssSource.includes(layerOrder)) {
                    errors.push(`${href} is directly deferred but does not restate the canonical cascade layer order.`);
                }
                const ownerBlockPattern = expectedLayer
                    ? new RegExp(`@layer\\s+${expectedLayer}\\s*\\{`)
                    : null;
                const nonImportResidue = cssSource
                    .replace(/\/\*[\s\S]*?\*\//g, '')
                    .replace(/@layer\s+[^;{]+;/g, '')
                    .replace(/@import\s+url\((['"]?)[^'")]+\1\)\s*(?:layer\([^)]+\))?\s*;/g, '')
                    .trim();
                if (!expectedLayer) {
                    errors.push(`${href} is directly deferred from an unknown CSS ownership directory.`);
                }
                else if (nonImportResidue && !ownerBlockPattern?.test(cssSource)) {
                    errors.push(`${href} is directly deferred and must contain its rules in @layer ${expectedLayer}.`);
                }
            }
            for (const imported of deferredImports) {
                const expectedLayer = expectedLayerForCssPath(imported.file);
                if (!imported.layer) {
                    errors.push(`${imported.file} is imported by deferred stylesheet ${href} without an explicit cascade layer.`);
                }
                else if (!expectedLayer) {
                    errors.push(`${imported.file} is imported by deferred stylesheet ${href} from an unknown ownership directory.`);
                }
                else if (imported.layer !== expectedLayer) {
                    errors.push(`${imported.file} lives under public/css/${getCssTopLevelDir(imported.file)}/ and must be imported `
                        + `by deferred stylesheet ${href} in layer(${expectedLayer}), not layer(${imported.layer}).`);
                }
                if (!discovered.has(imported.file))
                    pending.push(imported.file);
            }
        }
        catch {
            errors.push(`${href} is registered for deferred runtime delivery but does not exist.`);
        }
    }
    return discovered;
}
async function collectLinkedStylesheets() {
    const stylesheets = new Set();
    const routeFiles = await collectRouteFiles();
    for (const routeFile of routeFiles) {
        const source = await fs.readFile(routeFile, 'utf8');
        const { output: html } = await renderTemplate(source, { sourceLabel: relativeRepoPath(routeFile) });
        const linkTags = collectTagAttributes(html, 'link');
        for (const attrs of linkTags) {
            if (!attrs.href || !splitList(attrs.rel).includes('stylesheet'))
                continue;
            const href = stripQueryHash(attrs.href);
            if (href.startsWith('/public/css/'))
                stylesheets.add(href);
        }
    }
    return [...stylesheets].sort();
}
function isGeneratedBundlePath(rootPath) {
    return rootPath.startsWith('/public/css/bundles/');
}
function hasInstructionHeader(source, filename) {
    if (filename === 'style-core.css')
        return source.startsWith('@layer ');
    if (filename === 'style.css')
        return source.trimStart().startsWith('/*');
    const firstChunk = source.slice(0, 900);
    return firstChunk.trimStart().startsWith('/*') && (firstChunk.includes(filename)
        || /\bPurpose\b|Direction|Design goals|Surface purpose|Visual mixer|Route-scoped|CSS for\b/.test(firstChunk));
}
function hasTopFileContract(source) {
    if (source.startsWith('@layer '))
        return true;
    const firstChunk = source.slice(0, 1200);
    return firstChunk.trimStart().startsWith('/*');
}
function isCompatibilityWrapper(source, filename) {
    const trimmed = source.trim();
    const wrapperPattern = new RegExp(`^@import\\s+url\\('/public/css/[a-z0-9_-]+/${filename.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'\\);$`);
    return wrapperPattern.test(trimmed);
}
function referencesSemanticCss(source) {
    return /\bdata-spw-|--spw-|--component-|--grammar-|--handle-|--shell-|--material-|--ornament-/.test(source);
}
function findSelectorAtRuleJoins(source) {
    const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
    const lines = withoutComments.split('\n');
    const invalidLines = [];
    for (let index = 0; index < lines.length - 1; index += 1) {
        if (!lines[index].trimEnd().endsWith(','))
            continue;
        if (!/^\s*@(media|supports|container|layer|scope)\b/.test(lines[index + 1]))
            continue;
        invalidLines.push(index + 1);
    }
    return invalidLines;
}
/**
 * Root-state branches written as `:where(html[...])` carry zero specificity, so
 * a bare `:root` rule for the same custom property in the same file always beats
 * them no matter the source order. The branch then looks authored but never
 * applies. Report those so a settings posture cannot go quietly dead again.
 */
function splitTopLevel(selector) {
    const parts = [];
    let depth = 0;
    let buffer = '';
    for (const character of selector) {
        if (character === '(' || character === '[')
            depth += 1;
        else if (character === ')' || character === ']')
            depth -= 1;
        else if (character === ',' && depth === 0) {
            parts.push(buffer.trim());
            buffer = '';
            continue;
        }
        buffer += character;
    }
    if (buffer.trim())
        parts.push(buffer.trim());
    return parts;
}
function unwrapOuterWhere(selector) {
    const trimmed = selector.trim();
    if (!trimmed.startsWith(':where(') || !trimmed.endsWith(')'))
        return null;
    let depth = 0;
    for (let index = 0; index < trimmed.length; index += 1) {
        if (trimmed[index] === '(')
            depth += 1;
        else if (trimmed[index] === ')') {
            depth -= 1;
            if (depth === 0 && index !== trimmed.length - 1)
                return null;
        }
    }
    return trimmed.slice(':where('.length, -1).trim();
}
function subjectIsRootElement(selector) {
    const inner = unwrapOuterWhere(selector);
    if (inner !== null)
        return subjectIsRootElement(inner);
    return splitTopLevel(selector).some((part) => {
        const partInner = unwrapOuterWhere(part);
        if (partInner !== null)
            return subjectIsRootElement(partInner);
        const compounds = part.split(/\s*[>+~]\s*|\s+/).filter(Boolean);
        return /^(:root|html)(\[|:|\.|$)/.test(compounds[compounds.length - 1] ?? '');
    });
}
function hasZeroSpecificity(selector) {
    let stripped = selector;
    let previous = '';
    while (stripped !== previous) {
        previous = stripped;
        stripped = stripped.replace(/:where\(([^()]*)\)/g, '');
    }
    if (/[#.[\]]/.test(stripped))
        return false;
    if (/:(?!:)(?!where)[\w-]/.test(stripped))
        return false;
    return !/[a-zA-Z]/.test(stripped.replace(/[\s,>+~()]/g, ''));
}
const ROOT_BASE_SELECTOR = /^(:root|html|:root\s*,\s*html|html\s*,\s*:root)$/;
function findDeadRootStateRules(source) {
    const masked = source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
    const rules = [];
    const rulePattern = /([^{}@][^{}]*)\{([^{}]*)\}/g;
    let match;
    while ((match = rulePattern.exec(masked)) !== null) {
        const selector = match[1].trim();
        if (!selector || selector.startsWith('@'))
            continue;
        const properties = [...match[2].matchAll(/(--[\w-]+)\s*:/g)].map((entry) => entry[1]);
        if (!properties.length)
            continue;
        rules.push({
            selector,
            properties,
            line: masked.slice(0, match.index).split('\n').length,
        });
    }
    const baseProperties = new Set();
    for (const rule of rules) {
        if (!ROOT_BASE_SELECTOR.test(rule.selector.replace(/\s+/g, ' ')))
            continue;
        for (const property of rule.properties)
            baseProperties.add(property);
    }
    const dead = [];
    for (const rule of rules) {
        if (ROOT_BASE_SELECTOR.test(rule.selector.replace(/\s+/g, ' ')))
            continue;
        if (!hasZeroSpecificity(rule.selector) || !subjectIsRootElement(rule.selector))
            continue;
        for (const property of rule.properties) {
            if (!baseProperties.has(property))
                continue;
            dead.push({
                line: rule.line,
                selector: rule.selector.replace(/\s+/g, ' ').slice(0, 72),
                property,
            });
        }
    }
    return dead;
}
/* A pseudo-element cannot be an argument of a logical pseudo-class.
   :is() and :where() take forgiving lists, so `:where(.a::before)` quietly
   drops that argument and styles nothing, while `:where(.a)::before` works.
   :not() and :has() are unforgiving, so there the whole rule is thrown away,
   including its live branches. */
const LOGICAL_PSEUDO_CLASS = /:(where|is|not|has|matches|-webkit-any)\(/g;
const PSEUDO_ELEMENT = /::[a-z-]+|:(?:before|after|first-line|first-letter)(?![\w-])/;
function closingParen(text, open) {
    let depth = 0;
    for (let index = open; index < text.length; index += 1) {
        if (text[index] === '(')
            depth += 1;
        else if (text[index] === ')') {
            depth -= 1;
            if (depth === 0)
                return index;
        }
    }
    return text.length;
}
export function findPseudoElementsInLogicalPseudo(source) {
    const masked = source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
    const found = [];
    const rulePattern = /([^{}@;][^{}@;]*)\{/g;
    let match;
    while ((match = rulePattern.exec(masked)) !== null) {
        const selector = match[1].trim();
        if (!selector.includes(':'))
            continue;
        let hit = false;
        let voidsRule = false;
        for (const logical of selector.matchAll(LOGICAL_PSEUDO_CLASS)) {
            const open = (logical.index ?? 0) + logical[0].length - 1;
            const argument = selector.slice(open + 1, closingParen(selector, open)).replace(/\[[^\]]*\]/g, '');
            if (!PSEUDO_ELEMENT.test(argument))
                continue;
            hit = true;
            if (logical[1] === 'not' || logical[1] === 'has')
                voidsRule = true;
        }
        if (!hit)
            continue;
        const leading = match[1].length - match[1].trimStart().length;
        found.push({
            line: masked.slice(0, match.index + leading).split('\n').length,
            selector: selector.replace(/\s+/g, ' ').slice(0, 72),
            voidsRule,
        });
    }
    return found;
}
async function readPseudoInLogicalBaseline() {
    try {
        const parsed = JSON.parse(await fs.readFile(PSEUDO_IN_LOGICAL_BASELINE, 'utf8'));
        return parsed?.files ?? {};
    }
    catch {
        return {};
    }
}
export async function collectCssContractReport() {
    const errors = [];
    const warnings = [];
    const pseudoInLogicalByFile = new Map();
    const cssFiles = await collectCssFiles();
    const cssCustomProperties = await collectCssCustomProperties();
    const sourceFiles = await collectStyleSourceFiles();
    const buildPlan = await collectCssBuildPlan();
    const styleSource = await fs.readFile(STYLE_MANIFEST, 'utf8');
    const coreSource = await fs.readFile(STYLE_CORE_MANIFEST, 'utf8');
    const imports = [
        ...parseStyleImports(styleSource),
        ...parseStyleImports(coreSource),
    ];
    const linkedStylesheets = await collectLinkedStylesheets();
    const deferredRuntimeCss = await collectDeferredRuntimeCss(errors);
    if (!styleSource.includes("/public/css/style-core.css")) {
        errors.push('public/css/style.css must import /public/css/style-core.css.');
    }
    const manifestLayerMatch = coreSource.match(/^@layer\s+([^;]+);/);
    if (!manifestLayerMatch) {
        errors.push('public/css/style-core.css must begin with an explicit @layer manifest.');
    }
    else if (manifestLayerMatch[1].replace(/\s+/g, ' ').trim() !== EXPECTED_LAYER_ORDER) {
        errors.push('public/css/style-core.css layer order drifted from the CSS instruction contract.');
    }
    const importedFiles = new Set(imports.map((item) => item.file));
    const linkedFiles = new Set(linkedStylesheets);
    const knownReferences = new Set([...importedFiles, ...linkedFiles]);
    knownReferences.add('/public/css/style.css');
    knownReferences.add('/public/css/style-core.css');
    for (const href of deferredRuntimeCss) {
        knownReferences.add(href);
    }
    for (const target of listBundleTargets()) {
        knownReferences.add(target.href);
    }
    for (const item of imports) {
        if (!item.layer && item.file !== '/public/css/style-core.css') {
            errors.push(`${item.file} is imported without an explicit cascade layer.`);
        }
        if (item.file === '/public/css/style-core.css')
            continue;
        const expectedLayer = expectedLayerForCssPath(item.file);
        if (!expectedLayer) {
            errors.push(`${item.file} is imported from an unknown public/css ownership directory.`);
        }
        else if (item.layer && item.layer !== expectedLayer) {
            errors.push(`${item.file} lives under public/css/${getCssTopLevelDir(item.file)}/ and must be imported in layer(${expectedLayer}), not layer(${item.layer}).`);
        }
        try {
            await fs.access(path.join(ROOT_DIR, item.file.replace(/^\/+/, '')));
        }
        catch {
            errors.push(`${item.file} is imported by the style manifest but does not exist.`);
        }
    }
    for (const href of deferredRuntimeCss) {
        if (importedFiles.has(href)) {
            errors.push(`${href} is both deferred by the runtime and imported by style.css/style-core.css.`);
        }
    }
    const scopedRouteAndBehaviorFiles = new Set();
    for (const files of [...Object.values(ROUTE_SCOPES), ...Object.values(BEHAVIOR_SCOPES)]) {
        for (const file of files) {
            scopedRouteAndBehaviorFiles.add(file);
            // A scope listing is delivery: css-build concatenates these into the
            // route/behavior bundle. Omitting style.css is the happy path for
            // route-owned CSS (payment-card, profile-card). Do not demand a core import.
            knownReferences.add(file);
            try {
                await fs.access(path.join(ROOT_DIR, file.replace(/^\/+/, '')));
            }
            catch {
                errors.push(`${file} is listed in the CSS scope manifest but does not exist.`);
            }
        }
    }
    // Non-core style.css imports must live in ROUTE_SCOPES or BEHAVIOR_SCOPES so scoped delivery can own them.
    const styleOnlyImports = parseStyleImports(styleSource)
        .map((item) => item.file)
        .filter((file) => file !== '/public/css/style-core.css' && !/^https?:\/\//i.test(file));
    for (const file of styleOnlyImports) {
        if (!scopedRouteAndBehaviorFiles.has(file)) {
            errors.push(`${file} is imported by style.css but not assigned to ROUTE_SCOPES or BEHAVIOR_SCOPES `
                + '(scoped payload cannot attach it to a surface/feature).');
        }
    }
    for (const target of listBundleTargets()) {
        try {
            await fs.access(path.join(ROOT_DIR, target.href.replace(/^\/+/, '')));
        }
        catch {
            errors.push(`${target.href} is declared in the CSS scope manifest but has not been generated (run npm run build:css).`);
        }
    }
    for (const href of linkedStylesheets) {
        try {
            await fs.access(path.join(ROOT_DIR, href.replace(/^\/+/, '')));
        }
        catch {
            errors.push(`${href} is linked by a route but does not exist.`);
        }
    }
    for (const entry of buildPlan) {
        if (!knownReferences.has(`/${entry.output}`) && !deferredRuntimeCss.has(`/${entry.output}`)) {
            errors.push(`${entry.source} generates ${entry.output}, but that output is not imported or linked.`);
        }
    }
    for (const absolutePath of cssFiles) {
        const relativePath = relativeRepoPath(absolutePath);
        const rootPath = rootRelativeCssPath(absolutePath);
        const filename = path.basename(absolutePath);
        const topLevelDir = getCssTopLevelDir(rootPath);
        const source = await fs.readFile(absolutePath, 'utf8');
        const compatibilityWrapper = isCompatibilityWrapper(source, filename);
        if (!topLevelDir && !ALLOWED_ROOT_CSS_FILES.has(filename)) {
            errors.push(`${relativePath} is a root-level CSS file; keep root CSS limited to style.css, style-core.css, and compose.css.`);
        }
        else if (topLevelDir === 'bundles') {
            // Generated scoped bundles; validated via listBundleTargets().
        }
        else if (topLevelDir && !EXPECTED_LAYER_BY_CSS_DIR.has(topLevelDir)) {
            errors.push(`${relativePath} lives in unknown CSS ownership directory public/css/${topLevelDir}/.`);
        }
        if (!compatibilityWrapper && !isGeneratedBundlePath(rootPath) && !hasInstructionHeader(source, filename)) {
            errors.push(`${relativePath} needs an instructional header naming its file and scope.`);
        }
        if (!compatibilityWrapper && referencesSemanticCss(source) && !hasTopFileContract(source)) {
            warnings.push(`${relativePath} uses semantic CSS hooks without an obvious top-of-file contract.`);
        }
        if (!compatibilityWrapper && !isGeneratedBundlePath(rootPath)) {
            for (const line of findSelectorAtRuleJoins(source)) {
                errors.push(`${relativePath}:${line} ends a selector with a comma immediately before a conditional at-rule.`);
            }
        }
        if (!compatibilityWrapper && !isGeneratedBundlePath(rootPath)) {
            for (const dead of findDeadRootStateRules(source)) {
                errors.push(`${relativePath}:${dead.line} sets ${dead.property} from a zero-specificity `
                    + `\`${dead.selector}\`, which the same file's :root base always wins; drop the :where() wrapper on the root branch.`);
            }
        }
        if (!compatibilityWrapper && !isGeneratedBundlePath(rootPath)) {
            const sites = findPseudoElementsInLogicalPseudo(source);
            for (const site of sites.filter((entry) => entry.voidsRule)) {
                errors.push(`${relativePath}:${site.line} puts a pseudo-element inside :not()/:has() in \`${site.selector}\`, `
                    + 'which throws the whole rule away; move the pseudo-element after the parenthesis.');
            }
            if (sites.length)
                pseudoInLogicalByFile.set(relativePath, sites);
        }
        if (!compatibilityWrapper
            && !isGeneratedBundlePath(rootPath)
            && !knownReferences.has(rootPath)
            && !INTENTIONAL_STANDALONE_CSS.has(rootPath)) {
            warnings.push(`${relativePath} is not imported by the style manifest, a scope bundle, or a rendered route.`);
        }
    }
    /* Held per file: each held site is a decoration that never shipped or a
       reset that never ran, and making one live is a change to look at in a
       browser. A file may only lose sites. */
    const pseudoInLogicalHeld = await readPseudoInLogicalBaseline();
    let pseudoInLogicalTotal = 0;
    for (const [file, sites] of pseudoInLogicalByFile) {
        pseudoInLogicalTotal += sites.length;
        const held = pseudoInLogicalHeld[file] ?? 0;
        if (sites.length <= held)
            continue;
        errors.push(`${file} has ${sites.length} selector${sites.length === 1 ? '' : 's'} with a pseudo-element inside :where()/:is() (${held} held); `
            + `such a branch never matches, so write :where(.a)::before rather than :where(.a::before). Sites: `
            + sites.map((site) => `${site.line} \`${site.selector}\``).join('; '));
    }
    const pseudoInLogicalShrunk = Object.entries(pseudoInLogicalHeld)
        .filter(([file, held]) => (pseudoInLogicalByFile.get(file)?.length ?? 0) < held)
        .map(([file]) => file);
    if (pseudoInLogicalShrunk.length) {
        warnings.push(`${pseudoInLogicalShrunk.join(', ')} held fewer pseudo-elements inside :where()/:is() than `
            + 'scripts/css-pseudo-in-logical-baseline.json records; lower those counts.');
    }
    for (const absolutePath of sourceFiles) {
        const relativePath = relativeRepoPath(absolutePath);
        const extension = path.extname(absolutePath);
        if (extension === '.scss') {
            warnings.push(`${relativePath} is planned source only; Sass is not wired into build:css yet.`);
        }
    }
    return {
        cssCustomProperties,
        cssFiles: cssFiles.map(relativeRepoPath),
        pseudoInLogicalTotal,
        errors,
        imports,
        linkedStylesheets,
        sourceFiles: sourceFiles.map(relativeRepoPath),
        warnings,
    };
}
export async function main() {
    const report = await collectCssContractReport();
    console.log(`[css] files=${report.cssFiles.length} imports=${report.imports.length} routeStylesheets=${report.linkedStylesheets.length} customProperties=${report.cssCustomProperties.length} sources=${report.sourceFiles.length} pseudoInLogicalHeld=${report.pseudoInLogicalTotal}`);
    if (report.warnings.length) {
        console.log(`[css] warnings=${report.warnings.length}`);
        for (const warning of report.warnings.slice(0, 12)) {
            console.log(`  warn: ${warning}`);
        }
        if (report.warnings.length > 12) {
            console.log(`  ... ${report.warnings.length - 12} more warnings`);
        }
    }
    if (report.errors.length) {
        console.log(`[css] errors=${report.errors.length}`);
        for (const error of report.errors.slice(0, 12)) {
            console.log(`  error: ${error}`);
        }
        if (report.errors.length > 12) {
            console.log(`  ... ${report.errors.length - 12} more errors`);
        }
        process.exit(1);
    }
    console.log('[css] passed');
}
