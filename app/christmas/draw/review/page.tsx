import Review from './Review'

export const metadata = {
  title: 'Review a draw request | Everydays Travel',
  description: 'Staff review of a Christmas Coach Draw invitation request.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer' as const,
}

export default function ReviewPage() {
  return (
    <main className="min-h-screen p-4 pt-20">
      <Review />
    </main>
  )
}
