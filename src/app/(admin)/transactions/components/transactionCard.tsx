'use client'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import debounce from 'lodash.debounce'
import Link from 'next/link'
import { Button, Card, CardFooter, CardHeader, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Form, Modal, ModalBody, ModalFooter, ModalHeader, Table } from 'react-bootstrap'
import { useFetchData } from '@/hooks/useFetchData'
import API_ENDPOINTS from '../../../(other)/api/Constant'
import React, { useEffect, useState } from 'react'
import useModal from '../../../../hooks/useModal'
import Paginator from '@/components/Paginator'
import { periodLabel, printReport } from '@/lib/print'
import { formatDateTime, formatMoney, PROVIDER_LABELS, TRANSFER_KIND_LABELS, TRANSFER_STATUS_LABELS } from '@/lib/api/format'
import type { Page, PayoutProviderCode, TransferSummary } from '@/lib/api/types'

const TransactionsCard: React.FC = () => {
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [status, setStatus] = useState('')
  const [provider, setProvider] = useState('')
  const { isOpen, className, toggleModal, openModalWithClass } = useModal()

  useEffect(() => {
    const handler = debounce(() => setDebouncedSearch(search), 500)
    handler()
    return () => handler.cancel()
  }, [search])

  const { data, loading, error } = useFetchData<Page<TransferSummary>>(API_ENDPOINTS.TRANSFERS, { page, size, search: debouncedSearch, from, to, status, provider, sort: 'createdAt,desc' })
  useEffect(() => setPage(0), [debouncedSearch, from, to, status, provider, size])

  const transactions = data?.content ?? []

  const print = () => {
    // Totaux par devise (jamais additionner des devises différentes), transferts payés uniquement.
    const totals = new Map<string, number>()
    transactions
      .filter((t) => t.status === 'COMPLETED')
      .forEach((t) => totals.set(t.sourceAmount.currency, (totals.get(t.sourceAmount.currency) ?? 0) + Number(t.sourceAmount.amount)))
    printReport({
      title: 'Transferts',
      scope: [periodLabel(from, to), status && TRANSFER_STATUS_LABELS[status]?.label, provider && `Fournisseur : ${PROVIDER_LABELS[provider as PayoutProviderCode]}`, debouncedSearch && `Recherche : ${debouncedSearch}`].filter(Boolean).join(' · '),
      total: data?.totalElements,
      columns: [{ label: 'Référence' }, { label: 'Date' }, { label: 'Type' }, { label: 'Client' }, { label: 'Bénéficiaire' }, { label: 'Envoyé', numeric: true }, { label: 'Débité', numeric: true }, { label: 'Reçu', numeric: true }, { label: 'Statut' }],
      rows: transactions.map((t) => [
        t.reference,
        formatDateTime(t.createdAt),
        TRANSFER_KIND_LABELS[t.kind] ?? t.kind,
        t.customer?.displayName || t.senderName || '-',
        t.beneficiaryName || '-',
        formatMoney(t.sourceAmount),
        formatMoney(t.totalDebit),
        formatMoney(t.destinationAmount),
        TRANSFER_STATUS_LABELS[t.status]?.label ?? t.status,
      ]),
      summary: totals.size > 0 ? `Total envoyé, transferts payés de cette liste : ${[...totals].map(([currency, amount]) => formatMoney({ amount: String(amount), currency })).join(' · ')}` : undefined,
    })
  }

  return (
    <div>
      <Card>
        <CardHeader className="border-bottom card-tabs d-flex flex-wrap align-items-center gap-2">
          <div className="flex-grow-1">
            <h4 className="header-title">Transferts</h4>
            {data && (
              <p className="text-muted mb-0 small">
                {data.totalElements.toLocaleString('fr-FR')} transfert{data.totalElements > 1 ? 's' : ''}
                {(debouncedSearch || from || to || status || provider) && ' correspondant aux filtres'}
              </p>
            )}
          </div>
          <div className="d-flex flex-wrap flex-lg-nowrap gap-2">
            <div className="position-relative">
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="form-control ps-4" placeholder="Référence, nom..." />
              <IconifyIcon icon="ri:search-line" className="position-absolute top-50 translate-middle-y start-0 ms-2" />
            </div>
            <button className="btn btn-outline-dark" disabled={transactions.length === 0} onClick={print}>
              <IconifyIcon icon="ri:printer-line" className="me-1" />
              Imprimer
            </button>
            <Button onClick={() => openModalWithClass('')} className="btn btn-soft-primary">
              <IconifyIcon icon="ri:filter-line" className="me-1" />
              Filtrer
            </Button>
            <Link href="/transactions/add-transaction" className="btn btn-primary">
              <IconifyIcon icon="ri:add-line" className="me-1" />
              Ajouter
            </Link>
          </div>
        </CardHeader>

        <div className="table-responsive">
          {loading && !data ? (
            <p className="text-center p-3">Chargement...</p>
          ) : error ? (
            <p className="text-danger p-3">{error.message}</p>
          ) : (
            <Table className="table-hover text-nowrap mb-0">
              <thead className="bg-light-subtle">
                <tr>
                  <th>Référence</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Fournisseur</th>
                  <th>Client</th>
                  <th>Bénéficiaire</th>
                  <th>Montant envoyé</th>
                  <th>Total débité</th>
                  <th>Reçu</th>
                  <th>Statut</th>
                  <th className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="text-center text-muted">
                      Aucun transfert trouvé.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id}>
                      <td>{t.reference}</td>
                      <td>{formatDateTime(t.createdAt)}</td>
                      <td>{TRANSFER_KIND_LABELS[t.kind] ?? t.kind}</td>
                      <td>{PROVIDER_LABELS[t.provider ?? 'WACE']}</td>
                      <td>{t.customer?.displayName || t.senderName || '-'}</td>
                      <td>{t.beneficiaryName || '-'}</td>
                      <td>{formatMoney(t.sourceAmount)}</td>
                      <td>{formatMoney(t.totalDebit)}</td>
                      <td>{formatMoney(t.destinationAmount)}</td>
                      <td>
                        <span className={`badge bg-${TRANSFER_STATUS_LABELS[t.status]?.variant ?? 'secondary'}-subtle text-${TRANSFER_STATUS_LABELS[t.status]?.variant ?? 'secondary'}`}>
                          {TRANSFER_STATUS_LABELS[t.status]?.label ?? t.status}
                        </span>
                      </td>
                      <td className="text-center">
                        <div className="hstack gap-1 justify-content-end">
                          <Link href={`/transactions/${t.id}`} className="btn btn-soft-primary btn-sm btn-icon rounded-circle">
                            <IconifyIcon icon="ri:eye-line" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          )}
        </div>

        <CardFooter className="d-flex justify-content-between align-items-center">
          <Dropdown>
            <DropdownToggle as={'button'} className="btn btn-light dropdown-toggle" type="button">
              {size} par page
            </DropdownToggle>
            <DropdownMenu>
              {[10, 20, 50, 100].map((n) => (
                <DropdownItem key={n} onClick={() => setSize(n)}>
                  {n}
                </DropdownItem>
              ))}
            </DropdownMenu>
          </Dropdown>
          <Paginator page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
        </CardFooter>
      </Card>

      <Modal show={isOpen} onHide={toggleModal} dialogClassName={className}>
        <ModalHeader onHide={toggleModal} closeButton>
          <h4 className="modal-title">Filtrer les transferts</h4>
        </ModalHeader>
        <ModalBody>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Du</label>
              <Form.Control type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Au</label>
              <Form.Control type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="col-12">
              <label className="form-label">Statut</label>
              <Form.Select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">Tous</option>
                {Object.entries(TRANSFER_STATUS_LABELS).map(([code, s]) => (
                  <option key={code} value={code}>
                    {s.label}
                  </option>
                ))}
              </Form.Select>
            </div>
            <div className="col-12">
              <label className="form-label">Fournisseur</label>
              <Form.Select value={provider} onChange={(e) => setProvider(e.target.value)}>
                <option value="">Tous</option>
                {Object.entries(PROVIDER_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </Form.Select>
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setFrom('')
              setTo('')
              setStatus('')
              setProvider('')
              toggleModal()
            }}
          >
            Réinitialiser
          </Button>
          <Button variant="primary" onClick={toggleModal}>
            Fermer
          </Button>
        </ModalFooter>
      </Modal>

    </div>
  )
}

export default TransactionsCard
