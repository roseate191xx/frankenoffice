// Gives the upstream source its own name and artwork before it is compiled.
// GenOffice's code is Apache-2.0, but its name and logo are trademarks the
// licence does not cover, and upstream asks forks to use their own branding.
// Every rule must match something: if upstream moves things, the build stops.
// Usage: node rebrand.mjs <upstream checkout>
import { readFileSync, writeFileSync, readdirSync, copyFileSync, renameSync } from 'node:fs'
import { join, dirname, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = join(dirname(fileURLToPath(import.meta.url)), '..')
const brand = JSON.parse(readFileSync(join(here, 'brand.json'), 'utf8'))
const src = process.argv[2]
if (!src) throw new Error('usage: rebrand.mjs <upstream checkout>')

const read = (f) => readFileSync(join(src, f), 'utf8')
const changed = new Set()
function edit(file, pairs) {
  let text = read(file)
  for (const [from, to] of pairs) {
    const next = typeof from === 'string' ? text.split(from).join(to) : text.replace(from, to)
    if (next === text) throw new Error(`${file}: nothing matched ${from}`)
    text = next
  }
  writeFileSync(join(src, file), text)
  changed.add(file)
}

// 1. The product name, wherever people can see it. Identifiers and font file
// names such as GenOfficeBengali-Regular.woff2 stay as they are.
const TEXT = new Set(['.ts', '.tsx', '.html', '.css', '.json', '.md', '.cjs', '.sh'])
const SKIP = new Set(['node_modules', 'out', 'dist', 'release', 'target', 'tests', '__tests__', 'fixtures'])
let renamed = 0
function walk(dir) {
  for (const e of readdirSync(join(src, dir), { withFileTypes: true })) {
    const rel = join(dir, e.name)
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) walk(rel)
    } else if (e.isFile() && TEXT.has(extname(e.name))) {
      const text = read(rel)
      const next = text
        .replace(/(?<![A-Za-z0-9])GenOffice(?![A-Za-z0-9])/g, brand.name)
        .replaceAll(`github.com/${brand.upstream}`, `github.com/${brand.repo}`)
      if (next !== text) {
        writeFileSync(join(src, rel), next)
        changed.add(rel)
        renamed++
      }
    }
  }
}
for (const d of ['apps', 'packages', 'skills']) walk(d)
if (renamed < 200) throw new Error(`only ${renamed} files mention the product name; upstream layout changed?`)

