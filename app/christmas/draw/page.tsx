import Footer from '@/app/components/Footer'
import Link from "next/link"
import { Roboto_Serif } from 'next/font/google'
import Navbar from '../../components/Navbar'
import SeatPicker from './SeatPicker'
import { ReviewAndInvite } from './success/Receipt'
import styles from './draw.module.css'

const heading = Roboto_Serif({ subsets: ['latin'], weight: '400' })

export const metadata = {
  title: 'Christmas Coach Draw | Everydays Travel',
  robots: { index: false, follow: false },
}

const steps = [
  {
    title: 'Enter your Invitation ID',
    detail: 'Use the ID in your invitation email to see how many seats you’ve earned.',
  },
  {
    title: 'Reserve your Lucky Seats',
    detail: 'Choose your seats from the available coaches. Each full £1,000 of qualifying spend in 2026 earns one seat.',
  },
  {
    title: 'Confirm your entry',
    detail: 'Confirm within 10 minutes of your first pick. Each seat is one entry. Confirmed choices are final.',
  },
  {
    title: 'Review us on Google',
    detail: 'Tell us about your experience with Everydays Travel, from booking to arrival.',
  },
  {
    title: 'Redeem your prize',
    detail: 'If you win, use your credit to book a coach with Everydays Travel within one year of the award.',
  },
]

export const dynamic = 'force-dynamic'

export default function ChristmasDraw() {
  const configured = Boolean(process.env.DRAW_RPC_TOKEN)
  return (
    <>
      <Navbar showContactBar={false} />
      <main className={styles.page}>
        <div className="mx-auto max-w-6xl">
          <SeatPicker configured={configured} intro={
            <header className={styles.invitation}>
              <p className={styles.kicker}>By invitation only</p>
              <h1>Christmas <span>Coach Draw</span></h1>
              <p>Four winners will share £2,000 in coach hire credit.</p>
            </header>
          }>
            <section className={styles.prizes} aria-label="Coach hire credit prizes">
              {['1,000', '500', '250', '250'].map((amount, index) => (
                <div className={styles.prize} key={index}>
                  <div className={styles.art} aria-hidden="true" />
                  <p>{['First', 'Second', 'Third', 'Fourth'][index]} prize</p>
                  <strong className={heading.className}>£{amount}</strong>
                  <span>Coach hire credit</span>
                </div>
              ))}
            </section>
            <section className={styles.rules}>
              <h2 className={heading.className}>How to play</h2>
              <ol>
                {steps.map(({ title, detail }, index) => (
                  <li key={title}>
                    <div className={styles.art} aria-hidden="true" />
                    <div>
                      <span>Step 0{index + 1}</span>
                      <h3>{title}</h3>
                      <p>{detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link href="/christmas/draw/terms" className={styles.terms}>Draw terms and conditions</Link>
            </section>
            <div className="mt-10">
              <ReviewAndInvite />
            </div>
          </SeatPicker>
        </div>
      </main>
      <Footer />
    </>
  )
}
