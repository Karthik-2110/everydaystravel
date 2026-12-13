import { fireEvent, render } from '@testing-library/react'
import { expect, it } from 'vitest'
import VehicleImageGallery from '@/app/components/VehicleImageGallery'
import { uploadedGallery } from '@/app/lib/imagekit-gallery'

it('serves responsive ImageKit photos and recovers with the vehicle cover', () => {
  const photos = uploadedGallery('53-seater-coach')!
  const { container } = render(<VehicleImageGallery images={photos} vehicleName="Coach" fallbackPhoto="/images/everyday_logo.avif" />)
  const photo = container.querySelector('img')!
  expect(photo.srcset).toContain(photos[0] + '?tr=w-')
  expect(photo.srcset).toContain('f-webp')
  fireEvent.error(photo)
  expect(container.querySelector('img')!.src).toContain('everyday_logo')
  expect(uploadedGallery('mercedes-v-class')).toHaveLength(2)
  expect(uploadedGallery('bmw-x7')).toBeUndefined()
})
