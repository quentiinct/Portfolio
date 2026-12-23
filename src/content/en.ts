import { LINKS } from "./links.ts";
import type { Content } from "./types.ts";

export const en: Content = {
  locale: "en",
  meta: {
    title: "Quentin Courtade, cybersecurity and pentesting in Bordeaux",
    description:
      "Computer science Master’s student in Bordeaux, eJPT certified. Pentest write-ups, open source software, and looking for a cybersecurity apprenticeship.",
  },
  skipLink: "Skip to content",
  nav: {
    label: "Sections",
    items: [
      { href: "#writeups", label: "Write-ups" },
      { href: "#outils", label: "Software" },
      { href: "#parcours", label: "Background" },
      { href: "#contact", label: "Contact" },
    ],
    otherLocale: { href: "/", label: "Lire cette page en français", short: "FR" },
  },
  hero: {
    headline: ["Quentin", "Courtade"],
    role: "Cybersecurity and pentesting",
    lead: "I’m a computer science Master’s student in Bordeaux, eJPT certified. I break into practice machines, then write up how to fix them. I’m looking for a cybersecurity apprenticeship.",
    contact: "Get in touch",
    writeups: "Read the write-ups",
  },
  writeups: {
    title: "An intrusion is a chain. Break it wherever you like.",
    intro: "Here are three of my write-ups, link by link. Fix one flaw and everything after it is out of reach.",
    chains: [
      {
        id: "cap",
        name: "Cap",
        source: "Hack The Box, Easy",
        summary: "From a number in a URL to root on a Linux server.",
        links: [
          {
            title: "No access check",
            weakness: "Changing the number in the address opens someone else’s network capture.",
            code: "GET /data/0",
            fix: "Check on the server that the capture belongs to the session.",
          },
          {
            title: "Password in clear text",
            weakness: "The capture holds an FTP session, username and password in plain sight.",
            code: "tshark -r 0.pcap -Y ftp",
            fix: "Replace FTP with SFTP, which encrypts the exchange.",
          },
          {
            title: "Reused password",
            weakness: "The same password also opens an SSH session.",
            code: "ssh nathan@10.129.75.17",
            fix: "One secret per service, and SSH keys.",
          },
          {
            title: "One privilege too many",
            weakness: "Python is allowed to switch users: one line is enough.",
            code: "os.setuid(0)",
            fix: "Remove the cap_setuid capability from Python.",
          },
        ],
        target: "root",
      },
      {
        id: "responder",
        name: "Responder",
        source: "Hack The Box, Very Easy",
        summary: "From a language picker to the administrator account of a Windows server.",
        links: [
          {
            title: "File inclusion",
            weakness: "The language parameter loads any file on the server.",
            code: "?page=../../windows/…/hosts",
            fix: "Only accept a list of known pages.",
          },
          {
            title: "Forced authentication",
            weakness: "Given a network share instead of a file, the server logs in to the attacker’s machine.",
            code: "?page=//10.10.14.84/share",
            fix: "Block outgoing SMB traffic at the firewall.",
          },
          {
            title: "Weak password",
            weakness: "The captured NetNTLMv2 hash cracks offline against a public wordlist.",
            code: "hashcat -m 5600 hash.txt",
            fix: "Require long passwords that appear in no list.",
          },
          {
            title: "Exposed administration",
            weakness: "WinRM answers anyone and accepts the administrator account.",
            code: "evil-winrm -u administrator",
            fix: "Restrict WinRM to management machines.",
          },
        ],
        target: "Administrator",
      },
      {
        id: "timing",
        name: "Response timing",
        source: "PortSwigger, Practitioner",
        summary: "From a response that takes slightly too long to a user’s account.",
        links: [
          {
            title: "Bypassable lockout",
            weakness: "The site counts failures per IP address, but trusts the one the client declares.",
            code: "X-Forwarded-For: 1, 2, 3…",
            fix: "Trust the connection’s IP, never a header.",
          },
          {
            title: "Talkative response",
            weakness: "If the account exists, the password gets hashed and the response is late. The delay gives valid names away.",
            code: "password=aaaaaaaa…",
            fix: "Hash in every case, so timing stays constant.",
          },
          {
            title: "Brute force",
            weakness: "A valid name and no lockout: all that’s left is to run the list.",
            code: "HTTP 302 instead of 200",
            fix: "Require a second factor.",
          },
        ],
        target: "the account",
      },
    ],
    ui: {
      tabsLabel: "Choose a write-up",
      fixLabel: "Fix",
      applyFix: "Fix it here",
      removeFix: "Remove the fix",
      reached: "Access gained",
      safe: "Out of reach",
      readWriteup: "Read the full write-up (in French)",
      announceReached: "No fix applied: the attack succeeds, {target} is compromised.",
      announceFixed: "Link {link} fixed: the attack stops there, {target} is out of reach.",
    },
    all: "All my write-ups on GitHub",
    profiles: "My profiles:",
  },
  tools: {
    title: "I build my own software too.",
    intro: "Two released apps, free and open source.",
    feather: {
      name: "Feather",
      pitch:
        "Voice dictation for Windows and Linux. Press a shortcut, speak, and the text lands in the active window. Everything is computed on your machine.",
      facts: [
        { term: "180 to 330 ms", detail: "to transcribe an eight-second sentence on an RTX 3060." },
        { term: "No audio sent", detail: "no account, no API key, no remote server." },
        { term: "Isolated windows", detail: "every IPC channel is declared, and the CSP allows no remote origin." },
      ],
      stack: "Electron, whisper.cpp, CUDA",
      codeLabel: "Feather source code",
      downloadLabel: "Download Feather",
      imageAlt: "Feather’s settings window: transcription model, language and GPU acceleration.",
    },
    firstcut: {
      name: "FirstCut",
      pitch:
        "Automatic rough cuts for Premiere Pro: it removes silences, switches to whoever is speaking, and adds zooms and B‑roll. I use it on my own edits.",
      facts: [
        { term: "Nothing is lost", detail: "the sequence is duplicated before every change." },
        { term: "Encrypted keys", detail: "API keys stay on the PC, protected by the Windows session." },
        { term: "Tested without Premiere", detail: "the editing logic runs on a simulated timeline, and GitHub Actions builds the installer." },
      ],
      stack: "JavaScript, ExtendScript, C#",
      codeLabel: "FirstCut source code",
      downloadLabel: "Download FirstCut",
      imageAlt: "The FirstCut panel in Premiere Pro: a clip’s waveform with detected silences in red.",
    },
  },
  path: {
    title: "Education and certifications",
    credentials: [
      {
        earned: true,
        title: "eJPT",
        issuer: "Junior Penetration Tester, INE",
        status: "Awarded on 27 September 2026",
        detail: "Auditing and penetration testing of hosts, networks and web applications.",
        link: { label: "Verify the certificate", href: LINKS.ejpt },
      },
      {
        earned: false,
        title: "Security+",
        issuer: "CompTIA, SY0-701",
        status: "In preparation",
        detail: "Threats, architecture, security operations and risk management.",
      },
      {
        earned: false,
        title: "Master’s in computer science",
        issuer: "University of Bordeaux",
        status: "First year in progress",
        detail: "Following a bachelor’s in computer science in Bordeaux.",
      },
    ],
    topicsTitle: "What I work on",
    topics: [
      { name: "Cybersecurity", detail: "penetration testing, network security, cryptography" },
      { name: "AI", detail: "machine learning, and where it meets security" },
      { name: "Low level", detail: "C, Linux" },
    ],
  },
  contact: {
    title: ["An apprenticeship,", "a project,", "a question?"],
    text: "Write to me. I’m based in Bordeaux and open to remote work.",
    copy: "Copy the address",
    copied: "Address copied",
    copyFailed: "Couldn’t copy",
    elsewhere: "Elsewhere",
  },
};
