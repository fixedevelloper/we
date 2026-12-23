import PageTitle from '@/components/PageTitle'
import { Metadata } from 'next'
import DeskCard from './components/DeskCard'

export const metadata: Metadata = { title: 'Guichet' }

const Page = () => (
  <>
    <PageTitle title="Guichet" subTitle="Recharges en espèces" />
    <DeskCard />
  </>
)

export default Page
