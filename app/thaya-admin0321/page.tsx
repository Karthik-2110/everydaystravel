import Navbar from '../components/Navbar'
import Dashboard from '../admin/Dashboard'

export const metadata = {
  title: 'Christmas Coach Draw | Campaign dashboard',
  robots: { index: false, follow: false },
  alternates: { canonical: '/thaya-admin0321' },
}

export default function Admin() {
  return (
    <>
      <Navbar showContactBar={false} />
      <main
        className="min-h-screen bg-[#0c0f1c] px-4 pb-4 text-[#fff8e8]"
        style={{ paddingTop: 'calc(var(--site-nav-height, 80px) + 36px)' }}
      >
        <Dashboard />
      </main>
    </>
  )
}

