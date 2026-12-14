// node scripts/prepare-fleet-media.mjs <source-media-directory> [object-key ...]
// With no keys, rebuild the existing catalogue. Run offline before deploying.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const [originals, ...keys] = process.argv.slice(2)
if (!originals) throw new Error('Pass the source directory containing the original media files.')
const root = fileURLToPath(new URL('../', import.meta.url))
const manifestFile = path.join(root, 'app/lib/fleet-media-manifest.json')
const manifest = JSON.parse(await readFile(manifestFile, 'utf8'))
const publicDir = path.join(root, 'public/media/fleet')
await mkdir(publicDir, { recursive: true })

async function saveCopy(stem, extension, bytes) {
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 10)
  const name = `${stem.toLowerCase().replace(/\s+/g, '-')}-${hash}.${extension}`
  await writeFile(path.join(publicDir, name), bytes)
  return `/media/fleet/${name}`
}

async function prepareHeroCrops(source) {
  const poster = {}
  for (const width of [480, 800, 1200, 1600]) {
    const height = width < 1000 ? undefined : Math.round(width * 0.625)
    const bytes = await sharp(source).rotate().resize(width, height, { fit: 'cover', position: 'centre' })
      .webp({ quality: 65, effort: 6 }).toBuffer()
    poster[width] = await saveCopy(`coach-poster-${width}`, 'webp', bytes)
  }
  const tiny = await sharp(source).rotate().resize(16).webp({ quality: 35 }).toBuffer()
  poster.placeholder = `data:image/webp;base64,${tiny.toString('base64')}`
  await writeFile(path.join(root, 'app/lib/coach-poster.json'), JSON.stringify(poster, null, 2) + '\n')
}

const temp = await mkdtemp(path.join(os.tmpdir(), 'fleet-media-'))
try {
  for (const key of keys.length ? keys : Object.keys(manifest)) {
    const source = path.join(originals, key)
    const stem = path.parse(key).name
    if (/\.(mov|mp4)$/i.test(key)) {
      const output = path.join(temp, 'clip.mp4')
      execFileSync('ffmpeg', [
        '-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', source,
        '-map', '0:v:0', '-map', '0:a:0?', '-sn', '-dn', '-map_metadata', '-1', '-map_chapters', '-1',
        '-vf', 'fps=24,scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2:out_primaries=bt709:out_transfer=bt709:out_color_matrix=bt709:intent=perceptual,setsar=1,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-maxrate', '1000k', '-bufsize', '1500k',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
        '-c:a', 'aac', '-b:a', '64k', '-ac', '2', '-movflags', '+faststart', output,
      ])
      manifest[key] = await saveCopy(stem, 'mp4', await readFile(output))
    } else {
      const bytes = await sharp(source).rotate().resize({ width: 1600, height: 1800, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 76, effort: 5 }).toBuffer()
      manifest[key] = await saveCopy(stem, 'webp', bytes)
      if (key === '53-seater-coach/IMG_9253.JPG') await prepareHeroCrops(source)
    }
  }
  await writeFile(manifestFile, JSON.stringify(manifest, Object.keys(manifest).sort(), 2) + '\n')
} finally {
  await rm(temp, { recursive: true, force: true })
}
