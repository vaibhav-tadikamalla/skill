// Reads one source file and returns the facts it states about itself: definitions, imports, searchable words.
import { Parser, Language, type Node } from 'web-tree-sitter'
import { existsSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export type Lang = 'javascript' | 'typescript' | 'tsx' | 'python'
export interface Def {
  name: string; kind: string; parent: string; line: number; end: number; sig: string; doc: string; body: string
}
/** `imported` is the name in the other module: a name, 'default', or '*' for the whole module. */
export interface Import { local: string; imported: string; module: string; line: number; reexport: boolean }
export interface Facts { defs: Def[]; imports: Import[] }

const EXT: Record<string, Lang> = {
  '.ts': 'typescript', '.mts': 'typescript', '.cts': 'typescript', '.tsx': 'tsx',
  '.js': 'javascript', '.jsx': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript', '.py': 'python',
}
export const langOf = (path: string): Lang | undefined => EXT[extname(path)]

const here = fileURLToPath(new URL('.', import.meta.url))
const wasm = (file: string, pkg: string) => {
  const built = join(here, file)
  return existsSync(built) ? built : join(here, '../../node_modules', pkg, file)
}
let ready: Promise<void> | undefined
const parsers = new Map<Lang, Parser>()
async function parserFor(lang: Lang): Promise<Parser> {
  ready ??= Parser.init({ locateFile: () => wasm('tree-sitter.wasm', 'web-tree-sitter') })
  await ready
  let p = parsers.get(lang)
  if (!p) {
    p = new Parser()
    p.setLanguage(await Language.load(wasm(`tree-sitter-${lang}.wasm`, 'tree-sitter-wasms/out')))
    parsers.set(lang, p)
  }
  return p
}

const oneLine = (s: string, max: number) => {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length > max ? t.slice(0, max - 1) + '…' : t
}
const unquote = (s: string) => s.replace(/^['"`]|['"`]$/g, '')

export async function extract(path: string, text: string): Promise<Facts> {
  const lang = langOf(path)
  if (!lang) return { defs: [], imports: [] }
  const tree = (await parserFor(lang)).parse(text)
  if (!tree) return { defs: [], imports: [] }
  try {
    return lang === 'python' ? python(tree.rootNode, text) : script(tree.rootNode, text)
  } finally { tree.delete() }
}

function python(root: Node, text: string): Facts {
  const defs: Def[] = [], imports: Import[] = []
  const block = (node: Node, parent: string, inFunction: boolean) => {
    for (const n of node.namedChildren) if (n) statement(n, parent, inFunction)
  }
  const statement = (n: Node, parent: string, inFunction: boolean) => {
    switch (n.type) {
      case 'decorated_definition': {
        const d = n.childForFieldName('definition')
        if (d) define(d, parent, n)
        return
      }
      case 'class_definition': case 'function_definition': return define(n, parent, n)
      case 'import_statement': case 'import_from_statement': return void pyImport(n, imports)
      case 'expression_statement': {
        const a = n.namedChildren[0]
        const left = a?.type === 'assignment' ? a.childForFieldName('left') : null
        if (!inFunction && left?.type === 'identifier')
          defs.push(make(left.text, parent ? 'attribute' : 'variable', parent, n, oneLine(n.text, 100), '', n.text))
        return
      }
      case 'if_statement': case 'try_statement': case 'with_statement': case 'else_clause': case 'elif_clause':
      case 'except_clause': case 'finally_clause': case 'block': case 'for_statement': case 'while_statement':
        return block(n, parent, inFunction)
    }
  }
  const define = (n: Node, parent: string, outer: Node) => {
    const name = n.childForFieldName('name')?.text, body = n.childForFieldName('body')
    if (!name || !body) return
    const cls = n.type === 'class_definition'
    const first = body.namedChildren[0]
    const doc = first?.type === 'expression_statement' && first.namedChildren[0]?.type === 'string' ? first.text : ''
    const sig = oneLine(text.slice(n.startIndex, body.startIndex).replace(/:\s*(#.*)?$/, ''), 140)
    defs.push(make(name, cls ? 'class' : parent ? 'method' : 'function', parent, outer, sig, doc, cls ? doc : n.text))
    block(body, parent ? `${parent}.${name}` : name, !cls)
  }
  block(root, '', false)
  return { defs, imports }
}

function pyImport(n: Node, out: Import[]) {
  const line = n.startPosition.row + 1
  if (n.type === 'import_statement') {
    for (const c of n.namedChildren) {
      if (c?.type === 'dotted_name') out.push({ local: c.text, imported: '*', module: c.text, line, reexport: true })
      if (c?.type === 'aliased_import') {
        const m = c.childForFieldName('name')!.text
        out.push({ local: c.childForFieldName('alias')!.text, imported: '*', module: m, line, reexport: true })
      }
    }
    return
  }
  const mod = n.childForFieldName('module_name')
  if (!mod) return
  for (const c of n.namedChildren) {
    if (!c || c.id === mod.id) continue
    if (c.type === 'wildcard_import') out.push({ local: '*', imported: '*', module: mod.text, line, reexport: true })
    if (c.type === 'dotted_name') out.push({ local: c.text, imported: c.text, module: mod.text, line, reexport: true })
    if (c.type === 'aliased_import') out.push({
      local: c.childForFieldName('alias')!.text, imported: c.childForFieldName('name')!.text, module: mod.text, line, reexport: true,
    })
  }
}

const make = (name: string, kind: string, parent: string, n: Node, sig: string, doc: string, body: string): Def => ({
  name, kind, parent, line: n.startPosition.row + 1, end: n.endPosition.row + 1, sig, doc: oneLine(doc, 400), body: body.slice(0, 6000),
})

const JS_KIND: Record<string, string> = {
  function_declaration: 'function', generator_function_declaration: 'function', class_declaration: 'class',
  abstract_class_declaration: 'class', interface_declaration: 'interface', type_alias_declaration: 'type',
  enum_declaration: 'enum', method_definition: 'method', public_field_definition: 'field', field_definition: 'field',
  property_signature: 'field', method_signature: 'method', abstract_method_signature: 'method',
  function_signature: 'function', internal_module: 'namespace',
}
const FUNCTION_VALUE = new Set(['arrow_function', 'function_expression', 'function', 'generator_function', 'class'])

function script(root: Node, text: string): Facts {
  const defs: Def[] = [], imports: Import[] = []
  const comment = (n: Node) => { const p = n.previousNamedSibling; return p?.type === 'comment' ? p.text : '' }
  const sigOf = (n: Node, body: Node | null) => oneLine(text.slice(n.startIndex, body ? body.startIndex : n.endIndex).replace(/=>\s*$/, ''), 140)

  const visit = (n: Node, parent: string, depth: number, outer: Node) => {
    const kind = JS_KIND[n.type]
    if (kind) {
      const name = n.childForFieldName('name') ?? n.childForFieldName('property')
      const body = n.childForFieldName('body')
      const value = n.childForFieldName('value')
      if (!name) return
      const nm = unquote(name.text), big = kind === 'class' || kind === 'interface' || kind === 'namespace'
      const doc = comment(outer)
      defs.push(make(nm, kind, parent, outer, sigOf(outer, body), doc, big ? doc : n.text))
      const inner = body ?? value
      if (inner) children(inner, parent ? `${parent}.${nm}` : nm, big ? depth : depth + 1)
      return
    }
    switch (n.type) {
      case 'import_statement': return jsImport(n, imports)
      case 'export_statement': {
        const src = n.childForFieldName('source')
        if (src) return jsReexport(n, unquote(src.text), imports)
        const d = n.childForFieldName('declaration')
        if (d) return visit(d, parent, depth, n)
        for (const c of n.namedChildren) if (c?.type === 'export_clause') for (const s of c.namedChildren) {
          const a = s?.childForFieldName('alias')
          if (s && a) imports.push({ local: a.text, imported: s.childForFieldName('name')!.text, module: '.', line: s.startPosition.row + 1, reexport: true })
        }
        const v = n.childForFieldName('value')
        if (v) {
          if (v.type === 'identifier') imports.push({ local: 'default', imported: v.text, module: '.', line: n.startPosition.row + 1, reexport: true })
          else { defs.push(make('default', 'export', parent, n, sigOf(n, v.childForFieldName('body')), comment(n), n.text)); children(v, 'default', depth + 1) }
        }
        return
      }
      case 'lexical_declaration': case 'variable_declaration':
        for (const c of n.namedChildren) if (c?.type === 'variable_declarator') {
          const name = c.childForFieldName('name'), value = c.childForFieldName('value')
          if (!name) continue
          const req = value && /^require\(\s*(['"][^'"]+['"])\s*\)/.exec(value.text.slice(0, 200))
          if (req) {
            const module = unquote(req[1]!), line = c.startPosition.row + 1
            if (name.type === 'identifier') imports.push({ local: name.text, imported: '*', module, line, reexport: false })
            else for (const p of name.namedChildren) if (p) {
              const k = p.childForFieldName('key')?.text ?? p.text, v = p.childForFieldName('value')?.text ?? p.text
              imports.push({ local: v, imported: k, module, line, reexport: false })
            }
            continue
          }
          const fn = !!value && FUNCTION_VALUE.has(value.type)
          if (name.type === 'identifier' && (fn || depth === 0)) {
            const own = n.namedChildCount === 1 ? outer : c
            defs.push(make(name.text, fn ? 'function' : 'variable', parent, own, sigOf(own, value?.childForFieldName('body') ?? null), comment(outer), c.text))
          }
          if (value) children(value, name.type === 'identifier' ? (parent ? `${parent}.${name.text}` : name.text) : parent, fn ? depth + 1 : depth)
        }
        return
      case 'pair': {
        const key = n.childForFieldName('key'), value = n.childForFieldName('value')
        if (!key || !value) return
        const nm = unquote(key.text)
        if (FUNCTION_VALUE.has(value.type)) defs.push(make(nm, 'method', parent, n, sigOf(n, value.childForFieldName('body')), comment(n), n.text))
        return children(value, parent ? `${parent}.${nm}` : nm, depth + 1)
      }
    }
    children(n, parent, depth)
  }
  const children = (n: Node, parent: string, depth: number) => {
    if (depth > 4) return
    for (const c of n.namedChildren) if (c && c.namedChildCount > 0) visit(c, parent, depth, c)
  }
  children(root, '', 0)
  return { defs, imports }
}

function jsImport(n: Node, out: Import[]) {
  const src = n.childForFieldName('source')
  const clause = n.namedChildren.find(c => c?.type === 'import_clause')
  if (!src || !clause) return
  const module = unquote(src.text), line = n.startPosition.row + 1
  for (const c of clause.namedChildren) {
    if (c?.type === 'identifier') out.push({ local: c.text, imported: 'default', module, line, reexport: false })
    if (c?.type === 'namespace_import') out.push({ local: c.namedChildren[0]!.text, imported: '*', module, line, reexport: false })
    if (c?.type === 'named_imports') for (const s of c.namedChildren) if (s?.type === 'import_specifier') {
      const name = s.childForFieldName('name')!.text
      out.push({ local: s.childForFieldName('alias')?.text ?? name, imported: name, module, line: s.startPosition.row + 1, reexport: false })
    }
  }
}

function jsReexport(n: Node, module: string, out: Import[]) {
  const line = n.startPosition.row + 1
  const clause = n.namedChildren.find(c => c?.type === 'export_clause')
  const ns = n.namedChildren.find(c => c?.type === 'namespace_export')
  if (clause) for (const s of clause.namedChildren) {
    const name = s?.childForFieldName('name')?.text
    if (s && name) out.push({ local: s.childForFieldName('alias')?.text ?? name, imported: name, module, line: s.startPosition.row + 1, reexport: true })
  } else if (ns) out.push({ local: ns.namedChildren[0]!.text, imported: '*', module, line, reexport: true })
  else out.push({ local: '*', imported: '*', module, line, reexport: true })
}
