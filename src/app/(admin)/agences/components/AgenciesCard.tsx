'use client'
import React, { useState } from 'react'
import { Badge, Button, Card, CardFooter, CardHeader, Col, Form, Modal, Row, Table } from 'react-bootstrap'
import Paginator from '@/components/Paginator'
import { useNotificationContext } from '@/context/useNotificationContext'
import { useApi } from '@/hooks/useApi'
import { useFetchData } from '@/hooks/useFetchData'
import { formatDateTime, formatMoney } from '@/lib/api/format'
import { ApiError } from '@/lib/api/http'
import type { Country, Money, Page } from '@/lib/api/types'
import API_ENDPOINTS from '../../../(other)/api/Constant'

type Agency = { id: string; name: string; countryCode: string; city: string; address: string; phone?: string; openingHours?: string; active: boolean; cashierCount: number }
type Cashier = { userId: string; displayName: string; email: string; agencyId?: string; agencyName?: string }
type Closing = { id: string; agencyName: string; cashierName: string; operationCount: number; expected: Money; counted: Money; difference: Money; note?: string; createdAt: string }
type FormState = { id?: string; countryCode: string; name: string; city: string; address: string; phone: string; openingHours: string; active: boolean }

const EMPTY: FormState = { countryCode: 'CM', name: '', city: '', address: '', phone: '', openingHours: '', active: true }
const messageOf = (e: unknown) => (e instanceof ApiError ? e.fullMessage : 'Erreur inattendue')

