'use client'
import React, { useEffect, useState } from 'react'
import debounce from 'lodash.debounce'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Alert, Badge, Button, Card, CardFooter, CardHeader, Form, Table } from 'react-bootstrap'
import { useSession } from 'next-auth/react'
import { useFetchData } from '@/hooks/useFetchData'
import { useApi } from '@/hooks/useApi'
import { useNotificationContext } from '@/context/useNotificationContext'
import API_ENDPOINTS from '../../../(other)/api/Constant'
import Paginator from '@/components/Paginator'
import { ApiError } from '@/lib/api/http'
import { formatDateTime, formatMoney, WITHDRAWAL_STATUS_LABELS } from '@/lib/api/format'
import { parseRoles } from '@/assets/data/route-roles'
import type { Money, Page } from '@/lib/api/types'

type Withdrawal = {
  id: string
  reference: string
  customer: { id?: string; displayName?: string }
  method: 'MOBILE_MONEY' | 'BANK'
  provider: string
  destinationMasked: string
  destination?: string
  amount: Money
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'REJECTED'
  decisionNote?: string
  createdAt: string
  decidedAt?: string
  claimedBy?: string
  claimedByMe: boolean
}

type Action = 'start' | 'release' | 'complete' | 'reject'

const DONE: Record<Action, string> = {
  start: 'Retrait pris en charge : le numéro complet est affiché.',
  release: 'Retrait remis en attente',
  complete: 'Retrait marqué comme versé',
  reject: 'Retrait refusé : le client est recrédité',
}

/**
 * Un retrait se prend en charge AVANT de verser l'argent : le numéro complet n'est alors visible que par cette personne,
 * et personne d'autre ne peut le refuser (donc recréditer le client) pendant le versement.
 */
