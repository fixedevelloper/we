'use client'
import React, { useState } from 'react'
import { Badge, Button, Card, CardHeader, Form, Modal, Table } from 'react-bootstrap'
import { useNotificationContext } from '@/context/useNotificationContext'
import { useApi } from '@/hooks/useApi'
import { useFetchData } from '@/hooks/useFetchData'
import { ApiError } from '@/lib/api/http'
import type { Country } from '@/lib/api/types'
import API_ENDPOINTS from '../../../(other)/api/Constant'

type Channel = { id: string; countryCode: string; name: string; accountNumber: string; holder: string; details?: string; active: boolean }
type FormState = Omit<Channel, 'id' | 'details'> & { id?: string; details: string }

const EMPTY: FormState = { countryCode: 'CM', name: '', accountNumber: '', holder: '', details: '', active: true }
const messageOf = (e: unknown) => (e instanceof ApiError ? e.fullMessage : 'Erreur inattendue')

/** Numéros et comptes où les clients paient leurs recharges, pays par pays (permission REFERENCE_WRITE). */
const PaymentChannelsCard: React.FC = () => {
  const api = useApi()
  const { showNotification } = useNotificationContext()
  const channels = useFetchData<Channel[]>(API_ENDPOINTS.PAYMENT_CHANNELS)
  const countries = useFetchData<Country[]>(API_ENDPOINTS.COUNTRIES)
  const [form, setForm] = useState<FormState | null>(null)
  const [busy, setBusy] = useState(false)

  const list = channels.data ?? []
  const countryName = (code: string) => countries.data?.find((c) => c.code === code)?.name ?? code

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return
    const { id, countryCode, active, ...details } = form
    setBusy(true)
    try {
      await (id
        ? api.put(`${API_ENDPOINTS.PAYMENT_CHANNELS}/${id}`, { ...details, active })
        : api.post(API_ENDPOINTS.PAYMENT_CHANNELS, { ...details, countryCode }))
      showNotification({ message: 'Moyen de paiement enregistré', variant: 'success' })
      setForm(null)
      await channels.refetch()
    } catch (error) {
      showNotification({ message: messageOf(error), variant: 'danger' })
    } finally {
      setBusy(false)
    }
  }

  const field = (key: 'name' | 'accountNumber' | 'holder' | 'details', label: string, maxLength: number, placeholder: string) => (
    <Form.Group className="mb-2" controlId={key}>
      <Form.Label>{label}</Form.Label>
      <Form.Control
        required={key !== 'details'}
        placeholder={placeholder}
        maxLength={maxLength}
        value={form?.[key] ?? ''}
        onChange={(e) => setForm((f) => f && { ...f, [key]: e.target.value })}
      />
    </Form.Group>
  )

  return (
    <Card>
      <CardHeader className="border-bottom d-flex align-items-center gap-2">
        <div className="flex-grow-1">
          <h4 className="header-title mb-1">Où les clients paient leurs recharges</h4>
          <p className="text-muted mb-0 small">Chaque client voit les moyens de son pays, avec un bouton pour copier le numéro. Vérifiez bien chaque numéro : l&apos;argent y est envoyé.</p>
        </div>
        <Button size="sm" className="flex-shrink-0" onClick={() => setForm(EMPTY)}>
          Ajouter
        </Button>
      </CardHeader>
      <div className="table-responsive">
        <Table className="mb-0 align-middle">
          <thead className="bg-light-subtle">
            <tr>
              <th>Pays</th>
              <th>Moyen</th>
              <th>Numéro ou compte</th>
              <th>Titulaire</th>
              <th>État</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-muted">
                  {channels.error ? messageOf(channels.error) : channels.data ? 'Aucun moyen de paiement.' : 'Chargement...'}
                </td>
              </tr>
            )}
            {list.map((c) => (
              <tr key={c.id}>
                <td>{countryName(c.countryCode)}</td>
                <td>
                  <div className="fw-semibold">{c.name}</div>
                  {c.details && <small className="text-muted">{c.details}</small>}
                </td>
                <td className="font-monospace">{c.accountNumber}</td>
                <td>{c.holder}</td>
                <td>
                  <Badge bg={c.active ? 'success' : 'secondary'}>{c.active ? 'Visible' : 'Masqué'}</Badge>
                </td>
                <td className="text-end">
                  <Button size="sm" variant="outline-secondary" onClick={() => setForm({ ...c, details: c.details ?? '' })}>
                    Modifier
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <Modal show={form !== null} onHide={() => setForm(null)}>
        <Form onSubmit={save}>
          <Modal.Header closeButton>
            <Modal.Title as="h5">{form?.id ? `Modifier (${countryName(form.countryCode)})` : 'Ajouter un moyen de paiement'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {!form?.id && (
              <Form.Group className="mb-2" controlId="countryCode">
                <Form.Label>Pays des clients</Form.Label>
                <Form.Select value={form?.countryCode ?? ''} onChange={(e) => setForm((f) => f && { ...f, countryCode: e.target.value })}>
                  {(countries.data ?? []).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            )}
            {field('name', 'Opérateur ou banque', 60, 'Orange Money')}
            {field('accountNumber', 'Numéro, compte ou code marchand', 40, '699 00 00 00')}
            {field('holder', 'Nom du titulaire', 100, 'Nom affiché au client pendant le paiement')}
            {field('details', 'Précision (facultatif)', 300, 'Indiquez votre nom comme motif')}
            {form?.id && (
              <Form.Check
                type="switch"
                id="active"
                label={form.active ? 'Visible par les clients' : 'Masqué'}
                checked={form.active}
                onChange={(e) => setForm((f) => f && { ...f, active: e.target.checked })}
              />
            )}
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
    </Card>
  )
}

export default PaymentChannelsCard
