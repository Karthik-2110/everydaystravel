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

const huracanPhotos = [
  'image3?updatedAt=1797958527287',
  'image2?updatedAt=1797958514219',
  'image1?updatedAt=1797958502970',
  'image4?updatedAt=1797958541604',
  'image5?updatedAt=1797958554064',
  'image6?updatedAt=1797958566334',
]

export function uploadedGallery(slug: string) {
  if (slug === 'lamborghini-huracan') {
    return huracanPhotos.map(file => IMAGEKIT_ENDPOINT + slug + '/' + file)
  }
  const folder = slug === '16-seater-minibus' ? '16-Seater-Luxury-Minibus' : slug
  return uploadedPhotos[folder]?.map(id => IMAGEKIT_ENDPOINT + folder + '/' + id)
}

export function imagekitLoader({ src, width }: { src: string; width: number }) {
  return src + (src.includes('?') ? '&' : '?') + 'tr=w-' + width + ',q-75,f-webp'
}
