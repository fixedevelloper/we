import logo from '@/assets/images/logo-dark.png'

/**
 * Documents à imprimer (ou à enregistrer en PDF depuis la fenêtre d'impression), aux couleurs de la marque.
 * Les valeurs sont toujours posées en texte, jamais en HTML.
 */

const BRAND = 'WeTransferCash'

const BASE = `
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; color: #1f2a3a; font: 12px/1.45 Arial, Helvetica, sans-serif; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding-bottom: 12px; border-bottom: 2px solid #f15a21; }
  header img { height: 44px; width: auto; }
  h1 { margin: 0; color: #184684; font-size: 20px; }
  .muted { color: #5b6878; }
  footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #dde3eb; color: #5b6878; font-size: 10px; }
`

const REPORT = `
  @page { size: A4 landscape; margin: 12mm; }
  body { padding: 0; }
  header > div { text-align: right; }
  table { width: 100%; margin-top: 16px; border-collapse: collapse; font-size: 11px; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th { padding: 8px; background: #184684; color: #fff; text-align: left; }
  td { padding: 7px 8px; border-bottom: 1px solid #dde3eb; overflow-wrap: anywhere; }
  tbody tr:nth-child(even) td { background: #f5f7fb; }
  .num { text-align: right; white-space: nowrap; }
  .totals { margin-top: 14px; padding: 10px 14px; border-radius: 8px; background: #e8eef7; color: #184684; font-size: 13px; font-weight: 700; text-align: right; break-inside: avoid; }
  @media screen { body { max-width: 1100px; margin: 24px auto; padding: 0 16px; } }
`

const RECEIPT = `
  @page { margin: 8mm; }
  body { max-width: 320px; margin: 16px auto; }
  header { display: block; text-align: center; }
  h1 { margin-top: 10px; font-size: 15px; }
  .amount { margin: 16px 0; padding: 14px; border-radius: 10px; background: #e8eef7; color: #184684; font-size: 24px; font-weight: 700; text-align: center; }
  .amount small { display: block; margin-top: 4px; font-size: 12px; }
  dl { margin: 0; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 7px 0; border-bottom: 1px solid #dde3eb; }
  dt { color: #5b6878; }
  dd { margin: 0; font-weight: 700; text-align: right; }
  footer { border: 0; text-align: center; }
  @media print { body { margin: 0 auto; } }
`

type Child = Node | string

const open = (title: string, css: string, build: (el: (tag: string, className?: string, ...children: Child[]) => HTMLElement) => HTMLElement[]) => {
  const w = window.open('', '_blank', 'width=1000,height=720')
  if (!w) {
    window.alert("Autorisez les fenêtres de ce site pour imprimer le document.")
    return
  }
  const doc = w.document
  const el = (tag: string, className = '', ...children: Child[]) => {
    const node = doc.createElement(tag)
    if (className) node.className = className
    node.append(...children)
    return node
  }
  doc.documentElement.lang = 'fr'
  doc.title = title
  doc.head.append(el('style', '', BASE + css))
  const img = doc.createElement('img')
  img.alt = BRAND
  // Le logo doit être chargé, sinon il manque sur le papier.
  img.onload = img.onerror = () => {
    w.focus()
    w.print()
  }
  const [head, ...rest] = build(el)
  head.prepend(img)
  doc.body.append(head, ...rest)
  img.src = new URL(logo.src, window.location.origin).href
}

export type ReportColumn = { label: string; numeric?: boolean }

export type Report = {
  title: string
  /** Période ou filtres appliqués. */
  scope: string
  columns: ReportColumn[]
  rows: string[][]
  /** Nombre total d'éléments, quand la page affichée n'en montre qu'une partie. */
  total?: number
  summary?: string
}

export const printReport = ({ title, scope, columns, rows, total, summary }: Report) =>
  open(`${title} - ${BRAND}`, REPORT, (el) => {
    const cell = (tag: string, text: string, i: number) => el(tag, columns[i].numeric ? 'num' : '', text)
    const count = total !== undefined && total > rows.length ? `${rows.length} lignes sur ${total.toLocaleString('fr-FR')}` : `${rows.length} ligne${rows.length > 1 ? 's' : ''}`
    return [
      el('header', '', el('div', '', el('h1', '', title), el('div', 'muted', scope), el('div', 'muted', count))),
      el(
        'table',
        '',
        el('thead', '', el('tr', '', ...columns.map((c, i) => cell('th', c.label, i)))),
        el('tbody', '', ...rows.map((r) => el('tr', '', ...r.map((v, i) => cell('td', v, i))))),
      ),
      ...(summary ? [el('div', 'totals', summary)] : []),
      el('footer', '', `${BRAND} · Document établi le ${new Date().toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}`),
    ]
  })

export type Receipt = { title: string; reference: string; amount: string; status: string; rows: Array<[string, string]>; note: string }

export const printTicket = ({ title, reference, amount, status, rows, note }: Receipt) =>
  open(`Reçu ${reference}`, RECEIPT, (el) => [
    el('header', '', el('h1', '', title), el('div', 'muted', reference)),
    el('div', 'amount', amount, el('small', '', status)),
    el('dl', '', ...rows.map(([label, value]) => el('div', '', el('dt', '', label), el('dd', '', value)))),
    el('footer', '', note),
  ])

/** « Du … au … », ou « Toutes les dates ». */
export const periodLabel = (from: string, to: string) => {
  const d = (v: string) => new Date(`${v}T00:00:00`).toLocaleDateString('fr-FR')
  if (from && to) return `Du ${d(from)} au ${d(to)}`
  if (from) return `Depuis le ${d(from)}`
  if (to) return `Jusqu'au ${d(to)}`
  return 'Toutes les dates'
}
