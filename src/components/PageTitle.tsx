import Link from 'next/link'

/** Titre de la page et fil d'Ariane ; « Accueil » mène au tableau de bord (ou au guichet pour un caissier). */
const PageTitle = ({ title, subTitle }: { title: string; subTitle?: string }) => (
  <div className="page-title-head">
    <nav aria-label="Fil d'Ariane" className="wtc-crumbs">
      <Link href="/dashboard">Accueil</Link>
      {subTitle && (
        <>
          <span aria-hidden="true">/</span>
          <span>{subTitle}</span>
        </>
      )}
    </nav>
    <h1 className="wtc-title">{title}</h1>
  </div>
)

export default PageTitle
