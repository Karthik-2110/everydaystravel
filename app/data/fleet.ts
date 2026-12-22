import { COACH_PHOTO, MINIBUS_PHOTO, MPV_PHOTO, TOURISMO_PHOTO, TURAS_PHOTO, VEHICLE_PLACEHOLDER, fleetMediaUrl } from '../lib/fleet-media'

// The fleet — the single source of truth for vehicles across the site.
//
// Everything that needs to know what we operate reads from here: the fleet
// listing and detail pages, the nav dropdown, the homepage carousel, the
// booking form's vehicle picker, and the quote email that resolves a slug back
// to a vehicle name. Add a vehicle here and it appears everywhere at once.

// ── Types ─────────────────────────────────────────────────────────────────────

export interface VehicleVideo {
  src:    string
  poster: string  // first frame, shown before playback and as the thumbnail
}

export interface Vehicle {
  slug:        string
  name:        string
  badge:       string
  image:       string
  images?:     string[]        // gallery photos — falls back to `image` when absent
  videos?:     VehicleVideo[]  // gallery clips, shown after the photos
  seats:       string
  luggage:     string
  description: string
  features:    string[]
  idealFor:    string[]
}

const photos = (folder: string, files: string[]) =>
  files.map(file => fleetMediaUrl(`${folder}/${file}`))

export const V_CLASS_IMAGES = [
  MPV_PHOTO,
  ...photos('7-seater-mpv-v-class', [
    'IMG_8760.JPG', 'IMG_8761.JPG', 'IMG_8781.JPG', 'IMG_8972.JPG',
    'IMG_8976.JPG', 'IMG_8983.JPG', 'IMG_8984.JPG', 'IMG_8986.JPG',
  ]),
]

export const V_CLASS_VIDEO: VehicleVideo = {
  src: fleetMediaUrl('7-seater-mpv-v-class/IMG_8982.MOV'),
  poster: MPV_PHOTO,
}

// The first upload put the standard 16-seater shoot under the 19-seater prefix
// and the VIP shoot under the 16-seater prefix.
const MINIBUS_16_IMAGES = [
  MINIBUS_PHOTO,
  ...photos('19-seater-minibus', [
    'IMG_5736.JPG', 'IMG_5739.JPG', 'IMG_5740.JPG', 'IMG_5745.JPG',
    'IMG_5747.JPG', 'IMG_8232.JPG', 'IMG_8234.JPG',
  ]),
]

const VIP_MINIBUS_16_IMAGES = photos('16-seater-minibus', [
  'IMG_0854.JPG', 'IMG_1931.JPG', 'IMG_8231.JPG', 'IMG_8242.JPG', 'IMG_9557.JPG', 'IMG_9562.JPG',
])

const TURAS_35_IMAGES = [
  TURAS_PHOTO,
  ...photos('35-seater-turas-midi', [
    'IMG_1898.JPG', 'IMG_1901.JPG', 'IMG_1902.JPG', 'IMG_9442.JPG',
    'IMG_9453.JPG', 'IMG_9653.JPG', 'IMG_9654.JPG',
  ]),
]

const COACH_49_IMAGES = [
  TOURISMO_PHOTO,
  ...photos('49-seater-mercedes-turismo', ['IMG_9830.JPG', 'IMG_9831.JPG', 'IMG_9832.jpg']),
]

const COACH_53_IMAGES = [
  COACH_PHOTO,
  ...photos('53-seater-coach', [
    'IMG_3114.JPG', 'IMG_3116.JPG', 'IMG_3121.JPG', 'IMG_3124.JPG', 'IMG_3134.JPG',
    'IMG_3139.JPG', 'IMG_8519.JPG', 'IMG_8521.JPG', 'IMG_8527.JPG', 'IMG_2429.JPG',
    '28a021201fda01fe390eb118a9d58679.JPG', '71f1ccef9e8f91ef1cf9f966a3b3de9a.JPG',
  ]),
]

