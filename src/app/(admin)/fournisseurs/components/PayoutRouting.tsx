'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { Alert, Badge, Card, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import { useSession } from 'next-auth/react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useNotificationContext } from '@/context/useNotificationContext'
import API_ENDPOINTS from '../../../(other)/api/Constant'
import { ApiError, apiFetch } from '@/lib/api/http'
import { formatMoney, PROVIDER_LABELS } from '@/lib/api/format'
import type { Money, PayoutProviderCode } from '@/lib/api/types'

type Provider = { code: PayoutProviderCode; configured: boolean; reachable: boolean; balance?: Money; message?: string }
type Channel = 'MOBILE_MONEY' | 'BANK_TRANSFER'
type Route = {
  countryCode: string
  countryName: string
  currency: string
  mobileMoney: PayoutProviderCode
  bankTransfer: PayoutProviderCode
  operators: number
  operatorsReady: number
}

const CHANNEL_LABELS: Record<Channel, string> = { MOBILE_MONEY: 'Mobile Money', BANK_TRANSFER: 'Banque' }
const CODES: PayoutProviderCode[] = ['WACE', 'DIGIT']

/** Routage des envois : un fournisseur par pays de destination et par canal. Sans choix, Wace. */
const PayoutRouting: React.FC = () => {
  const { data: session } = useSession()
  const token = session?.accessToken
  const { showNotification } = useNotificationContext()
  const [routes, setRoutes] = useState<Route[] | null>(null)
  const [providers, setProviders] = useState<Provider[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState<{ title: string; variant: 'warning' | 'danger'; lines: string[] } | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    try {
      setRoutes(await apiFetch<Route[]>(API_ENDPOINTS.PAYOUT_ROUTES, { token }))
      setError(null)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Impossible de joindre l'API.")
    }
    try {
      setProviders(await apiFetch<Provider[]>(API_ENDPOINTS.PAYOUT_PROVIDERS, { token }))
    } catch {
      setProviders([])
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  const change = async (route: Route, channel: Channel, provider: PayoutProviderCode) => {
    if (!token) return
    const what = `${CHANNEL_LABELS[channel]} vers ${route.countryName}`
    if (!window.confirm(`${what} : confier les prochains envois à ${PROVIDER_LABELS[provider]} ?\n\nLes envois en cours restent chez leur fournisseur actuel.`)) return
    setSaving(`${route.countryCode}-${channel}`)
    setNotice(null)
    try {
      const result = await apiFetch<{ route: Route; warnings: string[] }>(`${API_ENDPOINTS.PAYOUT_ROUTES}/${route.countryCode}`, {
        method: 'PUT',
        token,
        body: { channel, provider },
      })
      setRoutes((all) => all?.map((r) => (r.countryCode === result.route.countryCode ? result.route : r)) ?? null)
      showNotification({ message: `${what} : ${PROVIDER_LABELS[provider]}`, variant: 'success' })
      if (result.warnings.length > 0) setNotice({ title: `${what} : à vérifier`, variant: 'warning', lines: result.warnings })
    } catch (e) {
      setNotice({ title: `${what} : choix refusé`, variant: 'danger', lines: [e instanceof ApiError ? e.fullMessage : 'Erreur inattendue'] })
    } finally {
      setSaving(null)
    }
  }

  const digitReady = providers?.some((p) => p.code === 'DIGIT' && p.configured) ?? false
  const shown = (routes ?? []).filter((r) => `${r.countryName} ${r.countryCode}`.toLowerCase().includes(search.trim().toLowerCase()))

  const choice = (route: Route, channel: Channel) => {
    const current = channel === 'MOBILE_MONEY' ? route.mobileMoney : route.bankTransfer
    return (
      <Form.Select
        size="sm"
        style={{ minWidth: 150 }}
        aria-label={`${CHANNEL_LABELS[channel]} vers ${route.countryName}`}
        value={current}
        disabled={saving !== null}
        onChange={(e) => change(route, channel, e.target.value as PayoutProviderCode)}
      >
        {CODES.map((code) => (
          <option key={code} value={code} disabled={code === 'DIGIT' && !digitReady && current !== 'DIGIT'}>
            {PROVIDER_LABELS[code]}
          </option>
        ))}
      </Form.Select>
    )
  }

  if (error && !routes) return <Alert variant="danger">{error}</Alert>

  return (
    <>
      <Row className="g-3 mb-3">
        {CODES.map((code) => {
          const p = providers?.find((x) => x.code === code)
          const state = !providers ? null : p?.reachable ? { v: 'success', t: 'Connecté' } : p?.configured ? { v: 'danger', t: 'Ne répond pas' } : { v: 'secondary', t: 'Non configuré' }
          return (
            <Col md={6} key={code}>
              <Card className="h-100 mb-0">
                <Card.Body className="d-flex align-items-start gap-3">
                  <span className={`avatar-lg rounded-3 d-flex align-items-center justify-content-center fs-28 bg-${state?.v ?? 'light'}-subtle text-${state?.v ?? 'muted'}`}>
                    <IconifyIcon icon="ri:route-line" />
                  </span>
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <h4 className="header-title mb-0">{PROVIDER_LABELS[code]}</h4>
                      {state ? <Badge bg={state.v}>{state.t}</Badge> : <Spinner size="sm" />}
                    </div>
                    {p?.balance && <div>Solde : <strong>{formatMoney(p.balance)}</strong></div>}
                    {p?.message && <small className="text-muted">{p.message}</small>}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          )
        })}
      </Row>

      {notice && (
        <Alert variant={notice.variant} dismissible onClose={() => setNotice(null)}>
          <strong>{notice.title}</strong>
          <ul className="mb-0 mt-1">{notice.lines.map((line) => <li key={line}>{line}</li>)}</ul>
        </Alert>
      )}

      <Card>
        <Card.Header className="border-bottom d-flex flex-wrap align-items-center gap-2">
          <div className="flex-grow-1">
            <h4 className="header-title">Routage par pays de destination</h4>
            <p className="text-muted mb-0 small">Un changement vaut pour les prochains envois seulement. En cas d&apos;échec, le client est remboursé ; l&apos;autre fournisseur n&apos;est jamais essayé automatiquement.</p>
          </div>
          <Form.Control style={{ maxWidth: 220 }} placeholder="Pays..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </Card.Header>
        <div className="table-responsive">
          <Table className="table-hover align-middle mb-0">
            <thead className="bg-light-subtle">
              <tr>
                <th>Pays</th>
                <th>Devise</th>
                <th>Mobile Money</th>
                <th>Opérateurs prêts</th>
                <th>Banque</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.countryCode}>
                  <td><strong>{r.countryName}</strong> <span className="text-muted">{r.countryCode}</span></td>
                  <td>{r.currency}</td>
                  <td>{choice(r, 'MOBILE_MONEY')}</td>
                  <td>
                    {r.operators === 0 ? <span className="text-muted">Aucun opérateur</span> : (
                      <Badge bg={r.operatorsReady === r.operators ? 'success' : r.operatorsReady === 0 ? 'danger' : 'warning'}>
                        {r.operatorsReady} / {r.operators}
                      </Badge>
                    )}
                  </td>
                  <td>{choice(r, 'BANK_TRANSFER')}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td colSpan={5} className="text-center text-muted py-4">{routes ? 'Aucun pays trouvé.' : 'Chargement...'}</td></tr>
              )}
            </tbody>
          </Table>
        </div>
      </Card>
    </>
  )
}

export default PayoutRouting
