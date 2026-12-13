// Run with node --import ./.spw/_workbench/node_modules/tsx/dist/loader.mjs scripts/spw-prepositions.mjs [verb noun]
// Read source as data. Never evaluate an operator to find out where it binds.
import assert from 'node:assert/strict'
import {
  ACT_MARKS, normalizeToONF, parse, pivotsOf, projectONFForValue, walkAST,
} from '../.spw/_workbench/packages/spw-seed/src/index.ts'

function inspect(source, ending = '\n') {
  const result = parse(source + ending)
  assert.ok(result.success && !result.errors.length, source)
  const operations = []
  const modifiers = []
  walkAST(result.ast, node => {
    if (node.type === 'ModifierChain') {
      modifiers.push(source.slice(node.span.start.offset, node.span.end.offset))
    }
    if (node.type === 'Operation') {
      operations.push(node.operator.value + (node.position === 'postfix' ? '←' : '→'))
    }
  })
  const form = normalizeToONF(result.ast)
  const { receipt } = projectONFForValue(form)
  const children = form.args.map(arg => arg.frames.reg)
  return {
    source,
    operations: operations.join(' ') || '—',
    modifiers: modifiers.join(', ') || '—',
    structure: form.frames.reg + (children.length ? '(' + children.join(', ') + ')' : ''),
    omissions: receipt.omissions.length,
  }
}

const [verb = 'hear', noun = 'rain'] = process.argv.slice(2)
for (const word of [verb, noun]) {
  assert.ok(/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(word) && inspect(word).structure === 'id',
    'Choose two simple identifiers, for example remember tide')
}

console.log('← postfix, → unmarked operation, — no operation. Each line ends in a newline.')
console.log('Columns use M for the mark in M' + verb + ', ' + verb + 'M, ' + verb + 'M' + noun + ', ' + verb + ' M ' + noun)
console.table([...ACT_MARKS, '<>'].map(mark => {
  const row = { mark }
  const variants = {
    leading: mark + verb,
    trailing: verb + mark,
    tight: verb + mark + noun,
    spaced: verb + ' ' + mark + ' ' + noun,
  }
  for (const [position, source] of Object.entries(variants)) {
    const { operations, structure, modifiers } = inspect(source)
    row[position] = operations + ' ' + structure + (modifiers === '—' ? '' : ' + modifier')
  }
  return row
}))

const head = '?' + verb + '{' + noun + '}'
const pivots = pivotsOf(head).filter(p => p.status === 'read')
const forms = new Set([head, ...pivots.map(p => p.line), verb + '{' + noun + '}?', '?{' + verb + '{' + noun + '}}'])
for (const wall of ['()', '[]', '{}', '<>']) {
  const slot = wall[0] + noun + wall[1]
  forms.add(slot + verb)
  forms.add(verb + slot)
}
console.log('One pair of words, moved through the parser. Omissions count structures skipped by value projection.')
console.table([...forms].map(source => inspect(source)))

console.log('Does ending the line change the trailing hash?')
console.table(['', '\n'].map(end => ({ ...inspect(verb + '#', end), ending: end ? 'newline' : 'EOF' })))
console.log('What does the wrapper contribute?')
const examples = [verb + '.', verb + '@' + noun, head, verb + '?{' + noun + '}', verb + '{' + noun + '}?']
console.table(examples.flatMap(source => [inspect(source), inspect('expression = ' + source)]))

// Minimal pairs at the current pin. A new reading deserves another look.
assert.equal(inspect('hear.').operations, '.←')
assert.equal(inspect('expression = hear.').modifiers, '= hear')
assert.equal(inspect('hear#', '').operations, '#←')
assert.equal(inspect('hear#').operations, '—')
assert.equal(inspect('hear.rain').structure, 'id')
assert.equal(inspect('hear@rain').structure, 'sequence(id, ref)')
assert.equal(inspect('?hear{rain}').structure, 'probe(around)')
assert.equal(inspect('hear?{rain}').structure, 'sequence(id, probe)')
assert.equal(inspect('hear{rain}?').structure, 'probe(id, around)')
assert.equal(inspect('hear{rain}').omissions, 1)
assert.equal(inspect('?{hear{rain}}').omissions, 1)
