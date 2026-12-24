'use client'
import React, { useState } from 'react'
import { Alert, Badge, Button, Card, Col, Form, Modal, Row, Table } from 'react-bootstrap'
import API_ENDPOINTS from '@/app/(other)/api/Constant'
import { useFetchData } from '@/hooks/useFetchData'
import { useApi } from '@/hooks/useApi'
import { useNotificationContext } from '@/context/useNotificationContext'
import { ApiError } from '@/lib/api/http'
import type { Country, Destination } from '@/lib/api/types'

type Organisation = { id: number; name: string }
type Edit = {
  account: Destination
  countryCode: string
  organisationId: string
  accountHolderName: string
  accountNumber: string
  swiftCode: string
  ifscCode: string
  routingNumber: string
  isDefault: boolean
}

const organisationOf = (d: Destination) => d.bank ?? d.mobileOperator
const isBank = (d: Destination) => d.kind === 'BANK_ACCOUNT'
const message = (e: unknown) => (e instanceof ApiError ? e.fullMessage : 'Erreur inattendue')

/** Comptes de réception d'un bénéficiaire : correction et suppression (permission CUSTOMER_WRITE côté API). Le client est prévenu. */
const AccountsCard: React.FC<{ partyId: string; accounts: Destination[]; countries: Country[]; onChanged: () => Promise<unknown> | void }> = ({
  partyId,
  accounts,
  countries,
  onChanged,
}) => {
  const api = useApi()
  const { showNotification } = useNotificationContext()
  const [edit, setEdit] = useState<Edit | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const organisations = useFetchData<Organisation[]>(
    edit ? `${API_ENDPOINTS.COUNTRIES}/${edit.countryCode}/${isBank(edit.account) ? 'banks' : 'mobile-operators'}` : '',
    {},
    edit !== null,
  )

  const open = (account: Destination) => {
    setError(null)
    setEdit({
      account,
      countryCode: account.countryCode,
      organisationId: String(organisationOf(account)?.id ?? ''),
      accountHolderName: account.accountHolderName ?? '',
      accountNumber: '',
      swiftCode: account.swiftCode ?? '',
      ifscCode: account.ifscCode ?? '',
      routingNumber: account.routingNumber ?? '',
      isDefault: Boolean(account.isDefault),
    })
  }

  const set = (k: 'organisationId' | 'accountHolderName' | 'accountNumber' | 'swiftCode' | 'ifscCode' | 'routingNumber') =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => edit && setEdit({ ...edit, [k]: e.target.value })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!edit) return
    const clean = (v: string) => v.trim() || undefined
    const organisation = Number(edit.organisationId)
    setBusy(true)
    setError(null)
    try {
      await api.put(`${API_ENDPOINTS.PARTIES}/${partyId}/destinations/${edit.account.id}`, {
        kind: edit.account.kind,
        countryCode: edit.countryCode,
        bankId: isBank(edit.account) ? organisation : undefined,
        mobileOperatorId: isBank(edit.account) ? undefined : organisation,
        accountHolderName: clean(edit.accountHolderName),
        accountNumber: clean(edit.accountNumber), // absent = numéro inchangé
        swiftCode: clean(edit.swiftCode),
        ifscCode: clean(edit.ifscCode),
        routingNumber: clean(edit.routingNumber),
        isDefault: edit.isDefault,
      })
      setEdit(null)
      showNotification({ message: 'Compte modifié. Le client est prévenu par e-mail.', variant: 'success' })
      await onChanged()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (d: Destination) => {
    const label = `${organisationOf(d)?.name ?? 'Banque à préciser'} ${d.accountNumberMasked}`
    if (!window.confirm(`Supprimer ce compte de réception ?\n${label}\n\nLes transferts déjà créés ne changent pas. Le client est prévenu par e-mail.`)) return
    setBusy(true)
    try {
      await api.delete(`${API_ENDPOINTS.PARTIES}/${partyId}/destinations/${d.id}`)
      showNotification({ message: 'Compte supprimé', variant: 'success' })
      await onChanged()
    } catch (err) {
      showNotification({ message: message(err), variant: 'danger' })
    } finally {
      setBusy(false)
    }
  }

  const text = (label: string, k: 'accountHolderName' | 'swiftCode' | 'ifscCode' | 'routingNumber', md = 6) => (
    <Col md={md}>
      <Form.Group controlId={`account-${k}`}>
        <Form.Label>{label}</Form.Label>
        <Form.Control value={edit?.[k] ?? ''} onChange={set(k)} />
      </Form.Group>
    </Col>
  )

  const bankEdit = edit !== null && isBank(edit.account)

  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header className="bg-light fw-bold small py-2">Comptes de réception</Card.Header>
      {accounts.length === 0 ? (
        <Card.Body className="text-muted">Aucun compte enregistré.</Card.Body>
      ) : (
        <Table responsive className="mb-0 small align-middle">
          <thead>
            <tr>
              <th>Banque ou opérateur</th>
              <th>Numéro</th>
              <th>Titulaire</th>
              <th>SWIFT</th>
              <th>Pays</th>
              <th className="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((d) => (
              <tr key={d.id}>
                <td>
                  {organisationOf(d)?.name ?? <span className="text-danger">{isBank(d) ? 'Banque à préciser' : 'Opérateur à préciser'}</span>}
                  {d.isDefault && <Badge bg="info" className="ms-2">Principal</Badge>}
                </td>
                <td>{d.accountNumberMasked}</td>
                <td>{d.accountHolderName ?? '-'}</td>
                <td>{d.swiftCode ?? '-'}</td>
                <td>{countries.find((c) => c.code === d.countryCode)?.name ?? d.countryCode}</td>
                <td className="text-end text-nowrap">
                  <Button size="sm" variant="outline-primary" className="me-2" disabled={busy} onClick={() => open(d)}>Modifier</Button>
                  <Button size="sm" variant="outline-danger" disabled={busy} onClick={() => remove(d)}>Supprimer</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Modal show={edit !== null} onHide={() => !busy && setEdit(null)} centered size="lg">
        <Form onSubmit={save}>
          <Modal.Header closeButton>
            <Modal.Title as="h5">Modifier le compte de réception</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {error && <Alert variant="danger" className="py-2">{error}</Alert>}
            {edit && !organisations.loading && organisations.data?.length === 0 && (
              <Alert variant="warning" className="py-2">
                {bankEdit ? 'Aucune banque' : 'Aucun opérateur'} pour ce pays : synchronisez-le dans « Pays » avant de modifier ce compte.
              </Alert>
            )}
            <Row className="g-3">
              <Col md={6}>
                <Form.Group controlId="account-country">
                  <Form.Label>Pays</Form.Label>
                  <Form.Select
                    value={edit?.countryCode ?? ''}
                    onChange={(e) => edit && setEdit({ ...edit, countryCode: e.target.value, organisationId: '' })}>
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group controlId="account-organisation">
                  <Form.Label>{bankEdit ? 'Banque' : 'Opérateur'}</Form.Label>
                  <Form.Select required value={edit?.organisationId ?? ''} onChange={set('organisationId')}>
                    <option value="">Choisir…</option>
                    {(organisations.loading ? [] : organisations.data ?? []).map((o) => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group controlId="account-number">
                  <Form.Label>{bankEdit ? 'IBAN ou numéro de compte' : 'Numéro de téléphone'} (actuel : {edit?.account.accountNumberMasked})</Form.Label>
                  <Form.Control value={edit?.accountNumber ?? ''} onChange={set('accountNumber')} placeholder="Laisser vide pour ne pas changer" autoComplete="off" />
                </Form.Group>
              </Col>
              {text('Titulaire', 'accountHolderName')}
              {bankEdit && text('Code SWIFT', 'swiftCode')}
              {bankEdit && text('Code IFSC (Inde)', 'ifscCode')}
              {bankEdit && text("Numéro d'acheminement", 'routingNumber')}
              {!edit?.account.isDefault && (
                <Col md={12}>
                  <Form.Check
                    type="checkbox"
                    id="account-default"
                    label="Compte principal du bénéficiaire"
                    checked={edit?.isDefault ?? false}
                    onChange={(e) => edit && setEdit({ ...edit, isDefault: e.target.checked })}
                  />
                </Col>
              )}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" disabled={busy} onClick={() => setEdit(null)}>Annuler</Button>
            <Button type="submit" disabled={busy}>Enregistrer</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Card>
  )
}

export default AccountsCard