const COACH_55_IMAGES = photos('55-seater-neoplan-tourliner', [
  'IMG_4128.JPG', 'IMG_5629.JPG', 'IMG_8439.JPG', 'IMG_8462.JPG',
])

// ── Data ──────────────────────────────────────────────────────────────────────

const HURACAN_IMAGES = photos('lamborghini-huracan', [
  'huracan-3.webp', 'huracan-2.webp', 'huracan-1.webp', 'huracan-4.webp', 'huracan-5.webp', 'huracan-6.webp',
])

export const CHAUFFEUR_CARS: Vehicle[] = [
  {
    slug:        'lamborghini-huracan',
    name:        'Lamborghini Huracán 2-Seater Supercar',
    badge:       'Supercar',
    image:       HURACAN_IMAGES[0],
    images:      HURACAN_IMAGES,
    seats:       '1–2 Passengers',
    luggage:     'Soft bags only',
    description: 'Make your wedding entrance in a chauffeur-driven Lamborghini. The Huracán’s low silhouette and distinctive V10 sound give guests something to turn towards before the photographs even begin.',
    features:    ['V10 performance', 'Alcantara sport seats', 'Carbon-fibre interior detailing', 'Dual-zone climate control', 'Premium audio system', 'Professional chauffeur included'],
    idealFor:    ['Weddings', 'Proms', 'Special Occasions'],
  },
  {
    slug:        'bmw-x7',
    name:        'BMW X7 6-Seater Luxury SUV',
    badge:       'Luxury SUV',
    image:       VEHICLE_PLACEHOLDER,
    seats:       '1–6 Passengers',
    luggage:     '4 large + 2 medium cases',
    description: 'Bring the family and the suitcases in one chauffeur-driven SUV. The BMW X7 seats up to six, with heated leather seats for early airport runs and a panoramic roof for a London sightseeing day.',
    features:    ['Heated leather comfort seats', 'Panoramic glass roof', 'Four-zone climate control', 'Ambient interior lighting', 'USB & wireless charging', 'Bottled water provided'],
    idealFor:    ['Airport Transfers', 'Corporate Travel', 'Family Travel'],
  },
  {
    slug:        'mercedes-s-class',
    name:        'Mercedes-Benz S-Class Executive Saloon',
    badge:       'Executive',
    image:       VEHICLE_PLACEHOLDER,
    seats:       '1–2 Passengers',
    luggage:     '2 large + 2 medium cases',
    description: 'Give a visiting client a quiet moment between the airport and their first meeting. The S-Class seats one or two passengers in reclining leather seats, with privacy glass for calls on the way.',
    features:    ['Plush black leather reclining seats', 'Tinted privacy glass', 'Luxury ambient interior lighting', 'Soft-close doors', 'Champagne cooler', 'Bespoke concierge service'],
    idealFor:    ['VIP Clients', 'Weddings', 'Private Hire'],
  },
  {
    slug:        'mercedes-v-class',
    name:        'Mercedes-Benz V-Class 6-Seater Executive MPV',
    badge:       'Executive MPV',
    image:       V_CLASS_IMAGES[0],
    images:      V_CLASS_IMAGES,
    seats:       '1–6 Passengers',
    luggage:     '6 large + 4 small cases',
    description: 'Welcome up to six guests at the airport in one Mercedes V-Class. There’s space for six large cases, and each passenger gets a reclining leather seat and a USB charging point for the onward journey.',
    features:    ['Individual reclining leather seats', 'Fold-away tables between the seats', 'Rear climate control', 'Bluetooth audio throughout', 'Dark privacy glass', 'Extended legroom', 'USB charging for all seats', 'Sliding side doors with a low step in'],
    idealFor:    ['Airport Transfers', 'Corporate Travel', 'Events', 'Family Travel'],
  },
]


