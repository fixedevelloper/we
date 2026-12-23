'use client'
import { formatMoney } from '@/lib/api/format'
import type { Dashboard } from '@/lib/api/types'
import ReactApexChart from 'react-apexcharts'
import { Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
import { activityChart, amountOf, feesChart } from '../data'

const sum = (values: string[]) => values.reduce((t, v) => t + amountOf(v), 0)

const Statistics = ({ dashboard }: { dashboard: Dashboard }) => {
  const { months, currency } = dashboard
  const money = (v: string | number) => formatMoney({ amount: String(v), currency })
  const activity = activityChart(months, currency)
  const fees = feesChart(months, currency)

  const figures = (items: [string, string][]) => (
    <dl className="wtc-figures mb-0">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )

  return (
    <Row>
      <Col xl={7}>
        <Card className="card-h-100">
          <CardHeader>
            <h2 className="header-title">Activité sur 12 mois</h2>
          </CardHeader>
          <CardBody className="px-0 pt-0">
            {figures([
              ['Transferts sur 12 mois', money(sum(months.map((m) => m.transferVolume)))],
              ['Recharges sur 12 mois', money(sum(months.map((m) => m.topUpVolume)))],
            ])}
            <div dir="ltr" className="px-2">
              <ReactApexChart options={activity} series={activity.series} height={300} type="line" />
            </div>
          </CardBody>
        </Card>
      </Col>
      <Col xl={5}>
        <Card className="card-h-100">
          <CardHeader>
            <h2 className="header-title">Frais perçus</h2>
          </CardHeader>
          <CardBody className="px-0 pt-0">
            {figures([
              ['Frais sur 12 mois', money(sum(months.map((m) => m.fees)))],
              ['Transferts payés', months.reduce((t, m) => t + m.transferCount, 0).toLocaleString('fr-FR')],
              ['Soldes des clients', money(dashboard.walletBalance)],
            ])}
            <div dir="ltr" className="px-2">
              <ReactApexChart options={fees} series={fees.series} height={300} type="bar" />
            </div>
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default Statistics