/** Agences, caissiers et caisses arrêtées (permission AGENCY_MANAGE). */
const AgenciesCard: React.FC = () => {
  const api = useApi()
  const { showNotification } = useNotificationContext()
  const agencies = useFetchData<Agency[]>(API_ENDPOINTS.AGENCIES)
  const cashiers = useFetchData<Cashier[]>(API_ENDPOINTS.CASHIERS)
  const countries = useFetchData<Country[]>(API_ENDPOINTS.COUNTRIES)
  const [page, setPage] = useState(0)
  const closings = useFetchData<Page<Closing>>(API_ENDPOINTS.CASH_CLOSINGS, { page, size: 10 })
  const [form, setForm] = useState<FormState | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true)
    try {
      await action()
      showNotification({ message, variant: 'success' })
      return true
    } catch (e) {
      showNotification({ message: messageOf(e), variant: 'danger' })
      return false
    } finally {
      setBusy(false)
      await Promise.all([agencies.refetch(), cashiers.refetch()])
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return
    const { id, countryCode, active, ...details } = form
    details.phone = details.phone.replace(/[\s.-]/g, '')
    const ok = await run(
      () => (id ? api.put(`${API_ENDPOINTS.AGENCIES}/${id}`, { ...details, active }) : api.post(API_ENDPOINTS.AGENCIES, { ...details, countryCode })),
      'Agence enregistrée',
    )
    if (ok) setForm(null)
  }

  const field = (key: 'name' | 'city' | 'address' | 'phone' | 'openingHours', label: string, required = false, placeholder = '') => (
    <Form.Group className="mb-2" controlId={key}>
      <Form.Label>{label}</Form.Label>
      <Form.Control required={required} placeholder={placeholder} maxLength={key === 'address' || key === 'openingHours' ? 200 : 100} value={form?.[key] ?? ''} onChange={(e) => setForm((f) => f && { ...f, [key]: e.target.value })} />
    </Form.Group>
  )

  const list = agencies.data ?? []
  const people = cashiers.data ?? []
  const closed = closings.data?.content ?? []

  return (
    <Row>
      <Col xs={12}>
        <Card>
          <CardHeader className="border-bottom d-flex align-items-center">
            <h4 className="header-title mb-0 flex-grow-1">Agences</h4>
            <Button size="sm" onClick={() => setForm(EMPTY)}>
              Ajouter une agence
            </Button>
          </CardHeader>
          <div className="table-responsive">
            <Table className="mb-0 align-middle">
              <thead className="bg-light-subtle">
                <tr>
                  <th>Agence</th>
                  <th>Adresse</th>
                  <th>Horaires</th>
                  <th>Caissiers</th>
                  <th>État</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center text-muted">
                      {agencies.error ? messageOf(agencies.error) : agencies.data ? 'Aucune agence. Ajoutez la première pour ouvrir la recharge en espèces.' : 'Chargement...'}
                    </td>
                  </tr>
                )}
                {list.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="fw-semibold">{a.name}</div>
                      <small className="text-muted">
                        {a.city} ({a.countryCode})
                      </small>
                    </td>
                    <td>
                      {a.address}
                      {a.phone && <div className="small text-muted">{a.phone}</div>}
                    </td>
                    <td>{a.openingHours ?? '-'}</td>
                    <td>{a.cashierCount}</td>
                    <td>
                      <Badge bg={a.active ? 'success' : 'secondary'}>{a.active ? 'Ouverte' : 'Fermée'}</Badge>
                    </td>
                    <td className="text-end">
                      <Button size="sm" variant="outline-secondary" onClick={() => setForm({ ...a, phone: a.phone ?? '', openingHours: a.openingHours ?? '' })}>
                        Modifier
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card>
      </Col>

      <Col xs={12}>
        <Card>
          <CardHeader className="border-bottom">
            <h4 className="header-title mb-1">Caissiers</h4>
            <p className="text-muted mb-0 small">Pour ajouter un caissier, invitez-le dans Personnel avec le rôle Caissier.</p>
          </CardHeader>
          <div className="table-responsive">
            <Table className="mb-0 align-middle">
              <tbody>
                {people.length === 0 && (
                  <tr>
                    <td className="text-center text-muted">{cashiers.error ? messageOf(cashiers.error) : cashiers.data ? 'Aucun caissier.' : 'Chargement...'}</td>
                  </tr>
                )}
                {people.map((c) => (
                  <tr key={c.userId}>
                    <td>
                      <div className="fw-semibold">{c.displayName}</div>
                      <small className="text-muted">{c.email}</small>
                    </td>
                    <td style={{ width: 320 }}>
                      <Form.Select
                        aria-label={`Agence de ${c.displayName}`}
                        size="sm"
                        value={c.agencyId ?? ''}
                        disabled={busy}
                        onChange={(e) => {
                          const agencyId = e.target.value
                          run(() => api.put(`${API_ENDPOINTS.CASHIERS}/${c.userId}`, agencyId ? { agencyId } : {}), 'Caissier mis à jour')
                        }}>
                        <option value="">Sans agence</option>
                        {list
                          .filter((a) => a.active || a.id === c.agencyId)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.city})
                            </option>
                          ))}
                      </Form.Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card>
      </Col>

      <Col xs={12}>
        <Card>
          <CardHeader className="border-bottom">
            <h4 className="header-title mb-0">Caisses arrêtées</h4>
          </CardHeader>
          <div className="table-responsive">
            <Table className="mb-0 text-nowrap">
              <thead className="bg-light-subtle">
                <tr>
                  <th>Date</th>
                  <th>Agence</th>
                  <th>Caissier</th>
                  <th>Opérations</th>
                  <th>Attendu</th>
                  <th>Compté</th>
                  <th>Écart</th>
                </tr>
              </thead>
              <tbody>
                {closed.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-muted">
                      {closings.error ? messageOf(closings.error) : closings.data ? 'Aucune caisse arrêtée.' : 'Chargement...'}
                    </td>
                  </tr>
                )}
                {closed.map((c) => (
                  <tr key={c.id}>
                    <td>{formatDateTime(c.createdAt)}</td>
                    <td>{c.agencyName}</td>
                    <td>{c.cashierName}</td>
                    <td>{c.operationCount}</td>
                    <td>{formatMoney(c.expected)}</td>
                    <td>{formatMoney(c.counted)}</td>
                    <td className={Number(c.difference.amount) === 0 ? '' : 'text-danger fw-semibold'}>
                      {formatMoney(c.difference)}
                      {c.note && <div className="small fw-normal text-muted text-wrap">{c.note}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <CardFooter>
            <Paginator page={page} totalPages={closings.data?.totalPages ?? 1} onChange={setPage} />
          </CardFooter>
        </Card>
      </Col>

      <Modal show={form !== null} onHide={() => setForm(null)}>
        <Form onSubmit={save}>
          <Modal.Header closeButton>
            <Modal.Title as="h5">{form?.id ? "Modifier l'agence" : 'Ajouter une agence'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {!form?.id && (
              <Form.Group className="mb-2" controlId="countryCode">
                <Form.Label>Pays (il fixe la devise et ne changera plus)</Form.Label>
                <Form.Select value={form?.countryCode ?? ''} onChange={(e) => setForm((f) => f && { ...f, countryCode: e.target.value })}>
                  {(countries.data ?? []).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            )}
            {field('name', 'Nom', true)}
            {field('city', 'Ville', true)}
            {field('address', 'Adresse', true)}
            {field('phone', 'Téléphone', false, '+237600000000')}
            {field('openingHours', 'Horaires', false, 'Lun-Sam 8h-18h')}
            {form?.id && <Form.Check type="switch" id="active" label={form.active ? 'Agence ouverte' : 'Agence fermée'} checked={form.active} onChange={(e) => setForm((f) => f && { ...f, active: e.target.checked })} />}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setForm(null)}>
              Annuler
            </Button>
            <Button type="submit" disabled={busy}>
              Enregistrer
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Row>
  )
}

export default AgenciesCard
