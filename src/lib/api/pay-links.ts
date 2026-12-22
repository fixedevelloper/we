import { ApiError, apiFetch } from './http'
import type { Money } from './types'

/** Lien de paiement tel que le voit le payeur (contrat `PayablePayLink`). */
export type PayableLink = {
  id: string
  reference: string
  payeeName: string
  amount: Money
  description: string
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED'
  expiresAt: string
  paidAt?: string
  successUrl?: string
  failureUrl?: string
}

export type LinkPayment = { id: string; status: 'PENDING' | 'COMPLETED' | 'FAILED'; checkoutUrl?: string }

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export const isUuid = (value: string | null): value is string => !!value && UUID.test(value)

export const openPayLink = async (id: string): Promise<PayableLink> => {
  // Adresse recopiée de travers : inutile d'interroger l'API.
  if (!isUuid(id)) throw new ApiError(404, 'PAY_LINK_NOT_FOUND', 'Lien de paiement introuvable.')
  return apiFetch<PayableLink>(`/pay-links/${id}`)
}

/** Ouvre le paiement, sans compte ; renvoie la page du fournisseur où payer. */
export const startPayment = (id: string, payerName: string, payerEmail: string) =>
  apiFetch<LinkPayment>(`/pay-links/${id}/payments`, { method: 'POST', body: { payerName, payerEmail } })

export const followPayment = (id: string, paymentId: string) => apiFetch<LinkPayment>(`/pay-links/${id}/payments/${paymentId}`)

/** Nom d'hôte d'une adresse de retour, ou null si elle n'est pas en https. */
export const returnHost = (url?: string): string | null => {
  try {
    const u = new URL(url ?? '')
    return u.protocol === 'https:' ? u.host : null
  } catch {
    return null
  }
}

export const errorText = (e: unknown): string =>
  e instanceof ApiError ? e.message : 'Connexion au service impossible. Vérifiez votre réseau puis réessayez.'
