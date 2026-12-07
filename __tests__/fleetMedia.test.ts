import { statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { FLEET_CATEGORIES, V_CLASS_VIDEO } from '@/app/data/fleet'
import { FOOTER_VIDEO, HERO_VIDEO, SECOND_HERO_VIDEO, VEHICLE_PLACEHOLDER } from '@/app/lib/fleet-media'
import poster from '@/app/lib/coach-poster.json'

const byteSize = (url: string) => statSync(path.join(process.cwd(), 'public', url)).size

describe('published fleet media', () => {
  it('ships web-sized copies of every photograph and clip used by the fleet', () => {
    const photos = new Set<string>()
    const clips = new Set([HERO_VIDEO, SECOND_HERO_VIDEO, FOOTER_VIDEO, V_CLASS_VIDEO.src])
    for (const category of FLEET_CATEGORIES) {
      for (const vehicle of category.vehicles) {
        for (const photo of vehicle.images ?? [vehicle.image]) photos.add(photo)
        for (const video of vehicle.videos ?? []) {
          photos.add(video.poster)
          clips.add(video.src)
        }
      }
    }
    photos.delete(VEHICLE_PLACEHOLDER)
    for (const photo of photos) {
      expect(photo).toMatch(/^\/media\/fleet\/.+\.webp$/)
      expect(byteSize(photo)).toBeGreaterThan(0)
    }
    for (const clip of clips) {
      expect(clip).toMatch(/^\/media\/fleet\/.+\.mp4$/)
      expect(byteSize(clip)).toBeGreaterThan(0)
    }
  })

  it('keeps both phone hero choices under 80 KB and both desktop choices under 120 KB', () => {
    for (const width of [480, 800] as const) expect(byteSize(poster[width])).toBeLessThan(80_000)
    for (const width of [1200, 1600] as const) expect(byteSize(poster[width])).toBeLessThan(120_000)
  })
})
