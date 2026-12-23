import PageTitle from '@/components/PageTitle'
import { Metadata } from 'next'
import AgenciesCard from './components/AgenciesCard'

export const metadata: Metadata = { title: 'Agences' }

const Page = () => (
  <>
    <PageTitle title="Agences" subTitle="Guichets et caissiers" />
    <AgenciesCard />
  </>
)

export default Page
