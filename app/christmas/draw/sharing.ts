import { ADDRESS } from '../../components/contact/contact-details'
import { siteUrl } from '../../lib/seo'

export const reviewUrl = process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Everydays Travel, ' + ADDRESS)

export function invitation(name?: string | null) {
  const sender = name?.trim()
  const greeting = sender ? `Hi, it’s ${sender}!` : 'Hi!'
  const referral = sender ? ` Please mention my name, ${sender}, when you book so the team knows I referred you.` : ''
  const text = `${greeting} Planning a group trip? I’d like to invite you to book with Everydays Travel. They offer luxury coaches and minibuses with drivers for airport transfers, day trips and special occasions.${referral}\n\nGet a quote here: ${siteUrl}`
  const post = `${greeting} Planning a group trip? Get a quote for a luxury coach or minibus with a driver from Everydays Travel.`
  return { text, post }
}
