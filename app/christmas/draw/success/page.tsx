import Navbar from '../../../components/Navbar'
import Footer from '../../../components/Footer'
import styles from '../draw.module.css'
import Receipt from './Receipt'

export const metadata = {
  title: 'Your Christmas Coach Draw entry | Everydays Travel',
  robots: { index: false, follow: false },
}

export default function DrawSuccess() {
  return <>
    <Navbar showContactBar={false} />
    <main className={styles.page}><Receipt /></main>
    <Footer />
  </>
}
