import type { Metadata } from 'next'
import PayLinkPayment from './components/PayLinkPayment'

export const metadata: Metadata = {
  title: 'Payer',
  description: 'Paiement sécurisé par WetransfertCash',
  robots: { index: false, follow: false },
}

/** Page publique ouverte par le lien de paiement : aucune connexion au back-office n'est requise. */
export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PayLinkPayment id={id} />
}
