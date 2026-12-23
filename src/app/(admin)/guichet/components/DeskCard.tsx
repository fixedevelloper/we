'use client'
import React, { useRef, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardFooter, CardHeader, Col, Form, Row, Table } from 'react-bootstrap'
import Paginator from '@/components/Paginator'
import { useNotificationContext } from '@/context/useNotificationContext'
import { useApi } from '@/hooks/useApi'
import { useFetchData } from '@/hooks/useFetchData'
import { formatDateTime, formatMoney, TOPUP_STATUS_LABELS } from '@/lib/api/format'
import { ApiError, newIdempotencyKey } from '@/lib/api/http'
import type { Money, Page } from '@/lib/api/types'
import API_ENDPOINTS from '../../../(other)/api/Constant'
import { printReceipt } from './receipt'

type Desk = { agencyName: string; agencyCity: string; open: boolean; maxPerOperation: Money; remainingToday: Money; operationCount: number; expectedAmount: Money }
type DeskCustomer = { code: string; displayName: string; canTopUp: boolean; reason?: string }
export type CashTopUp = {
  id: string
  reference: string
  amount: Money
  status: string
  failureReason?: string
  createdAt: string
  customerName: string
  agencyName: string
  cashierName: string
}

const digits = (v: string) => v.replace(/\D/g, '')
const messageOf = (e: unknown) => (e instanceof ApiError ? e.fullMessage : 'Erreur inattendue')