export const LUXURY_MINIBUSES: Vehicle[] = [
  {
    slug:        '7-seater-mpv-v-class',
    name:        'Mercedes-Benz V-Class 7-Seater Luxury MPV',
    badge:       'MPV',
    image:       V_CLASS_IMAGES[0],
    images:      V_CLASS_IMAGES,
    seats:       'Up to 7 Passengers',
    luggage:     '5 large + 4 small cases',
    description: 'Keep up to seven family members or friends together for a London day out. The V-Class has a low step for easy boarding and individual reclining seats so everyone can settle in between stops.',
    features:    ['Seven individual reclining seats', 'Fold-away tables between the seats', 'Rear climate control', 'Bluetooth audio throughout', 'Dark privacy glass', 'Extended legroom', 'USB charging for all seats', 'Rear row lifts out for extra luggage'],
    idealFor:    ['Airport Transfers', 'Family Travel', 'Corporate Groups', 'Weddings'],
  },
  {
    slug:        '16-seater-minibus',
    name:        'Mercedes-Benz 16-Seater Luxury Minibus',
    badge:       'Minibus',
    image:       MINIBUS_16_IMAGES[0],
    images:      MINIBUS_16_IMAGES,
    seats:       'Up to 16 Passengers',
    luggage:     '16 standard cases',
    description: 'Take up to 16 guests from the airport to your hotel in one minibus, with room for 16 standard cases. Reclining seats and air conditioning make the ride an easy start to a group holiday.',
    features:    ['Individual reclining seats', 'Onboard WiFi', 'Entertainment system', 'Air conditioning throughout', 'Central luggage hold', 'Wheelchair-accessible option'],
    idealFor:    ['Weddings', 'Sports Teams', 'Corporate Events'],
  },
  {
    slug:        '16-seater-vip-sprinter',
    name:        'Mercedes-Benz Sprinter 16-Seater VIP Minibus',
    badge:       'VIP',
    image:       VIP_MINIBUS_16_IMAGES[0],
    images:      VIP_MINIBUS_16_IMAGES,
    videos:      [{
      src: fleetMediaUrl('16-seater-minibus/IMG_7898 4.MOV'),
      poster: VIP_MINIBUS_16_IMAGES[0],
    }],
    seats:       'Up to 16 Passengers',
    luggage:     '16 standard cases',
    description: 'Treat your guests to captain seats, privacy glass and mood lighting on the way to dinner or a celebration. Up to 16 can travel together, so the evening starts at pickup.',
    features:    ['Luxury captain seats', 'Ambient mood lighting', 'Onboard WiFi', 'Entertainment system with screens', 'Climate control throughout', 'Privacy glass'],
    idealFor:    ['VIP Clients', 'Corporate Events', 'Special Occasions'],
  },
  {
    slug:        '19-seater-minibus',
    name:        'Mercedes-Benz 19-Seater Luxury Minibus',
    badge:       'Minibus',
    image:       VEHICLE_PLACEHOLDER,
    seats:       'Up to 19 Passengers',
    luggage:     '19 standard cases',
    description: 'Bring up to 19 people and their cases on one airport run, or take your group sightseeing in London. Panoramic windows give passengers a view of the city, with USB charging on board.',
    features:    ['Individual reclining seats', 'Air conditioning throughout', 'USB charging points', 'Panoramic windows', 'Central luggage hold', 'Professional uniformed driver'],
    idealFor:    ['Group Travel', 'School Trips', 'Sports Teams'],
  },
]

