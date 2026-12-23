import { formatDateTime, formatMoney, TOPUP_STATUS_LABELS } from '@/lib/api/format'
import type { CashTopUp } from './DeskCard'

/** Ouvre un reçu prêt à imprimer. Les valeurs sont posées en texte, jamais en HTML. */
export const printReceipt = (t: CashTopUp) => {
  const w = window.open('', '_blank', 'width=420,height=640')
  if (!w) {
    window.alert('Autorisez les fenêtres pour imprimer le reçu.')
    return
  }
  const doc = w.document
  doc.title = `Reçu ${t.reference}`
  doc.body.style.cssText = 'font-family:sans-serif;max-width:320px;margin:24px auto;color:#000'
  const add = (tag: string, text: string, css = '') => {
    const el = doc.createElement(tag)
    el.textContent = text
    el.style.cssText = css
    doc.body.appendChild(el)
  }
  add('h2', 'Transfert Cash', 'margin:0')
  add('p', 'Reçu de recharge en espèces', 'margin:4px 0 16px')
  add('p', formatMoney(t.amount), 'font-size:26px;font-weight:bold;margin:0 0 16px')
  const rows: Array<[string, string]> = [
    ['Référence', t.reference],
    ['Date', formatDateTime(t.createdAt)],
    ['Client', t.customerName],
    ['Agence', t.agencyName],
    ['Caissier', t.cashierName],
    ['Statut', t.status === 'PENDING' ? 'En attente de validation' : t.status === 'COMPLETED' ? 'Créditée' : (TOPUP_STATUS_LABELS[t.status]?.label ?? t.status)],
  ]
  rows.forEach(([label, value]) => add('p', `${label} : ${value}`, 'margin:6px 0'))
  add('p', 'Conservez ce reçu.', 'margin-top:20px;font-size:12px')
  w.focus()
  w.print()
}
