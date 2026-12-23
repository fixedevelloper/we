import AppProvidersWrapper from '@/components/wrappers/AppProvidersWrapper'
import { DEFAULT_PAGE_TITLE } from '@/context/constants'
import type { Metadata } from 'next'
import { Nunito_Sans } from 'next/font/google'

import 'flatpickr/dist/flatpickr.min.css'
import '@/assets/scss/app.scss'

const font = Nunito_Sans({
  display: 'swap',
  style: ['normal'],
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--wtc-font',
})

export const metadata: Metadata = {
  title: {
    template: '%s | WetransfertCash',
    default: DEFAULT_PAGE_TITLE,
  },
  description: 'Back-office WetransfertCash',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" className={font.variable}>
      <body className={font.className}>
        <AppProvidersWrapper>{children}</AppProvidersWrapper>
      </body>
    </html>
  )
}
