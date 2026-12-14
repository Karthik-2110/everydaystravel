import { siteUrl } from '../../lib/seo'
import { reviewUrl } from '../../christmas/draw/sharing'
import { escapeHtml as esc } from '../quote/confirmation'

const draw = siteUrl + '/christmas/draw'
const terms = draw + '/terms'
const deadline = '11:59 pm UK time on 31 December 2026'
const font = 'Inter,Arial,sans-serif'
const table = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"'
const numberStyle = `font:600 17px/1.7 ${font};font-variant-numeric:tabular-nums;color:#841a2b`
const countLabel = (n: number) => `${n} lucky ${n === 1 ? 'seat' : 'seats'}`

function button(url: string, label: string, dark = false) {
  return `<a href="${esc(url)}" style="display:inline-block;background:${dark ? '#121624' : '#ebba6f'};color:${dark ? '#ffdda2' : '#101321'};border:1px solid #bd955b;padding:12px 20px;border-radius:32px;font:bold 15px ${font};text-decoration:none">${label}</a>`
}

function seatRows(groups: Map<number,number[]>) {
  return [...groups].map(([coach, seats], index) => {
    const label = `Coach ${coach}`
    const heading = 'font:bold 12px Arial;letter-spacing:1px;text-transform:uppercase;color:#625139;text-align:left'
    const numbers = seats.map(n => `<span style="display:inline-block;width:19%;text-align:center;${numberStyle}">${n}</span>`)
    const start = `<tr bgcolor="${index % 2 ? '#fff4dc' : '#f9ebcd'}">`
    if (seats.length <= 5) {
      return `${start}<th scope="row" width="27%" style="${heading};padding:7px 0 7px 10px">${label}</th><td style="font-size:0;text-align:left">${numbers.join('')}</td></tr>`
    }
    // Five seats per line on phones. Two groups fit side by side on desktop.
    const lines = []
    for (let i = 0; i < numbers.length; i += 5) {
      lines.push(`<div class="five" style="display:inline-block;width:50%;vertical-align:top">${numbers.slice(i,i+5).join('')}</div>`)
    }
    return `${start}<td colspan="2" style="padding:12px 8px;text-align:left;font-size:0">
      <div style="${heading};padding:0 6px 8px">${label} &nbsp; · &nbsp; ${seats.length} seats</div>${lines.join('')}</td></tr>`
  }).join('')
}

function actions(name: string | null) {
  const sender = name?.trim().split(/\s+/)[0] || ''
  const invite = draw + '/share' + (sender ? '#' + encodeURIComponent(sender) : '')
  return `<table ${table} bgcolor="#1a1d2a" style="border:1px solid #a1865e;border-radius:20px;box-shadow:0 10px 18px #070914">
    <tr><td class="art" width="31%" align="center" style="padding:16px"><img width="145" style="max-width:100%" src="${siteUrl}/email/draw-review.png" alt=""></td>
    <td class="copy" style="padding:20px 14px;text-align:left;color:#fff8e8;font:15px/1.5 ${font}">
    <strong style="font-size:21px">Tell us about your experience</strong>
    <p>Leave a Google review describing your journey, your driver and the service you received from Everydays Travel.</p>
    ${button(reviewUrl,'Leave a Google review')}</td></tr></table>
    <table role="presentation" width="93%" cellspacing="0" bgcolor="#161a29" style="margin:0 auto 20px;border:1px solid #826844;border-top:0;border-radius:0 0 18px 18px">
    <tr><td class="art" align="center" style="padding:12px"><img src="${siteUrl}/email/draw-invite.png" width="65" alt=""></td>
    <td class="copy" style="padding:14px 6px;color:#fff8e8;font:14px/1.4 ${font};text-align:left"><strong>Invite people to earn referral bonuses</strong><br>Share a personal invitation with friends and family.</td>
    <td class="copy" style="padding:14px">${button(invite,'Invite',true)}</td></tr></table>`
}

