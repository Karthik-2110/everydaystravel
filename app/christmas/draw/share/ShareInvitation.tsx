'use client'

import { useSyncExternalStore } from 'react'
import { invitation } from '../sharing'
import { InviteFriends } from '../success/Receipt'
import styles from '../draw.module.css'

function subscribe(change: () => void) {
  window.addEventListener('hashchange', change)
  return () => window.removeEventListener('hashchange', change)
}

function readName() {
  try {
    const name = decodeURIComponent(window.location.hash.slice(1))
    return /^[\p{L}\p{M}’'-]{1,50}$/u.test(name) ? name : ''
  } catch { return '' }
}

export default function ShareInvitation() {
  const name = useSyncExternalStore(subscribe, readName, () => '')
  return <article className={styles.receipt}>
    <header className={styles.invitation}><h1>Invite friends and family</h1></header>
    <section className={styles.reviewCard}>
      <div className={styles.inviteArt} aria-hidden="true" />
      <div><h2>Your message</h2><p style={{ whiteSpace: 'pre-line' }}>{invitation(name).text}</p></div>
    </section>
    <InviteFriends name={name} native />
  </article>
}
