import PageTitle from '@/components/PageTitle'
import { Metadata } from 'next'
import PaymentChannelsCard from './components/PaymentChannelsCard'

export const metadata: Metadata = { title: 'Moyens de paiement' }

const Page = () => (
  <>
    <PageTitle title="Moyens de paiement" subTitle="Recharges" />
    <PaymentChannelsCard />
  </>
)

export default Page
