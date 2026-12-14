import preparedMedia from './fleet-media-manifest.json'

// The keys are paths relative to the source media directory. Prepared copies ship with the website so
// a first visit does not depend on a second origin or a remote image fetch.
const webCopies: Readonly<Record<string, string>> = preparedMedia
export const VEHICLE_PLACEHOLDER = '/images/everyday_logo.avif'

export function fleetMediaUrl(key: string): string {
  const copy = webCopies[key]
  if (!copy) throw new Error('Missing prepared fleet media: ' + key)
  return copy
}

export const COACH_PHOTO = fleetMediaUrl('53-seater-coach/IMG_9253.JPG')
export const TOURISMO_PHOTO = fleetMediaUrl('49-seater-mercedes-turismo/IMG_9829.JPG')
export const TURAS_PHOTO = fleetMediaUrl('35-seater-turas-midi/IMG_1900.JPG')
export const MINIBUS_PHOTO = fleetMediaUrl('19-seater-minibus/IMG_5733.JPG')
export const MPV_PHOTO = fleetMediaUrl('7-seater-mpv-v-class/IMG_8759.JPG')

export const HERO_VIDEO = fleetMediaUrl('hero/IMG_3033.mov')
export const SECOND_HERO_VIDEO = fleetMediaUrl('hero/IMG_2956.mov')
export const FOOTER_VIDEO = fleetMediaUrl('hero/IMG_7902.mov')

export function isFleetMediaUrl(src: string): boolean {
  return src.startsWith('/media/fleet/')
}
