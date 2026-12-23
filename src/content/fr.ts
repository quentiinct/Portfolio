import { LINKS } from "./links.ts";
import type { Content } from "./types.ts";

export const fr: Content = {
  locale: "fr",
  meta: {
    title: "Quentin Courtade, cybersécurité et pentest à Bordeaux",
    description:
      "Étudiant en Master informatique à Bordeaux, certifié eJPT. Write-ups de pentest, logiciels open source, et une alternance en cybersécurité à trouver.",
  },
  skipLink: "Aller au contenu",
  nav: {
    label: "Sections",
    items: [
      { href: "#writeups", label: "Write-ups" },
      { href: "#outils", label: "Logiciels" },
      { href: "#parcours", label: "Parcours" },
      { href: "#contact", label: "Contact" },
    ],
    otherLocale: { href: "/en", label: "Read this page in English", short: "EN" },
  },
  hero: {
    headline: ["Quentin", "Courtade"],
    role: "Cybersécurité et test d’intrusion",
    lead: "Étudiant en Master informatique à Bordeaux et certifié eJPT, j’attaque des machines d’entraînement, puis j’explique comment les réparer. Je cherche une alternance en cybersécurité.",
    contact: "Me contacter",
    writeups: "Lire les write-ups",
  },
  writeups: {
    title: "Une intrusion est une chaîne. Cassez‑la où vous voulez.",
    intro:
      "Voici trois de mes write-ups, maillon par maillon. Corrigez une faille : tout ce qui vient après devient hors d’atteinte.",
    chains: [
      {
        id: "cap",
        name: "Cap",
        source: "Hack The Box, Easy",
        summary: "D’un numéro dans une URL jusqu’au compte root d’un serveur Linux.",
        links: [
          {
            title: "Accès sans contrôle",
            weakness: "Changer le numéro dans l’adresse ouvre la capture réseau de quelqu’un d’autre.",
            code: "GET /data/0",
            fix: "Vérifier côté serveur que la capture appartient à la session.",
          },
          {
            title: "Mot de passe en clair",
            weakness: "La capture contient une session FTP, identifiant et mot de passe lisibles.",
            code: "tshark -r 0.pcap -Y ftp",
            fix: "Remplacer FTP par SFTP, qui chiffre l’échange.",
          },
          {
            title: "Mot de passe réutilisé",
            weakness: "Le même mot de passe ouvre aussi une session SSH.",
            code: "ssh nathan@10.129.75.17",
            fix: "Un secret par service, et des clés SSH.",
          },
          {
            title: "Privilège de trop",
            weakness: "Python a le droit de changer d’utilisateur : une ligne suffit.",
            code: "os.setuid(0)",
            fix: "Retirer la capability cap_setuid de Python.",
          },
        ],
        target: "root",
      },
      {
        id: "responder",
        name: "Responder",
        source: "Hack The Box, Very Easy",
        summary: "D’un sélecteur de langue jusqu’au compte administrateur d’un serveur Windows.",
        links: [
          {
            title: "Inclusion de fichier",
            weakness: "Le paramètre de langue charge n’importe quel fichier du serveur.",
            code: "?page=../../windows/…/hosts",
            fix: "N’accepter qu’une liste de pages connues.",
          },
          {
            title: "Authentification forcée",
            weakness: "Avec un partage réseau à la place du fichier, le serveur vient s’identifier chez l’attaquant.",
            code: "?page=//10.10.14.84/share",
            fix: "Bloquer le trafic SMB sortant au pare-feu.",
          },
          {
            title: "Mot de passe faible",
            weakness: "L’empreinte NetNTLMv2 capturée se casse hors ligne avec une liste publique.",
            code: "hashcat -m 5600 hash.txt",
            fix: "Imposer des mots de passe longs et inédits.",
          },
          {
            title: "Administration exposée",
            weakness: "WinRM répond à tout le monde et accepte le compte administrateur.",
            code: "evil-winrm -u administrator",
            fix: "Réserver WinRM aux postes de gestion.",
          },
        ],
        target: "Administrator",
      },
      {
        id: "timing",
        name: "Response timing",
        source: "PortSwigger, Practitioner",
        summary: "D’un temps de réponse un peu trop long jusqu’au compte d’un utilisateur.",
        links: [
          {
            title: "Blocage contournable",
            weakness: "Le site compte les échecs par adresse IP, mais croit celle que le client déclare.",
            code: "X-Forwarded-For: 1, 2, 3…",
            fix: "Se fier à l’IP de la connexion, jamais à un en-tête.",
          },
          {
            title: "Réponse trop bavarde",
            weakness: "Si le compte existe, le mot de passe est haché et la réponse tarde. Le délai trahit les noms valides.",
            code: "password=aaaaaaaa…",
            fix: "Hacher dans tous les cas, pour un temps constant.",
          },
          {
            title: "Force brute",
            weakness: "Un nom valide et aucun blocage : il ne reste qu’à dérouler la liste.",
            code: "HTTP 302 au lieu de 200",
            fix: "Exiger un second facteur.",
          },
        ],
        target: "le compte",
      },
    ],
    ui: {
      tabsLabel: "Choisir un write-up",
      fixLabel: "Correctif",
      applyFix: "Corriger ici",
      removeFix: "Retirer le correctif",
      reached: "Accès obtenu",
      safe: "Hors d’atteinte",
      readWriteup: "Lire le write-up complet",
      announceReached: "Aucun correctif : l’attaque aboutit, {target} est compromis.",
      announceFixed: "Maillon {link} corrigé : l’attaque s’arrête là, {target} est hors d’atteinte.",
    },
    all: "Tous mes write-ups sur GitHub",
    profiles: "Mes profils :",
  },
  tools: {
    title: "Je construis aussi mes propres logiciels.",
    intro: "Deux applications publiées, gratuites et open source.",
    feather: {
      name: "Feather",
      pitch:
        "Une dictée vocale pour Windows et Linux. Un raccourci, vous parlez, le texte s’écrit dans la fenêtre active. Tout est calculé sur votre machine.",
      facts: [
        { term: "180 à 330 ms", detail: "pour transcrire une phrase de huit secondes, avec une RTX 3060." },
        { term: "Aucun audio envoyé", detail: "ni compte, ni clé d’API, ni serveur distant." },
        { term: "Fenêtres cloisonnées", detail: "chaque canal IPC est déclaré, et la CSP n’autorise aucune origine distante." },
      ],
      stack: "Electron, whisper.cpp, CUDA",
      codeLabel: "Code de Feather",
      downloadLabel: "Télécharger Feather",
      imageAlt: "Fenêtre de réglages de Feather : choix du modèle de transcription, de la langue et de l’accélération GPU.",
    },
    firstcut: {
      name: "FirstCut",
      pitch:
        "Le dérush automatique pour Premiere Pro : il coupe les silences, montre la caméra de la personne qui parle, ajoute zooms et B‑rolls. Je m’en sers sur mes propres montages.",
      facts: [
        { term: "Rien n’est perdu", detail: "la séquence est dupliquée avant chaque modification." },
        { term: "Clés chiffrées", detail: "les clés d’API restent sur le PC, protégées par la session Windows." },
        { term: "Testé sans Premiere", detail: "la logique de montage tourne sur une timeline simulée, et GitHub Actions compile l’installateur." },
      ],
      stack: "JavaScript, ExtendScript, C#",
      codeLabel: "Code de FirstCut",
      downloadLabel: "Télécharger FirstCut",
      imageAlt: "Panneau de FirstCut dans Premiere Pro : la forme d’onde d’un rush, avec les silences détectés en rouge.",
    },
  },
  path: {
    title: "Formation et certifications",
    credentials: [
      {
        earned: true,
        title: "eJPT",
        issuer: "Junior Penetration Tester, INE",
        status: "Obtenue le 27 septembre 2026",
        detail: "Audit et test d’intrusion de machines, de réseaux et d’applications web.",
        link: { label: "Vérifier le certificat", href: LINKS.ejpt },
      },
      {
        earned: false,
        title: "Security+",
        issuer: "CompTIA, SY0-701",
        status: "En préparation",
        detail: "Menaces, architecture, opérations de sécurité et gestion du risque.",
      },
      {
        earned: false,
        title: "Master informatique",
        issuer: "Université de Bordeaux",
        status: "Première année en cours",
        detail: "Dans la continuité d’une licence d’informatique à Bordeaux.",
      },
    ],
    topicsTitle: "Ce que je travaille",
    topics: [
      { name: "Cybersécurité", detail: "test d’intrusion, sécurité réseau, cryptographie" },
      { name: "IA", detail: "apprentissage automatique, et ce qu’il change pour la sécurité" },
      { name: "Bas niveau", detail: "C, Linux" },
    ],
  },
  contact: {
    title: ["Une alternance,", "une mission,", "une question ?"],
    text: "Écrivez-moi, je suis basé à Bordeaux et ouvert au télétravail.",
    copy: "Copier l’adresse",
    copied: "Adresse copiée",
    copyFailed: "Copie impossible",
    elsewhere: "Ailleurs",
  },
};
