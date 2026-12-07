import type { ServiceFilm } from '../data/business-services'
import { getImageProps } from 'next/image'

// Playback is deliberate: no autoplay, no background downloads, and native
// keyboard-accessible controls. The poster keeps the media present at rest.
export default function FleetFilm({ film }: { film: ServiceFilm }) {
  // A native video poster has no srcset. Use a card-sized web copy here.
  const { props: poster } = getImageProps({ src: film.poster, alt: '', width: 384, height: 216 })
  return (
    <figure>
      <video controls muted loop playsInline preload="none" src={film.src} poster={poster.src}
        aria-label={film.caption} className="block w-full aspect-video lg:aspect-[21/9] object-cover bg-[#0C0F1C]">
        Your browser does not support this video. <a href={film.src}>Open the fleet film</a>.
      </video>
      <figcaption className="site-container py-4 text-sm leading-relaxed text-white/65">{film.caption}</figcaption>
    </figure>
  )
}
