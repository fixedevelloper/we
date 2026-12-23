import { currentYear, developedBy } from '@/context/constants'

const Footer = () => (
  <footer className="footer">
    <div className="page-container text-muted small">
      © {currentYear} WetransfertCash · Réalisé par {developedBy}
    </div>
  </footer>
)

export default Footer
