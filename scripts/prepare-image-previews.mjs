// Generate the tiny, same-photo previews that travel with the page.
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const root = new URL('../', import.meta.url)
const json = async file => JSON.parse(await readFile(new URL(file, root), 'utf8'))
const fleet = await json('app/lib/fleet-media-manifest.json')
const guides = await json('app/data/london-photos.json')
const sources = new Set([
  ...Object.values(fleet).filter(src => src.endsWith('.webp')),
  ...Object.values(guides).map(photo => photo.src),
  '/images/everyday_logo.avif',
  '/images/stars-5.svg',
])
const previews = {}
for (const src of [...sources].sort()) {
  const input = await readFile(new URL('public' + src, root))
  const preview = await sharp(input).rotate().resize({ width: 24, height: 24, fit: 'inside' })
    .webp({ quality: 35 }).toBuffer()
  previews[src] = 'data:image/webp;base64,' + preview.toString('base64')
}
await writeFile(new URL('app/lib/image-previews.json', root), JSON.stringify(previews, null, 2) + '\n')
