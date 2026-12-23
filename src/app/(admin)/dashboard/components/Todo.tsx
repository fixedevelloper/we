import Link from 'next/link'
import type { Dashboard } from '@/lib/api/types'

/** Ce qui attend l'équipe, avec un lien direct ; rien ne s'affiche quand tout est traité. */
const Todo = ({ dashboard }: { dashboard: Dashboard }) => {
  const { pendingTopUps, pendingWithdrawals, activeCustomers, customers } = dashboard
  const plural = (n: number, word: string) => `${n.toLocaleString('fr-FR')} ${word}${n > 1 ? 's' : ''}`
  return (
    <div className="wtc-todo">
      {pendingTopUps > 0 && <Link href="/recharges">{plural(pendingTopUps, 'recharge')} à valider</Link>}
      {pendingWithdrawals > 0 && <Link href="/withdrawals">{plural(pendingWithdrawals, 'retrait')} à verser</Link>}
      <span className="text-muted">
        {plural(activeCustomers, 'client')} actif{activeCustomers > 1 ? 's' : ''} sur {customers.toLocaleString('fr-FR')} · chiffres du mois en cours
      </span>
    </div>
  )
}

export default Todo
