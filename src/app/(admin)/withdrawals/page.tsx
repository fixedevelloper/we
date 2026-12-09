import PageTitle from '@/components/PageTitle'
import { Metadata } from 'next'
import { Col, Row } from 'react-bootstrap'
import WithdrawalCard from './components/WithdrawalCard'

export const metadata: Metadata = { title: 'Retraits' }

const WithdrawalsPage = () => {
  return (
    <>
      <PageTitle title="Retraits" subTitle="Versement hors plateforme" />
      <Row>
        <Col xs={12}>
          <WithdrawalCard />
        </Col>
      </Row>
    </>
  )
}

export default WithdrawalsPage
