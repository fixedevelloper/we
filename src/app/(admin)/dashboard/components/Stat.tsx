'use client'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatMoney } from '@/lib/api/format'
import type { Dashboard } from '@/lib/api/types'
import ReactApexChart from 'react-apexcharts'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { ACCENT, amountOf, BRAND, seriesOf, sparkline } from '../data'

/** Évolution par rapport au mois précédent ; sans point de comparaison (mois précédent à zéro) on ne l'invente pas. */
const Delta = ({ current, previous }: { current: number; previous: number }) => {
  if (previous === 0) return <span className="text-nowrap">Aucune activité le mois dernier</span>
  const pct = ((current - previous) / previous) * 100
  const up = pct >= 0
  return (
    <>
      <span className={`${up ? 'text-success' : 'text-danger'} me-1`}>
        <IconifyIcon icon={up ? 'ri:arrow-up-line' : 'ri:arrow-down-line'} className="me-1" />
        {Math.abs(pct).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %
      </span>
      <span className="text-nowrap">par rapport au mois dernier</span>
    </>
  )
}

const Stat = ({ dashboard }: { dashboard: Dashboard }) => {
  const { months, currency } = dashboard
  const last = months[months.length - 1]
  const prev = months[months.length - 2]
  const money = (v: string) => formatMoney({ amount: v, currency })

  const cards = [
    {
      title: 'Transferts',
      value: money(last.transferVolume),
      current: amountOf(last.transferVolume),
      previous: prev ? amountOf(prev.transferVolume) : 0,
      color: BRAND,
      series: seriesOf(months, 'transferVolume'),
    },
    {
      title: 'Recharges',
      value: money(last.topUpVolume),
      current: amountOf(last.topUpVolume),
      previous: prev ? amountOf(prev.topUpVolume) : 0,
      color: ACCENT,
      series: seriesOf(months, 'topUpVolume'),
    },
    {
      title: 'Nouveaux clients',
      value: last.newCustomers.toLocaleString('fr-FR'),
      current: last.newCustomers,
      previous: prev?.newCustomers ?? 0,
      color: '#7a8aa0',
      series: seriesOf(months, 'newCustomers'),
    },
    {
      title: 'Frais perçus',
      value: money(last.fees),
      current: amountOf(last.fees),
      previous: prev ? amountOf(prev.fees) : 0,
      color: BRAND,
      series: seriesOf(months, 'fees'),
    },
  ]

  return (
    <Row className="row-cols-xl-4 row-cols-sm-2 row-cols-1">
      {cards.map((c) => {
        const options = sparkline(c.title, c.color, c.series)
        return (
          <Col key={c.title}>
            <Card className="wtc-kpi overflow-hidden">
              <CardBody>
                <div className="text-muted">{c.title}</div>
                <div className="wtc-kpi-value">{c.value}</div>
                <div className="text-muted small">
                  <Delta current={c.current} previous={c.previous} />
                </div>
              </CardBody>
              <div className="apex-charts">
                <ReactApexChart options={options} series={options.series} height={45} type="area" />
              </div>
            </Card>
          </Col>
        )
      })}
    </Row>
  )
}

export default Stat