const WithdrawalCard: React.FC = () => {
  const api = useApi()
  const { data: session } = useSession()
  const { showNotification } = useNotificationContext()
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('')
  const isSuperAdmin = parseRoles(session?.user?.roles).includes('super_admin')

  useEffect(() => {
    const handler = debounce(() => setDebouncedSearch(search), 500)
    handler()
    return () => handler.cancel()
  }, [search])
  useEffect(() => setPage(0), [debouncedSearch, status])

  const { data, loading, error, refetch } = useFetchData<Page<Withdrawal>>(API_ENDPOINTS.WITHDRAWALS, {
    page,
    size: 10,
    search: debouncedSearch,
    status,
    sort: 'createdAt,desc',
  })

  const act = async (w: Withdrawal, action: Action) => {
    let body: Record<string, string> | undefined
    const amount = formatMoney(w.amount)
    if (action === 'complete') {
      if (!window.confirm(`Confirmez-vous avoir versé ${amount} sur le ${w.destination} ? Cette action est définitive.`)) return
      body = {}
    } else if (action === 'release') {
      if (!window.confirm(`Remettre ${w.reference} en attente ? Vérifiez d'abord que RIEN n'a été versé.`)) return
    } else if (action === 'reject') {
      const reason = window.prompt(`Refuser ${w.reference} recrédite le client de ${amount}. Ne refusez que si rien n'a été versé.\nMotif (5 caractères minimum) :`)?.trim()
      if (!reason) return
      body = { reason }
    }
    setBusy(true)
    try {
      await api.post(`${API_ENDPOINTS.WITHDRAWALS}/${w.id}/${action}`, body)
      showNotification({ message: DONE[action], variant: 'success' })
    } catch (e) {
      showNotification({ message: e instanceof ApiError ? e.fullMessage : 'Erreur inattendue', variant: 'danger' })
    } finally {
      // Relu aussi en cas d'erreur : quelqu'un d'autre a pu changer l'état du retrait.
      await refetch()
      setBusy(false)
    }
  }

  const button = (w: Withdrawal, action: Action, label: string, variant: string) => (
    <Button size="sm" variant={variant} className="ms-1" disabled={busy} onClick={() => act(w, action)}>
      {label}
    </Button>
  )

  const items = data?.content ?? []
  return (
    <Card>
      <CardHeader className="border-bottom card-tabs d-flex flex-wrap align-items-center gap-2">
        <div className="flex-grow-1">
          <h4 className="header-title">Retraits des clients</h4>
          {data && (
            <p className="text-muted mb-0 small">
              {data.totalElements.toLocaleString('fr-FR')} retrait{data.totalElements > 1 ? 's' : ''}
              {(debouncedSearch || status) && ' correspondant aux filtres'}
            </p>
          )}
        </div>
        <Form.Select aria-label="Statut" style={{ width: 220 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(WITHDRAWAL_STATUS_LABELS).map(([code, s]) => (
            <option key={code} value={code}>
              {s.label}
            </option>
          ))}
        </Form.Select>
        <div className="position-relative">
          <input type="text" aria-label="Rechercher" value={search} onChange={(e) => setSearch(e.target.value)} className="form-control ps-4" placeholder="Référence, client, téléphone..." />
          <IconifyIcon icon="ri:search-line" className="position-absolute top-50 translate-middle-y start-0 ms-2" />
        </div>
      </CardHeader>
      <Alert variant="info" className="m-3 mb-0 small">
        Prenez un retrait en charge <strong>avant</strong> de verser l&apos;argent, puis marquez-le comme versé.
      </Alert>
      <div className="table-responsive">
        {loading && !data ? (
          <p className="p-3">Chargement...</p>
        ) : error ? (
          <p className="p-3 text-danger">❌ {error.message}</p>
        ) : (
          <Table className="table-hover mb-0">
            <thead className="bg-light-subtle">
              <tr>
                <th>Date</th>
                <th>Référence</th>
                <th>Client</th>
                <th>Destination</th>
                <th>Montant</th>
                <th>Statut</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-muted">
                    Aucun retrait.
                  </td>
                </tr>
              )}
              {items.map((w) => (
                <tr key={w.id}>
                  <td className="text-nowrap">{formatDateTime(w.createdAt)}</td>
                  <td className="text-nowrap">{w.reference}</td>
                  <td>{w.customer?.displayName || '-'}</td>
                  <td>
                    <div className={w.destination ? 'fw-semibold' : 'text-muted'}>{w.destination ?? w.destinationMasked}</div>
                    <div className="small text-muted">
                      {w.method === 'BANK' ? 'Banque' : 'Mobile money'} · {w.provider}
                    </div>
                  </td>
                  <td className="text-nowrap">{formatMoney(w.amount)}</td>
                  <td>
                    <Badge bg={WITHDRAWAL_STATUS_LABELS[w.status]?.variant ?? 'secondary'}>{WITHDRAWAL_STATUS_LABELS[w.status]?.label ?? w.status}</Badge>
                    {w.claimedBy && <div className="small text-muted">{w.claimedByMe ? 'par vous' : `par ${w.claimedBy}`}</div>}
                    {w.decisionNote && <div className="small text-muted">{w.decisionNote}</div>}
                  </td>
                  <td className="text-end text-nowrap">
                    {w.status === 'PENDING' && (
                      <>
                        {button(w, 'start', 'Prendre en charge', 'primary')}
                        {button(w, 'reject', 'Refuser', 'outline-danger')}
                      </>
                    )}
                    {w.status === 'PROCESSING' && w.claimedByMe && (
                      <>
                        {button(w, 'complete', 'Marquer versé', 'success')}
                        {button(w, 'release', 'Libérer', 'outline-secondary')}
                        {button(w, 'reject', 'Refuser', 'outline-danger')}
                      </>
                    )}
                    {w.status === 'PROCESSING' && !w.claimedByMe && isSuperAdmin && button(w, 'release', 'Libérer', 'outline-secondary')}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
      <CardFooter>
        <Paginator page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
      </CardFooter>
    </Card>
  )
}

export default WithdrawalCard
