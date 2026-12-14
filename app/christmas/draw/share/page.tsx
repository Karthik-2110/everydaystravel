import Navbar from '../../../components/Navbar'
import styles from '../draw.module.css'
import ShareInvitation from './ShareInvitation'

export const metadata = {
  title: 'Invite friends and family | Everydays Travel',
  robots: { index: false, follow: false },
}

export default function SharePage() {
  return <>
    <Navbar showContactBar={false} />
    <main className={styles.page}>
      <ShareInvitation />
    </main>
  </>
}
