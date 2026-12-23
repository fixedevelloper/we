'use client'
import logoDark from '@/assets/images/logo-dark.png'
import logo from '@/assets/images/logo.png'
import { currentYear } from '@/context/constants'
import Image from 'next/image'
import Link from 'next/link'
import useSignIn from './useSignIn'
import TextFormInput from '@/components/form/TextFormInput'
import {developedBy} from "../../../../../context/constants";
import Spinner from "../../../../../components/Spinner";
import React, { useEffect, useState } from 'react'
import { Alert } from 'react-bootstrap'

const Login = () => {
  const { loading, login, control, mfaRequired, restart } = useSignIn()
  // next-auth renvoie ici avec ?error=… : un code technique (CredentialsSignin…) ou le message de l'API.
  const [urlError, setUrlError] = useState<string | null>(null)
  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('error')
    if (!e) return
    setUrlError(/^[A-Za-z]+$/.test(e) ? (e === 'SessionRequired' ? 'Votre session a expiré, reconnectez-vous.' : 'Identifiants incorrects.') : e)
  }, [])
  return (
    <main className="wtc-auth">
      <aside className="wtc-auth-brand">
        <Image src={logo} alt="WetransfertCash" priority />
        <div>
          <h2 className="mb-3">Transferts, recharges et agences au même endroit.</h2>
          <p>Espace réservé au personnel de WetransfertCash. Chaque connexion est vérifiée et enregistrée.</p>
        </div>
        <p className="small">
          © {currentYear} WetransfertCash · Réalisé par {developedBy}
        </p>
      </aside>
      <section className="wtc-auth-form">
        <div>
          <Image src={logoDark} alt="WetransfertCash" className="wtc-auth-logo" priority />
          <h1 className="fs-24 mb-2">{mfaRequired ? 'Vérification en deux étapes' : 'Connexion au back-office'}</h1>
          <p className="text-muted mb-4">
            {mfaRequired
              ? "Saisissez le code à 6 chiffres affiché par votre application d'authentification."
              : 'Saisissez votre adresse e-mail et votre mot de passe.'}
          </p>
          {urlError && !mfaRequired && <Alert variant="danger" className="py-2">{urlError}</Alert>}
            <form onSubmit={login} action="/" className="mb-3">
              <div className="mb-3" hidden={mfaRequired}>
                <TextFormInput
                  control={control}
                  name="email"
                  placeholder="Votre adresse e-mail"
                  type="email"
                  autoComplete="username"
                  autoFocus
                  className="py-2"
                  label="E-mail"
                />
              </div>
              <div className="mb-3" hidden={mfaRequired}>
                <TextFormInput
                  control={control}
                  name="password"
                  type="password"
                  placeholder="Votre mot de passe"
                  autoComplete="current-password"
                  className="py-2"
                  label="Mot de passe"
                />
              </div>
              {mfaRequired && (
                <div className="mb-3">
                  <TextFormInput
                    control={control}
                    name="code"
                    placeholder="123456"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="one-time-code"
                    autoFocus
                    className="py-2"
                    label="Code de vérification"
                  />
                  <button type="button" className="btn btn-link p-0 mt-2" onClick={restart}>
                    Recommencer
                  </button>
                </div>
              )}
              <div className="text-end mb-3">
                <Link href="/auth/recover-password">
                  Mot de passe oublié ?
                </Link>
              </div>
              <div className="d-grid">
                <button disabled={loading} className="btn btn-primary btn-lg fw-semibold fs-15" type="submit">
                  {loading ? (
                      <>
                        <Spinner size="sm" color="light" className="me-2" /> Connexion...
                      </>
                  ) : (
                      <>
                        {mfaRequired ? 'Valider' : 'Se connecter'}
                      </>
                  )}
                </button>

              </div>
            </form>
            <p className="text-center fs-13 mb-0">
              <a href="/confidentialite">Politique de confidentialité</a>
            </p>
        </div>
      </section>
    </main>
  )
}

export default Login
