'use client'
import logoDark from '@/assets/images/logo-dark.png'
import { formatDateTime, formatMoney } from '@/lib/api/format'
import { errorText, followPayment, isUuid, openPayLink, returnHost, startPayment, type PayableLink } from '@/lib/api/pay-links'
import Image from 'next/image'
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Alert, Button, Card, Form, Spinner } from 'react-bootstrap'

const ENDED: Record<string, { variant: string; title: string; text: string }> = {
  PAID: { variant: 'success', title: 'Lien déjà payé', text: 'Ce lien a été réglé. Il ne peut pas être payé une seconde fois.' },
  EXPIRED: { variant: 'warning', title: 'Lien expiré', text: 'Demandez un nouveau lien à la personne qui vous l’a envoyé.' },
  CANCELLED: { variant: 'secondary', title: 'Lien annulé', text: 'La personne qui a créé ce lien l’a annulé.' },
}

const FOLLOW_EVERY_MS = 4000

/**
 * Page du payeur, sans compte : la demande, son nom et son e-mail, puis la page du fournisseur. Au retour
 * (`?payment=…`), on attend la confirmation du serveur : le retour du navigateur ne prouve pas le paiement.
 */
const PayLinkPayment = ({ id }: { id: string }) => {
  const [link, setLink] = useState<PayableLink | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [paymentId, setPaymentId] = useState<string | null>(null)
  const [completed, setCompleted] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    try {
      setLink(await openPayLink(id))
    } catch (e) {
      setError(errorText(e))
    }
  }, [id])

  useEffect(() => {
    const returned = new URLSearchParams(window.location.search).get('payment')
    if (isUuid(returned)) setPaymentId(returned)
    void load()
  }, [load])

  useEffect(() => {
    if (!paymentId || completed) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    const check = async () => {
      try {
        const payment = await followPayment(id, paymentId)
        if (stopped) return
        if (payment.status !== 'PENDING') {
          await load()
          if (stopped) return
          if (payment.status === 'COMPLETED') {
            setCompleted(true)
          } else {
            setPaymentId(null)
            window.history.replaceState(null, '', window.location.pathname)
            setError('Le paiement n’a pas abouti. Vous pouvez réessayer.')
          }
          return
        }
      } catch {
        // coupure passagère : on réessaie au prochain passage
      }
      if (!stopped) timer = setTimeout(check, FOLLOW_EVERY_MS)
    }
    void check()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [id, paymentId, completed, load])

  const pay = async (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    setSending(true)
    setError(null)
    try {
      const payment = await startPayment(id, name.trim(), email.trim())
      if (payment.checkoutUrl) {
        window.location.assign(payment.checkoutUrl) // le bouton reste inactif jusqu'au changement de page
        return
      }
      setPaymentId(payment.id)
    } catch (e) {
      // Payé, expiré ou annulé entre-temps : la page doit montrer le nouvel état.
      openPayLink(id).then(setLink, () => undefined)
      setError(errorText(e))
    }
    setSending(false)
  }

  if (!link) {
    return (
      <Shell>
        {error ? (
          <div className="text-center">
            <Alert variant="danger">{error}</Alert>
            <Button variant="outline-primary" onClick={load}>
              Réessayer
            </Button>
          </div>
        ) : (
          <div className="text-center py-5">
            <Spinner animation="border" role="status" aria-label="Chargement" />
          </div>
        )}
      </Shell>
    )
  }

  const amount = formatMoney(link.amount)

  if (completed) {
    const host = returnHost(link.successUrl)
    return (
      <Shell>
        <div className="text-center mb-4" role="status">
          <h1 className="fs-20 text-success mb-2">Paiement réussi</h1>
          <div className="fs-24 fw-bold">{amount}</div>
          <p className="text-muted mb-0">versés à {link.payeeName}</p>
        </div>
        <Details link={link} />
        <p className="text-center text-muted mt-3 mb-0">Votre facture arrive par e-mail.</p>
        {host && (
          <a className="btn btn-primary w-100 mt-3" href={link.successUrl} rel="noreferrer">
            Retourner sur {host}
          </a>
        )}
      </Shell>
    )
  }

  const ended = ENDED[link.status]
  const host = returnHost(link.failureUrl)
  return (
    <Shell>
      <div className="text-center mb-4">
        <p className="text-muted mb-1">
          <strong className="text-body">{link.payeeName}</strong> vous demande
        </p>
        <h1 className="fs-24 fw-bold mb-0">{amount}</h1>
      </div>
      <Details link={link} />
      {paymentId ? (
        <div className="text-center mt-4" role="status">
          <Spinner animation="border" size="sm" className="me-2" aria-hidden />
          Confirmation du paiement en cours…
          <p className="text-muted fs-13 mt-2 mb-0">Vous pouvez fermer cette page : la facture vous sera envoyée par e-mail.</p>
        </div>
      ) : ended ? (
        <Alert variant={ended.variant} className="mt-3 mb-0">
          <strong>{ended.title}</strong>
          <br />
          {ended.text}
        </Alert>
      ) : (
        <Form onSubmit={pay} className="mt-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group className="mb-3" controlId="pay-name">
            <Form.Label>Votre nom</Form.Label>
            <Form.Control value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} pattern=".*\S.*" required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="pay-email">
            <Form.Label>Votre e-mail</Form.Label>
            <Form.Control type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={150} required />
            <Form.Text>Pour recevoir votre facture.</Form.Text>
          </Form.Group>
          <Button type="submit" className="w-100 py-2 fw-semibold" disabled={sending}>
            {sending ? 'Ouverture du paiement…' : `Payer ${amount}`}
          </Button>
          {host && (
            <a className="btn btn-link w-100 mt-2" href={link.failureUrl} rel="noreferrer">
              Retourner sur {host} sans payer
            </a>
          )}
        </Form>
      )}
    </Shell>
  )
}

const Shell = ({ children }: { children: ReactNode }) => (
  <main className="auth-bg d-flex min-vh-100 justify-content-center align-items-center p-3">
    <div className="w-100" style={{ maxWidth: 440 }}>
      <Card className="rounded-4 p-3 p-sm-4 mb-0">
        <div className="text-center mb-4">
          <Image src={logoDark} alt="WetransfertCash" height={26} />
        </div>
        {children}
      </Card>
      <p className="text-center text-muted fs-13 mt-3 mb-0">Vérifiez le nom et le montant avant de payer.</p>
      <p className="text-center fs-13 mt-1 mb-0">
        <a href="/confidentialite" target="_blank" rel="noreferrer">
          Politique de confidentialité
        </a>
      </p>
    </div>
  </main>
)

const Details = ({ link }: { link: PayableLink }) => (
  <dl className="border-top border-bottom py-2 mb-0">
    <Line label="Objet" value={link.description} />
    <Line label="Référence" value={link.reference} />
    {link.paidAt ? <Line label="Payé le" value={formatDateTime(link.paidAt)} /> : <Line label="Expire le" value={formatDateTime(link.expiresAt)} />}
  </dl>
)

const Line = ({ label, value }: { label: string; value: string }) => (
  <div className="d-flex justify-content-between gap-3 py-1">
    <dt className="text-muted fw-normal">{label}</dt>
    <dd className="mb-0 fw-semibold text-end text-break">{value}</dd>
  </div>
)

export default PayLinkPayment
