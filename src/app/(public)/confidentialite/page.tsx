import logoDark from '@/assets/images/logo-dark.png'
import type { Metadata } from 'next'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { CONTACT, UPDATED_ON } from './contact'

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description: 'Les données que WetransfertCash collecte, à quoi elles servent, avec qui elles sont partagées et comment exercer vos droits.',
}

/**
 * Politique de confidentialité, publique et lisible sans JavaScript (voir AppProvidersWrapper).
 * Le texte décrit ce que font l'API, l'application et ce site : le mettre à jour avec eux.
 */
export default function PrivacyPage() {
  return (
    <main className="wtc-legal">
      <header>
        <Image src={logoDark} alt="WetransfertCash" priority />
        <h1>Politique de confidentialité</h1>
        <p className="text-muted mb-0">Dernière mise à jour : {UPDATED_ON}</p>
      </header>

      <p>
        Cette page explique quelles données WetransfertCash collecte quand vous utilisez l’application Android, une page de paiement ou une
        agence, pourquoi nous en avons besoin et ce que vous pouvez nous demander.
      </p>

      <Section title="Qui est responsable de vos données">
        <p>
          {CONTACT.company ?? 'WetransfertCash'} est responsable des données décrites ici.
          {CONTACT.address && <> Adresse : {CONTACT.address}.</>}
        </p>
        <ContactLines />
      </Section>

      <Section title="Les données que nous collectons">
        <ul>
          <li>
            <strong>Votre compte :</strong> nom, prénom, e-mail, téléphone, pays, mot de passe et, si vous l’ajoutez, votre photo. Le mot de
            passe est enregistré sous une forme qui ne permet pas de le relire.
          </li>
          <li>
            <strong>Votre identité :</strong> date de naissance, nationalité, sexe, civilité, profession, adresse, ainsi que les photos et la
            date d’expiration de votre pièce d’identité. Pour une entreprise : sa raison sociale, son activité et sa date d’enregistrement.
          </li>
          <li>
            <strong>Vos expéditeurs et bénéficiaires :</strong> identité, coordonnées, pièce d’identité, numéro de compte bancaire ou de mobile
            money. Prévenez ces personnes que vous nous transmettez leurs données.
          </li>
          <li>
            <strong>Vos opérations :</strong> transferts, recharges, retraits et liens de paiement, avec leur montant, leur date, leur motif,
            l’origine des fonds, votre lien avec le bénéficiaire et vos preuves de paiement.
          </li>
          <li>
            <strong>Si vous payez par un lien :</strong> votre nom et votre e-mail. Aucun compte n’est nécessaire.
          </li>
          <li>
            <strong>Données techniques :</strong> adresse IP, type d’appareil ou de navigateur, dates de connexion et, si vous activez les
            notifications, un identifiant qui permet de les envoyer à votre téléphone.
          </li>
        </ul>
        <p>
          L’application n’accède ni à votre position, ni à vos contacts, ni à vos SMS. Elle n’utilise que les photos que vous prenez ou choisissez
          vous-même pour votre pièce d’identité, votre profil ou une preuve de paiement.
        </p>
      </Section>

      <Section title="À quoi elles servent">
        <ul>
          <li>Créer votre compte, vous connecter et exécuter les opérations que vous demandez.</li>
          <li>Vérifier votre identité et respecter les règles qui s’appliquent aux transferts d’argent.</li>
          <li>Prévenir la fraude et protéger votre compte.</li>
          <li>Vous informer de l’état de vos opérations, vous envoyer vos reçus et vous répondre.</li>
        </ul>
        <p>Nous ne vendons pas vos données et nous n’affichons aucune publicité.</p>
      </Section>

      <Section title="Avec qui elles sont partagées">
        <ul>
          <li>
            <strong>Wace,</strong> le partenaire qui exécute les transferts, reçoit l’identité, les coordonnées et la pièce d’identité de
            l’expéditeur et du bénéficiaire, le compte ou le numéro à créditer, et les détails du transfert.
          </li>
          <li>
            <strong>La banque ou l’opérateur mobile</strong> du bénéficiaire reçoit ce qui est nécessaire pour verser l’argent.
          </li>
          <li>
            <strong>Google Firebase</strong> achemine les notifications vers votre téléphone.
          </li>
          <li>
            <strong>Nos prestataires techniques</strong> hébergent le service et acheminent nos messages.
          </li>
          <li>
            <strong>Les autorités,</strong> lorsque la loi nous y oblige.
          </li>
        </ul>
        <p>
          Dans notre équipe, chaque personne ne voit que les données utiles à sa fonction. Un transfert vers un autre pays implique d’envoyer des
          données dans ce pays ; nos prestataires peuvent aussi se trouver hors du vôtre.
        </p>
      </Section>

      <Section title="Combien de temps nous les gardons">
        <p>
          Nous gardons les données de votre compte tant qu’il est ouvert. Les pièces d’identité, les opérations et les journaux de sécurité sont
          ensuite conservés pendant la durée exigée par la loi, notamment pour la lutte contre le blanchiment. Le contenu des notifications envoyées
          est effacé après 90 jours.
        </p>
      </Section>

      <Section title="Comment nous les protégeons">
        <p>
          Les échanges avec nos serveurs sont chiffrés. Les numéros de compte, de mobile money et de pièce d’identité de vos contacts sont chiffrés
          dans notre base et n’apparaissent que partiellement à l’écran. Les photos de pièces d’identité sont stockées dans un espace
          privé.
        </p>
        <p>Ne communiquez jamais votre mot de passe : notre équipe ne vous le demandera pas.</p>
      </Section>

      <Section title="Vos droits">
        <p>
          Vous pouvez demander une copie de vos données, leur correction, leur suppression, ou vous opposer à certains usages. Dans l’application,
          « Mes informations » permet de corriger votre profil, et les réglages de votre téléphone permettent de couper les notifications.
        </p>
        <p>
          Pour supprimer votre compte ou toute autre demande, contactez-nous. Nous vérifierons d’abord votre identité. Certaines données doivent
          être conservées même après la fermeture du compte, lorsque la loi l’impose. Si notre réponse ne vous convient pas, vous pouvez saisir
          l’autorité de protection des données de votre pays.
        </p>
        <ContactLines />
      </Section>

      <Section title="Cookies">
        <p>
          Ce site utilise seulement les cookies nécessaires à la connexion du personnel et au bon affichage des pages. Il ne contient ni cookie
          publicitaire, ni outil de mesure d’audience.
        </p>
      </Section>

      <Section title="Mineurs">
        <p>Le service s’adresse aux personnes majeures.</p>
      </Section>

      <Section title="Modifications">
        <p>
          Si cette politique change, la nouvelle version est publiée ici avec sa date. Nous vous prévenons si le changement est important.
        </p>
      </Section>
    </main>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2>{title}</h2>
    {children}
  </section>
)

const ContactLines = () => (
  <p>
    {CONTACT.email && (
      <>
        E-mail : <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        <br />
      </>
    )}
    WhatsApp : <a href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, '')}`}>{CONTACT.whatsapp}</a>
  </p>
)
