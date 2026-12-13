export const IMAGEKIT_ENDPOINT = 'https://ik.imagekit.io/jqzwviwr9v/'

export const HERO_POSTER = IMAGEKIT_ENDPOINT + 'Group%20vehicle%20images/IMG_3039.jpg'

const uploadedPhotos: Record<string, readonly number[]> = {
  '53-seater-coach': [1, 2, 3, 4, 5],
  '55-seater-neoplan-tourliner': [1, 2, 3, 4, 5],
  '49-seater-mercedes-turismo': [1, 2, 3, 4, 5],
  '35-seater-turas-midi': [1, 2, 3, 4, 5],
  '19-seater-minibus': [2, 1, 3, 4, 5],
  '16-Seater-Luxury-Minibus': [1, 2, 3, 4, 5],
  '16-seater-vip-sprinter': [1, 2, 3, 4, 5],
  'mercedes-v-class': [5, 4],
  '7-seater-mpv-v-class': [1, 2, 3, 4, 5],
}

export function uploadedGallery(slug: string) {
  const folder = slug === '16-seater-minibus' ? '16-Seater-Luxury-Minibus' : slug
  return uploadedPhotos[folder]?.map(id => IMAGEKIT_ENDPOINT + folder + '/' + id)
}

export function imagekitLoader({ src, width }: { src: string; width: number }) {
  return src + '?tr=w-' + width + ',q-75,f-webp'
}