function ticket(name: string | null, code: string, count: number, groups?: Map<number,number[]>) {
  const first = name?.trim().split(/\s+/)[0]
  const greeting = (groups ? 'Congratulations' : 'Merry Christmas') + (first ? ', ' + first : '') + '!'
  const label = countLabel(count)
  const intro = groups
    ? 'You’re in the Everydays Travel Christmas Coach Draw for a share of £2,000 in coach hire credit.'
    : `Thank you for travelling with us this year. Choose ${label} for a chance to win a share of £2,000 in coach hire credit.`
  const closing = groups
    ? `Entries close at ${deadline}. We’ll email you if you win.`
    : `Confirm your selection by ${deadline}. You have 10 minutes from your first pick to confirm.${count > 1 ? ' Choose all ' + count + ' seats before confirming.' : ''}`
  const title = (groups ? 'Your ' : '') + label
  const action = groups ? 'View my entry' : 'Choose my seats'
  const instruction = 'Copy this ID'
  const help = groups ? 'Enter this ID to see your confirmed seats.' : 'Tap “Choose my seats”, then paste your ID into the Client ID field.'
  const text = [greeting,intro,title,...[...(groups ?? [])].map(([c,ns]) => `Coach ${c}: ${ns.join(', ')}`),
    groups ? 'Private invitation ID: ' + code : instruction + '\n' + code,help,action + ': ' + draw,closing,
    ...(groups ? ['Leave a Google review: ' + reviewUrl, 'Invite friends: ' + draw + '/share#' + encodeURIComponent(first || '')] : []),
    'Keep your ID private. For help, reply to this email.', 'Draw terms: ' + terms].join('\n\n')
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>@media(max-width:580px){.five{width:100%!important}.art,.copy{display:block!important;width:auto!important;text-align:center!important;padding:12px!important}.art img{max-width:94px!important}.inner{padding:18px 10px!important}}</style></head>
  <body style="margin:0;background:#080b15"><table ${table} bgcolor="#080b15"><tr><td align="center">
  <table ${table} bgcolor="#101423" style="max-width:640px;text-align:center">
  <tr><td align="center" style="padding:18px"><img src="${siteUrl}/email/everydays-travel-logo.png" width="124" alt="Everydays Travel"></td></tr>
  <tr><td><img src="${siteUrl}/email/draw-fleet.jpg" width="640" style="display:block;width:100%;height:auto;border-bottom:2px solid #ebba6f" alt="The Everydays Travel coach fleet"></td></tr>
  <tr><td class="inner" align="center" style="padding:26px;color:#fff8e8;font:16px/1.5 ${font}">
  <div style="font:bold 11px Arial;letter-spacing:2px;color:#efc47f">✦ &nbsp; ${groups ? 'ENTRY CONFIRMED' : 'A CHRISTMAS INVITATION'} &nbsp; ✦</div>
  <h1 style="font:italic 34px Georgia,serif;margin:12px 0">${esc(greeting)}</h1><p>${intro}</p>
  <table ${table} bgcolor="#fff4dc" style="border-radius:18px;margin:20px auto;text-align:center">
  <tr><td bgcolor="#87182a" style="padding:14px 4px;border-radius:18px 18px 0 0;font:bold 12px Arial;color:#ffedc9;letter-spacing:1px">❄ &nbsp; CHRISTMAS COACH DRAW · 2026 &nbsp; ❄</td></tr>
  <tr><td style="color:#37241c;padding:16px 0;font:italic 16px Georgia,serif"><h2 style="font:italic 28px Georgia,serif;margin:0 0 6px">${title}</h2>✦ Each seat is one entry ✦</td></tr>
  ${groups ? `<tr><td><table width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><colgroup><col width="27%"><col width="73%"></colgroup>${seatRows(groups)}</table></td></tr>` : ''}
  <tr><td style="border-top:2px dashed #d9bf90;padding:18px 8px;color:#625139;font:14px/1.5 ${font};border-radius:0 0 18px 18px">
  ${groups ? `<strong style="font-size:11px;letter-spacing:1px">PRIVATE INVITATION ID</strong>
  <div style="${numberStyle};overflow-wrap:anywhere">${esc(code)}</div>${help}<br><br>` :
    `<strong style="display:block;font:bold 18px/1.35 ${font};color:#81182a">${instruction}</strong>
    <div style="margin:12px auto;padding:11px 6px;max-width:320px;background:#fffcf4;border:2px dashed #b78547;border-radius:10px;${numberStyle};color:#161a29;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${esc(code)}</div>
    <p style="max-width:360px;margin:0 auto 16px;font:500 15px/1.5 ${font};color:#37241c">${help}</p>`}
  ${button(draw,action,!!groups)}</td></tr></table>
  <p style="font-size:14px;margin:18px 0 24px">${closing}</p>
  ${groups ? actions(name) : '<p style="font:italic 20px Georgia;color:#efc47f">Warm wishes,<br>The Everydays Travel Team</p>'}
  <p style="font-size:13px;color:#cccdd6">Keep your invitation ID private. For help, reply to this email.</p>
  <a href="${terms}" style="font-size:13px;color:#efc47f">Draw terms and conditions</a>
  </td></tr></table></td></tr></table></body></html>`
  return { subject: groups ? 'You’re in! Your Christmas Coach Draw seats are confirmed' :
    `${first ? first + ', choose' : 'Choose'} your ${label} this Christmas!`, html, text }
}

export function invitationEmail(name: string, code: string, allowance: number) {
  return ticket(name, code, allowance)
}

export function receiptEmail(name: string | null, seats: number[], code: string) {
  const groups = new Map<number,number[]>()
  for (const n of [...seats].sort((a,b) => a-b)) {
    const coach = Math.ceil(n / 50)
    if (!groups.has(coach)) groups.set(coach, [])
    groups.get(coach)!.push(n)
  }
  return ticket(name, code, seats.length, groups)
}
