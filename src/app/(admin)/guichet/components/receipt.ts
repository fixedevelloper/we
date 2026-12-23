import { formatDateTime, formatMoney, TOPUP_STATUS_LABELS } from '@/lib/api/format'
import { printTicket } from '@/lib/print'
import type { CashTopUp } from './DeskCard'

/** Reçu de recharge en espèces remis au client par le guichet. */
export const printReceipt = (t: CashTopUp) =>
  printTicket({
    title: 'Reçu de recharge en espèces',
    reference: t.reference,
    amount: formatMoney(t.amount),
    status: t.status === 'PENDING' ? 'En attente de validation' : t.status === 'COMPLETED' ? 'Créditée' : (TOPUP_STATUS_LABELS[t.status]?.label ?? t.status),
    rows: [
      ['Date', formatDateTime(t.createdAt)],
      ['Client', t.customerName],
      ['Agence', t.agencyName],
      ['Caissier', t.cashierName],
    ],
    note: 'Conservez ce reçu. La référence identifie votre recharge.',
  })
