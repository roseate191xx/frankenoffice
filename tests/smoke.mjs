// Opens, edits, saves and reopens one document of each kind in the real app.
// Usage: node smoke.mjs <app executable> <work folder holding sample.docx/.xlsx/.pptx>
import { _electron } from 'playwright-core'
import { mkdirSync, writeFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const [exe, workArg] = process.argv.slice(2)
const work = resolve(workArg)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kinds = {
  docs: {
    file: 'sample.docx',
    ready: (p) => p.locator('.doc-page p', { hasText: 'test paragraph' }).first().waitFor({ timeout: 60_000 }),
    async edit(p) {
      await p.locator('.doc-page p', { hasText: 'test paragraph' }).first().click()
      await p.keyboard.press('End')
      await p.keyboard.type(' Edited here.', { delay: 20 })
    },
    edited: (p) => p.locator('.doc-page p', { hasText: 'Edited here.' }).first().waitFor({ timeout: 30_000 }),
  },
  sheets: {
    file: 'sample.xlsx',
    ready: (p) => p.waitForFunction(() => document.body.textContent.includes('Budget'), null, { timeout: 60_000 }),
    async edit(p) {
      const name = p.locator('[data-u-comp="defined-name"] input')
      await name.click()
      await name.fill('B2')
      await name.press('Enter')
      await wait(500)
      await p.keyboard.type('10', { delay: 50 })
      await p.keyboard.press('Enter')
    },
  },
  slides: {
    file: 'sample.pptx',
    ready: (p) => p.locator('.stage-wrap canvas').first().waitFor({ timeout: 60_000 }),
    async edit(p) {
      const b = await p.locator('.stage-wrap canvas').first().boundingBox()
      await p.mouse.dblclick(b.x + b.width / 2, b.y + b.height * 0.41)
      await wait(1000)
      await p.keyboard.press('Control+a')
      await p.keyboard.type('Edited title', { delay: 30 })
      await p.keyboard.press('Escape')
    },
  },
}

async function session(kind, step, action) {
  const k = kinds[kind]
  const config = join(work, `profile-${kind}`)
  mkdirSync(join(config, 'FrankenOffice'), { recursive: true })
  writeFileSync(join(config, 'FrankenOffice/app-settings.json'), '{"onboardingSeen":true}')
  const env = { ...process.env, XDG_CONFIG_HOME: config, GENOFFICE_LANG: 'en' }
  delete env.ELECTRON_RUN_AS_NODE
  const app = await _electron.launch({
    executablePath: exe, args: [join(work, k.file)], env, chromiumSandbox: true, timeout: 60_000,
  })
  const crashes = []
  try {
    let page
    for (let i = 0; i < 300 && !page; i++) {
      for (const w of app.windows())
        if ((await w.evaluate(() => location.href).catch(() => '')).includes(`://${kind}/`)) page = w
      if (!page) await wait(200)
    }
    if (!page) throw new Error('the editor never opened')
    page.on('crash', () => crashes.push('editor crashed'))
    page.on('pageerror', (e) => crashes.push(e.message))
    await k.ready(page)
    await wait(3000)
    await action(page, k)
    await page.screenshot({ path: join(work, `${kind}-${step}.png`) })
    if (crashes.length) throw new Error(crashes.join('; '))
  } finally {
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false })
    }).catch(() => {})
    const kill = setTimeout(() => app.process().kill('SIGKILL'), 10_000)
    await app.close().catch(() => {})
    clearTimeout(kill)
  }
}

let failed = 0
await Promise.all(Object.keys(kinds).map(async (kind) => {
  try {
    await session(kind, 'edit', async (page, k) => {
      await k.edit(page)
      await wait(1500)
      const path = join(work, k.file)
      const before = statSync(path).mtimeMs
      await page.locator('button[aria-label^="Save" i]').first().click()
      for (let i = 0; i < 100 && statSync(path).mtimeMs === before; i++) await wait(200)
      if (statSync(path).mtimeMs === before) throw new Error('the Save button did not write the file')
      await wait(1000)
    })
    await session(kind, 'reopen', async (page, k) => k.edited?.(page))
    console.log(`PASS ${kind}: opened, edited, saved, reopened`)
  } catch (e) {
    failed++
    console.log(`FAIL ${kind}: ${e.message}`)
  }
}))
process.exit(failed ? 1 : 0)
