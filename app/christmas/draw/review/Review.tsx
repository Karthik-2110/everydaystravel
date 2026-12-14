'use client'

import { useEffect, useState } from 'react'
import styles from '../draw.module.css'

async function send(op: string, code?: string) {
  const [id, key] = location.hash.slice(1).split('.')
  const res = await fetch('/api/christmas-draw/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, key, op, code }),
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.error)
  return data
}

export default function Review() {
  const [record, setRecord] = useState<Record<string, string>>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [verified, setVerified] = useState(false)
  const [code, setCode] = useState('')
  useEffect(() => {
    send('view')
      .then(setRecord)
      .catch(() => setMessage('Open the private review link in the team email.'))
  }, [])
  async function decide(op: 'approved' | 'declined') {
    if (
      busy ||
      !window.confirm(
        'Send the ' + (op === 'approved' ? 'invitation' : 'decline') + ' email to ' + record?.email + '?',
      )
    )
      return
    setBusy(true)
    try {
      await send(op, code)
      setMessage('Decision recorded and email sent.')
      setRecord(undefined)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please retry.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <article className={styles.request}>
      <h1 className="font-serif text-2xl text-[#efc47f]">Review code request</h1>
      {record && (
        <div className="mt-4 grid gap-4 break-words">
          <p>
            {record.full_name} · {record.email}
          </p>
          <p>
            Organisation — {record.organisation || 'None'}
            <br />
            {record.reference?.startsWith('Phone: ') ? record.reference : 'Booking — ' + (record.reference || 'Not supplied')}
            <br />
            Source — {record.source}
          </p>
          <p>Status — {record.status}</p>
          {!record.notified_at && (
            <>
              {record.status !== 'declined' && (
                <>
                  <label>
                    Client ID from the booking record
                    <input
                      autoComplete="off"
                      value={code}
                      maxLength={64}
                      onChange={(e) => {
                        setCode(e.target.value)
                        setVerified(false)
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    aria-pressed={verified}
                    className="text-left"
                    onClick={() => setVerified(!verified)}
                  >
                    {verified ? '☑' : '☐'} I verified this email and ID against the original direct booking,
                    checked the exclusions and confirmed at least £1,000 spent in 2026.
                  </button>
                  <button
                    className={styles.gold}
                    disabled={!verified || !code.trim() || busy}
                    onClick={() => decide('approved')}
                  >
                    Approve and send client ID
                  </button>
                </>
              )}
              {record.status !== 'approved' && (
                <button disabled={busy} onClick={() => decide('declined')}>
                  Decline and email customer
                </button>
              )}
            </>
          )}
        </div>
      )}
      <p role="status" className="mt-3">
        {message}
      </p>
    </article>
  )
}