export const EXECUTIVE_COACHES: Vehicle[] = [
  {
    slug:        '35-seater-turas-midi',
    name:        'Turas 35-Seater Luxury Midi Coach',
    badge:       'Midi Coach',
    image:       TURAS_35_IMAGES[0],
    images:      TURAS_35_IMAGES,
    seats:       'Up to 35 Passengers',
    luggage:     'Large underfloor hold',
    description: 'Bring up to 35 wedding guests, colleagues or friends together in one coach. Bags travel in the hold below, leaving everyone free to settle into a reclining seat, charge their phone and enjoy the ride.',
    features:    ['Reclining seats with headrests', 'Onboard WiFi', 'USB charging at every seat', 'Climate control', 'PA & entertainment system', 'Large luggage hold'],
    idealFor:    ['Corporate Away-Days', 'Tours', 'School Transport'],
  },
  {
    slug:        '49-seater-mercedes-turismo',
    name:        'Mercedes-Benz Tourismo 49-Seater Luxury Coach',
    badge:       'Coach',
    image:       COACH_49_IMAGES[0],
    images:      COACH_49_IMAGES,
    seats:       'Up to 49 Passengers',
    luggage:     'Large underfloor hold',
    description: 'Planning a multi-day tour of the UK or Europe? Give up to 49 passengers reclining seats, onboard WiFi and a WC, with a large hold for the bags they’ll need along the way.',
    features:    ['Individual reclining seats', 'Onboard WiFi', 'USB & 240v charging', 'Air conditioning', 'Onboard WC', 'Entertainment system'],
    idealFor:    ['Group Tours', 'Sports Teams', 'Corporate Events'],
  },
  {
    slug:        '53-seater-coach',
    name:        'Mercedes-Benz Tourismo 53-Seater Luxury Coach',
    badge:       'Coach',
    image:       COACH_53_IMAGES[0],
    images:      COACH_53_IMAGES,
    seats:       'Up to 53 Passengers',
    luggage:     'Large underfloor hold',
    description: 'Take the team and supporters to an away fixture in one 53-seat coach. Kit travels in the hold, while passengers have reclining seats, charging points and an onboard WC for the journey home.',
    features:    ['Individual reclining seats', 'Onboard WiFi', 'USB & 240v charging', 'Air conditioning', 'Onboard WC & refreshment area', 'Luggage hold with easy access'],
    idealFor:    ['Sports Teams', 'School Trips', 'Events & Concerts'],
  },
  {
    slug:        '55-seater-neoplan-tourliner',
    name:        'Neoplan Tourliner 55-Seater Luxury Coach',
    badge:       'Coach',
    image:       COACH_55_IMAGES[0],
    images:      COACH_55_IMAGES,
    seats:       'Up to 55 Passengers',
    luggage:     'Large underfloor hold',
    description: 'Collect up to 55 guests for a cruise departure or a large event in one go. The Tourliner’s easy-access luggage hold keeps cases out of the cabin, with climate control and an onboard WC for longer transfers.',
    features:    ['Individual reclining seats', 'Onboard WiFi', 'USB & 240v charging', 'Climate control throughout', 'Onboard WC & refreshment area', 'Easy-access luggage hold'],
    idealFor:    ['Events & Concerts', 'Cruise Port Transfers', 'Group Tours'],
  },
]

// ── Categories ────────────────────────────────────────────────────────────────

export interface FleetCategory {
  /** Matches the `/fleet/<slug>` route segment. */
  slug:        string
  label:       string
  description: string
  vehicles:    Vehicle[]
}

/**
 * The three fleet categories, in the order they appear in the nav and on
 * `/fleet`. Anything rendering a grouped view of the fleet reads this.
 */
export const FLEET_CATEGORIES: FleetCategory[] = [
  {
    slug:        'chauffeur-cars',
    label:       'Chauffeur Cars',
    description: 'Executive & prestige vehicles',
    vehicles:    CHAUFFEUR_CARS,
  },
  {
    slug:        'luxury-minibuses',
    label:       'Luxury Minibuses',
    description: '7 to 19 seat luxury transfers',
    vehicles:    LUXURY_MINIBUSES,
  },
  {
    slug:        'executive-coaches',
    label:       'Executive Coaches',
    description: '35 to 55 seat premium coaches',
    vehicles:    EXECUTIVE_COACHES,
  },
]

// ── All vehicles flat list (for booking form dropdown) ────────────────────────

export const ALL_VEHICLE_OPTIONS = FLEET_CATEGORIES.map(({ label, vehicles }) => ({
  group: label,
  vehicles,
}))