// 2. The program, package and desktop entry. The `genoffice` command name stays
// so that existing scripts and MCP set-ups keep working.
edit('apps/shell/package.json', [['"genoffice.desktop"', `"${brand.id}.desktop"`]])
edit('apps/shell/src/main/default-app.ts', [["'genoffice.desktop'", `'${brand.id}.desktop'`]])
edit('apps/shell/electron-builder.cjs', [
  ["executableName: 'genoffice'", `executableName: '${brand.id}'`],
  ["packageName: 'genoffice'", `packageName: '${brand.id}'`],
  ["artifactName: 'genoffice", `artifactName: '${brand.id}`],
  [/'Mainfunc, Inc\. <team@genspark\.ai>'/g, `'${brand.name} (unofficial build) <noreply@github.com>'`],
  [
    /( {4}extraResources: \[\n)( {6}\{\n {8}from: LINUX_SIDECAR,)/,
    `$1      { from: 'build/licenses', to: 'licenses' },\n$2`,
  ],
])
edit('packages/cli/bin/genoffice', [
  ['app="$here/../../genoffice"', `app="$here/../../${brand.id}"`],
])
edit('packages/cli/src/resources.ts', [
  [`'/opt/${brand.name}/genoffice', '/usr/bin/genoffice'`, `'/opt/${brand.name}/${brand.id}'`],
  ["return join(install, 'genoffice')", `return join(install, '${brand.id}')`],
])
for (const f of ['linux-after-install.sh', 'linux-after-remove.sh'])
  edit(`apps/shell/build/${f}`, [['/etc/apparmor.d/genoffice', `/etc/apparmor.d/${brand.id}`]])

edit('apps/shell/build/linux-after-install.sh', [
  ['mime/packages/genoffice.xml', `mime/packages/${brand.id}.xml`],
])

// 3. Upstream's community link and its request for GitHub stars.
edit('apps/shell/src/main/index.ts', [
  ["'https://genoffice.ai/join'", `'https://github.com/${brand.repo}'`],
  [`api.github.com/repos/${brand.upstream}`, `api.github.com/repos/${brand.repo}`],
])
edit('apps/shell/src/main/star-prompt.ts', [
  ['  if (state.resolved) return false\n', '  if (state.resolved || Date.now() > 0) return false\n'],
])
edit('apps/shell/src/renderer/src/strings.ts', [[/(onbJoinGenTeam: )'[^']*'/g, "$1'GitHub'"]])

// 4. Genspark's logo, and "Genspark" as the heading of the AI panel. The word
// stays where it names Genspark's own service, such as signing in to it.
const SPARK = 'M65 6C70 44 86 60 124 65C86 70 70 86 65 124C60 86 44 70 6 65C44 60 60 44 65 6Z'
const logoFiles = [
  'packages/ui/src/GensparkPanel.tsx',
  'apps/html/src/renderer/ai/AiPanel.tsx',
  'apps/markdown/src/renderer/ai/AiPanel.tsx',
  'apps/pdf/src/renderer/ai/AiPanel.tsx',
  'apps/slides/src/renderer/components/icons.tsx',
  'apps/sheets/src/renderer/ribbon-icons.tsx',
]
for (const f of logoFiles) edit(f, [[/d="M105\.115 0H24\.6428[^"]*"/g, `d="${SPARK}"`]])
edit('packages/ui/src/provider-logos.tsx', [
  [/(genspark: \(\s*<svg[^>]*>\s*<path d=")[^"]*(")/, '$1M12 1C13 8 16 11 23 12C16 13 13 16 12 23C11 16 8 13 1 12C8 11 11 8 12 1Z$2'],
])
edit('packages/i18n/src/common-ribbon.ts', [[/(ribbonAiAssistant: )'Genspark'/g, "$1'AI'"]])
edit('apps/pdf/src/renderer/i18n/strings.ts', [[/(ribbonAiAssistant: )'Genspark'/g, "$1'AI'"]])
for (const app of ['docs', 'slides'])
  for (const f of readdirSync(join(src, `apps/${app}/src/renderer/i18n/ai`)))
    if (/aiPanelTitle: ['"]Genspark['"]/.test(read(`apps/${app}/src/renderer/i18n/ai/${f}`)))
      edit(`apps/${app}/src/renderer/i18n/ai/${f}`, [[/aiPanelTitle: ['"]Genspark['"]/, "aiPanelTitle: 'AI'"]])
for (const f of [
  'apps/docs/src/renderer/components/ribbon-ai-group.tsx',
  'apps/html/src/renderer/components/Ribbon.tsx',
  'apps/markdown/src/renderer/components/Ribbon.tsx',
  'apps/pdf/src/renderer/ribbon/ai-split.tsx',
  'apps/sheets/src/renderer/ExcelShell.tsx',
  'apps/slides/src/renderer/components/RibbonHomeTab.tsx',
  'apps/whiteboard/src/renderer/App.tsx',
  'apps/whiteboard/src/renderer/ai/AiPanel.tsx',
])
  edit(f, [[/<(span|div)( className="(?:button-text|ribbon-group-label)")?>Genspark<\/\1>|(\b(?:label|menuLabel|title|data-tip|aria-label)=)"Genspark"/g,
    (_, tag, cls, attr) => (tag ? `<${tag}${cls ?? ''}>AI</${tag}>` : `${attr}"AI"`)]])
edit('apps/sheets/src/renderer/ai/AiChatPanel.tsx', [[/^(\s+)Genspark$/m, '$1AI']])

// 5. Our icon and wordmark.
for (const n of [16, 32, 48, 64, 128, 256, 512, 1024])
  copyFileSync(join(here, 'branding', `${n}x${n}.png`), join(src, `apps/shell/build/icons/${n}x${n}.png`))
for (const f of [
  'apps/shell/build/icon.png',
  'apps/shell/build/icon-mac.png',
  'apps/shell/src/renderer/src/assets/app-icon.png',
  'apps/docs/src/renderer/assets/app-icon.png',
  'apps/sheets/src/renderer/assets/app-icon.png',
  'apps/slides/src/renderer/assets/app-icon.png',
])
  copyFileSync(join(here, 'branding/1024x1024.png'), join(src, f))
copyFileSync(join(here, 'branding/wordmark.svg'), join(src, 'apps/shell/src/renderer/src/assets/genoffice-logo.svg'))

// 6. Apache-2.0 section 4(b): say which files were changed.
const patchDir = join(here, 'patches')
const patches = readdirSync(patchDir).filter((f) => f.endsWith('.patch')).sort()
  .map((f) => {
    const text = readFileSync(join(patchDir, f), 'utf8')
    const files = [...text.matchAll(/^\+\+\+ b\/(.+)$/gm)].map((m) => m[1])
    return `- ${text.split('\n')[0]} (${f}: ${files.join(', ')})`
  })
writeFileSync(
  join(src, 'MODIFICATIONS.txt'),
  `${brand.name} is an unofficial build of GenOffice (https://github.com/${brand.upstream}).\n` +
    `The files below were changed automatically by scripts/rebrand.mjs in\n` +
    `https://github.com/${brand.repo} to replace the name, logo and links.\n` +
    `Icon and logo image files were replaced as well.\n\n` +
    (patches.length ? `Fixes applied first, from the patches folder there:\n` + patches.join('\n') + '\n\nRenamed files:\n' : '') +
    [...changed].sort().join('\n') + '\n',
)
console.log(`rebranded ${changed.size} files`)