/** Guichet du caissier : reconnaître le client, encaisser, puis arrêter la caisse. */
const DeskCard: React.FC = () => {
  const api = useApi()
  const { showNotification } = useNotificationContext()
  const [page, setPage] = useState(0)
  const desk = useFetchData<Desk>(API_ENDPOINTS.CASH_DESK)
  const operations = useFetchData<Page<CashTopUp>>(`${API_ENDPOINTS.CASH_DESK}/top-ups`, { page, size: 10 })
  const [code, setCode] = useState('')
  const [customer, setCustomer] = useState<DeskCustomer | null>(null)
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<CashTopUp | null>(null)
  const [counted, setCounted] = useState('')
  const [note, setNote] = useState('')
  // Une clé par encaissement voulu : après une coupure réseau, réessayer ne crédite pas deux fois.
  const key = useRef(newIdempotencyKey())

  const fail = (e: unknown) => showNotification({ message: messageOf(e), variant: 'danger' })
  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    try {
      await action()
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    setCode('')
    setCustomer(null)
    setAmount('')
    key.current = newIdempotencyKey()
  }

  const find = (e: React.FormEvent) => {
    e.preventDefault()
    setDone(null)
    run(async () => setCustomer(await api.get<DeskCustomer>(`${API_ENDPOINTS.CASH_DESK}/customers/${code}`)))
  }

  const currency = desk.data?.expectedAmount.currency ?? 'XAF'

  const credit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer) return
    if (!window.confirm(`Avez-vous reçu ${formatMoney({ amount, currency })} en espèces de ${customer.displayName} ?`)) return
    run(async () => {
      const result = await api.post<CashTopUp>(`${API_ENDPOINTS.CASH_DESK}/top-ups`, { customerCode: customer.code, amount }, key.current)
      setDone(result)
      reset()
      await Promise.all([desk.refetch(), operations.refetch()])
    })
  }

  const expected = Number(desk.data?.expectedAmount.amount ?? 0)
  const difference = counted === '' ? 0 : Number(counted) - expected

  const close = (e: React.FormEvent) => {
    e.preventDefault()
    if (!window.confirm('Arrêter la caisse ? Cette opération est définitive.')) return
    run(async () => {
      await api.post(`${API_ENDPOINTS.CASH_DESK}/closings`, { countedAmount: counted, ...(note.trim() ? { note: note.trim() } : {}) })
      showNotification({ message: 'Caisse arrêtée', variant: 'success' })
      setCounted('')
      setNote('')
      await Promise.all([desk.refetch(), operations.refetch()])
    })
  }

  if (desk.error) return <Alert variant="warning">{messageOf(desk.error)}</Alert>
  if (!desk.data) return <p>Chargement...</p>
  const d = desk.data
  const rows = operations.data?.content ?? []

  return (
    <Row>
      <Col lg={7}>
        <Card>
          <CardHeader className="border-bottom">
            <h4 className="header-title mb-1">Encaisser une recharge</h4>
            <p className="text-muted mb-0 small">
              {d.agencyName}, {d.agencyCity}
            </p>
          </CardHeader>
          <CardBody>
            {!d.open && <Alert variant="warning">Cette agence est fermée : vous pouvez seulement arrêter votre caisse.</Alert>}
            {done && (
              <Alert variant={done.status === 'COMPLETED' ? 'success' : 'warning'}>
                <div className="fw-semibold">
                  {done.status === 'COMPLETED'
                    ? `${formatMoney(done.amount)} crédités sur le compte de ${done.customerName}.`
                    : `${formatMoney(done.amount)} encaissés : un responsable doit valider avant le crédit.`}
                </div>
                <div className="small mb-2">Référence {done.reference}</div>
                <Button size="sm" variant="outline-dark" onClick={() => printReceipt(done)}>
                  Imprimer le reçu
                </Button>
              </Alert>
            )}
            {d.open && !customer && (
              <Form onSubmit={find}>
                <Form.Label htmlFor="code">Code client (8 chiffres, dans l&apos;application du client)</Form.Label>
                <div className="d-flex gap-2">
                  <Form.Control id="code" autoComplete="off" inputMode="numeric" value={code} onChange={(e) => setCode(digits(e.target.value).slice(0, 8))} />
                  <Button type="submit" disabled={busy || code.length !== 8}>
                    Rechercher
                  </Button>
                </div>
              </Form>
            )}
            {customer && (
              <Form onSubmit={credit}>
                <div className="border rounded p-3 mb-3">
                  <div className="small text-muted">Client {customer.code}</div>
                  <div className="fs-4 fw-semibold">{customer.displayName}</div>
                  <div className="small">Comparez ce nom avec la pièce d&apos;identité.</div>
                </div>
                {customer.canTopUp ? (
                  <>
                    <Form.Label htmlFor="amount">Montant reçu ({currency})</Form.Label>
                    <Form.Control
                      id="amount"
                      autoFocus
                      autoComplete="off"
                      inputMode="numeric"
                      value={amount}
                      onChange={(e) => {
                        setAmount(digits(e.target.value).replace(/^0+/, '').slice(0, 12))
                        key.current = newIdempotencyKey()
                      }}
                    />
                    {(Number(amount) > Number(d.maxPerOperation.amount) || Number(amount) > Number(d.remainingToday.amount)) && (
                      <div className="small text-warning-emphasis mt-1">Au-dessus de votre plafond : un responsable devra valider avant le crédit.</div>
                    )}
                  </>
                ) : (
                  <Alert variant="danger">{customer.reason}</Alert>
                )}
                <div className="d-flex gap-2 mt-3">
                  {customer.canTopUp && (
                    <Button type="submit" disabled={busy || !Number(amount)}>
                      Encaisser {Number(amount) > 0 && formatMoney({ amount, currency })}
                    </Button>
                  )}
                  <Button variant="light" disabled={busy} onClick={reset}>
                    Changer de client
                  </Button>
                </div>
              </Form>
            )}
          </CardBody>
        </Card>
      </Col>

      <Col lg={5}>
        <Card>
          <CardHeader className="border-bottom">
            <h4 className="header-title mb-0">Ma caisse</h4>
          </CardHeader>
          <CardBody>
            <dl className="row mb-3">
              <dt className="col-7 fw-normal text-muted">Opérations</dt>
              <dd className="col-5 text-end">{d.operationCount}</dd>
              <dt className="col-7 fw-normal text-muted">Montant attendu</dt>
              <dd className="col-5 text-end fw-semibold">{formatMoney(d.expectedAmount)}</dd>
              <dt className="col-7 fw-normal text-muted">Plafond par opération</dt>
              <dd className="col-5 text-end">{formatMoney(d.maxPerOperation)}</dd>
              <dt className="col-7 fw-normal text-muted">Reste sur 24 heures</dt>
              <dd className="col-5 text-end mb-0">{formatMoney(d.remainingToday)}</dd>
            </dl>
            {d.operationCount > 0 && (
              <Form onSubmit={close}>
                <Form.Label htmlFor="counted">Montant compté</Form.Label>
                <Form.Control id="counted" autoComplete="off" inputMode="numeric" value={counted} onChange={(e) => setCounted(digits(e.target.value).slice(0, 12))} />
                {difference !== 0 && (
                  <>
                    <div className="small text-danger my-1">Écart : {formatMoney({ amount: String(difference), currency })}</div>
                    <Form.Control aria-label="Explication de l'écart" placeholder="Expliquez l'écart" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
                  </>
                )}
                <Button type="submit" variant="outline-primary" className="mt-2" disabled={busy || counted === '' || (difference !== 0 && note.trim().length < 5)}>
                  Arrêter la caisse
                </Button>
              </Form>
            )}
          </CardBody>
        </Card>
      </Col>

      <Col xs={12}>
        <Card>
          <CardHeader className="border-bottom">
            <h4 className="header-title mb-0">Mes opérations</h4>
          </CardHeader>
          {operations.error ? (
            <p className="p-3 text-danger mb-0">{messageOf(operations.error)}</p>
          ) : (
            <div className="table-responsive">
              <Table className="table-hover text-nowrap mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Référence</th>
                    <th>Date</th>
                    <th>Client</th>
                    <th>Montant</th>
                    <th>Statut</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center text-muted">
                        {operations.loading ? 'Chargement...' : 'Aucune opération.'}
                      </td>
                    </tr>
                  )}
                  {rows.map((t) => (
                    <tr key={t.id}>
                      <td>{t.reference}</td>
                      <td>{formatDateTime(t.createdAt)}</td>
                      <td>{t.customerName}</td>
                      <td>{formatMoney(t.amount)}</td>
                      <td>
                        <Badge bg={TOPUP_STATUS_LABELS[t.status]?.variant ?? 'secondary'}>{TOPUP_STATUS_LABELS[t.status]?.label ?? t.status}</Badge>
                        {t.failureReason && <div className="small text-muted">{t.failureReason}</div>}
                      </td>
                      <td className="text-end">
                        <Button size="sm" variant="outline-secondary" onClick={() => printReceipt(t)}>
                          Reçu
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
          <CardFooter>
            <Paginator page={page} totalPages={operations.data?.totalPages ?? 1} onChange={setPage} />
          </CardFooter>
        </Card>
      </Col>
    </Row>
  )
}

export default DeskCard
