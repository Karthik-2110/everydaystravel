import type { Vehicle } from '../data/fleet'
import { fleetMediaUrl, VEHICLE_PLACEHOLDER } from '../lib/fleet-media'
import { IMAGEKIT_ENDPOINT, uploadedGallery, imagekitLoader } from '../lib/imagekit-gallery'

const frontPhotos: Record<string, string> = {
  'lamborghini-huracan': fleetMediaUrl('lamborghini-huracan/huracan-3.webp'),
  '7-seater-mpv-v-class': fleetMediaUrl('7-seater-mpv-v-class/IMG_8976.JPG'),
  '16-seater-vip-sprinter': fleetMediaUrl('16-seater-minibus/IMG_8231.JPG'),
  '35-seater-turas-midi': fleetMediaUrl('35-seater-turas-midi/IMG_9654.JPG'),
  '49-seater-mercedes-turismo': fleetMediaUrl('49-seater-mercedes-turismo/IMG_9832.jpg'),
  '53-seater-coach': fleetMediaUrl('53-seater-coach/IMG_8521.JPG'),
  '55-seater-neoplan-tourliner': fleetMediaUrl('55-seater-neoplan-tourliner/IMG_8439.JPG'),
}

export function fleetCover(vehicle: Vehicle) {
  const cover = frontPhotos[vehicle.slug] ?? uploadedGallery(vehicle.slug)?.[0] ?? vehicle.image
  if (!cover || cover === VEHICLE_PLACEHOLDER) return null
  return cover.startsWith(IMAGEKIT_ENDPOINT) ? imagekitLoader({ src: cover, width: 720 }) : cover
}
