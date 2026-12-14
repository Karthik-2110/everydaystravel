// Verify the exact local files, including case, that the production HTML serves.
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { JSDOM } from 'jsdom'
import sharp from 'sharp'

const site = 'https://site.invalid'
const routes = path.resolve('.next/server/app')
const files = new Map()
const external = new Set()
const pages = (await readdir(routes, { recursive: true })).filter(file => file.endsWith('.html'))

function checkSource(src, page) {
  if (!src || src.startsWith('data:')) return
  const url = new URL(src, site + '/' + page.replace(/\.html$/, ''))
  if (url.origin !== site) { external.add(url.href); return }
  if (url.pathname === '/_next/image') {
    const original = url.searchParams.get('url')
    if (!original) throw new Error('Image optimizer URL has no source on ' + page)
    checkSource(original, page)
    return
  }
  const file = decodeURIComponent(url.pathname)
  if (!files.has(file)) files.set(file, page)
}

for (const page of pages) {
  const { window } = new JSDOM(await readFile(path.join(routes, page), 'utf8'))
  try {
    const doc = window.document
    for (const el of doc.querySelectorAll('img, picture source, video[poster], link[as="image"]')) {
      checkSource(el.getAttribute('poster') ?? el.getAttribute('src') ?? el.getAttribute('href'), page)
      const candidates = el.getAttribute('srcset') ?? el.getAttribute('imagesrcset') ?? ''
      // ImageKit transformation parameters contain commas within each URL.
      for (const candidate of candidates.split(/,\s+|,(?=(?:https?:)?\/)/)) {
        if (candidate.trim()) checkSource(candidate.trim().split(/\s+/)[0], page)
      }
    }
  } finally {
    window.close()
  }
}

const publicFiles = new Set(await readdir('public', { recursive: true }))
const staticFiles = new Set(await readdir('.next/static', { recursive: true }))
for (const [url, page] of files) {
  const internal = url.startsWith('/_next/static/')
  const relative = url.slice(internal ? '/_next/static/'.length : 1)
  if (!(internal ? staticFiles : publicFiles).has(relative)) throw new Error(`Missing image ${url} on ${page}`)
  const file = path.join(internal ? '.next/static' : 'public', relative)
  try {
    await sharp(file).resize({ width: 16 }).png().toBuffer()
  } catch (error) {
    throw new Error(`Unreadable image ${url} on ${page}`, { cause: error })
  }
}
console.log(`Checked ${files.size} local image paths across ${pages.length} built pages. External images: ${external.size}.`)
