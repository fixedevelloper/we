import PageTitle from '@/components/PageTitle'
import { Metadata } from 'next'
import PayoutRouting from './components/PayoutRouting'

export const metadata: Metadata = { title: 'Fournisseurs' }

const FournisseursPage = () => {
  return (
    <>
      <PageTitle title="Fournisseurs" subTitle="Qui exécute les envois, par pays et par canal" />
      <PayoutRouting />
    </>
  )
}

export default FournisseursPage
