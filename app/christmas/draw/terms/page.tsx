import Footer from '@/app/components/Footer'
import Link from 'next/link'
import Navbar from '../../../components/Navbar'
import styles from '../draw.module.css'

export const metadata = {
  title: 'Christmas Coach Draw Terms and Conditions | Everydays Travel',
  description: 'Read the rules for the Everydays Travel Christmas Coach Draw, including eligibility, seat holds, entry confirmation and coach hire credit.',
}

export default function DrawTerms() {
  return <>
    <Navbar showContactBar={false} />
    <main className={styles.page}>
      <article className={styles.letter}>
        <h1>Christmas Coach Draw terms and conditions</h1>
        <p>Entry is by invitation from Everydays Travel. Keep your client ID private. Each full £1,000 of qualifying spend in 2026 gives you one seat.</p>
        <p>Entries close at 11:59 pm UK time on 31 December 2026. Invited clients with at least £1,000 in qualifying 2026 bookings are eligible. Competitors identified on the final client list are excluded.</p>
        <p>We record visits, seat choices and clicks on draw controls, including review and sharing links, to understand how clients use the draw.</p>
        <p>Your first selection starts a ten-minute hold. All your seats share that deadline. Removing every seat releases the hold. Unconfirmed seats become available again when time runs out or entries close.</p>
        <p>Choose your full allocation and confirm before the deadline. Confirmed choices are final. Each confirmed seat counts as one entry.</p>
        <p>First prize is £1,000 in coach hire credit, second prize is £500, and third and fourth prizes are £250 each. Use your credit to book a coach with Everydays Travel within one year of the award.</p>
        <Link className={styles.terms} href="/christmas/draw">Return to the draw</Link>
      </article>
    </main>
    <Footer />
  </>
}
