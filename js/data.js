/* =========================================================================
   data.js : SOURCE UNIQUE DE VÉRITÉ du portfolio
   -------------------------------------------------------------------------
   Pour ajouter une mission, une certification ou un lien de contact,
   modifie UNIQUEMENT ce fichier. Le reste du site se met à jour tout seul
   (cartes, compteurs, filtres, progression de lecture...).
   ========================================================================= */

window.PORTFOLIO = {
  profile: {
    firstName: "Bilal",
    lastName: "Berdjeghloul",
    birthDate: "2006-02-20", // l'âge est calculé automatiquement
    school: "INSTA Paris",
    schoolCity: "Paris 5e (75005)",
    diploma: "BTS SIO option SISR",
    year: "2ème année",
    bac: "Baccalauréat général",
    bacSchool: "Lycée Romain Rolland, Goussainville (95190)"
  },

  /* Liens de contact : laisse une valeur vide ("") pour masquer le bouton.
     Exemple : email: "prenom.nom@exemple.fr", linkedin: "https://www.linkedin.com/in/ton-profil" */
  contact: {
    email: "",
    linkedin: "",
    github: ""
  },

  /* Pages Notion d'origine : utilisées automatiquement comme solution de secours
     tant qu'un document n'a pas été déposé dans le dossier /docs du projet. */
  notion: {
    home: "https://stingy-zone-344.notion.site/Portfolio-72abb309fe904f0c87412030e10edf02",
    e5: "https://stingy-zone-344.notion.site/E5-536fbb1fe1fe4e3094fe10d517b2b30c",
    e6: "https://stingy-zone-344.notion.site/E6-dbd4450bc6674112aa1aeecca934952d",
    veille: "https://stingy-zone-344.notion.site/Veille-technologique-9bd5e4a80aca4337b951340f5aaddee1",
    certifications: "https://stingy-zone-344.notion.site/Certifications-5d82bba09bb241fb81a13b5dd6ed1dcd"
  },

  categories: {
    reseau: { label: "Réseau", color: "cyan" },
    securite: { label: "Sécurité", color: "red" },
    systeme: { label: "Systèmes & services", color: "amber" },
    supervision: { label: "Supervision", color: "green" }
  },

  projects: [
    {
      id: "E5-01",
      exam: "e5",
      category: "reseau",
      title: "Switch de niveau 3 et borne Wi-Fi dans un réseau local d'entreprise",
      summary: "Intégration d'un commutateur de niveau 3 et d'une borne Wi-Fi au sein d'un réseau local d'entreprise.",
      tags: ["Switch L3", "Wi-Fi", "LAN", "Réseau d'entreprise"],
      docs: [{ label: "Procédure de la mission", file: "docs/e5-01-switch-l3-borne-wifi.pdf", type: "PDF" }]
    },
    {
      id: "E5-02",
      exam: "e5",
      category: "reseau",
      title: "Mission Cisco WAN avec un switch L3",
      summary: "Instaurer la communication entre deux VLANs distincts via un switch de niveau 3.",
      tags: ["Cisco", "WAN", "Switch L3", "Inter-VLAN"],
      docs: [{ label: "Instaurer la communication entre deux VLANs via un switch L3", file: "docs/e5-02-cisco-wan-switch-l3.pdf", type: "PDF" }]
    },
    {
      id: "E5-03",
      exam: "e5",
      category: "securite",
      title: "Redondance avec CARP entre deux pfSense",
      summary: "Mise en place de la redondance de deux pare-feux pfSense grâce au protocole CARP.",
      tags: ["pfSense", "CARP", "Haute disponibilité", "Pare-feu"],
      docs: [{ label: "Procédure de la mission", file: "docs/e5-03-redondance-carp-pfsense.pdf", type: "PDF" }]
    },
    {
      id: "E5-04",
      exam: "e5",
      category: "reseau",
      title: "Mission Cisco : 2 VLANs",
      summary: "Instaurer la communication entre deux VLANs distincts sur une infrastructure Cisco.",
      tags: ["Cisco", "VLAN", "Inter-VLAN"],
      docs: [{ label: "Instaurer la communication entre deux VLANs distincts", file: "docs/e5-04-cisco-2-vlans.pdf", type: "PDF" }]
    },
    {
      id: "E5-05",
      exam: "e5",
      category: "systeme",
      title: "Partage SMB et accès SSH sécurisés",
      summary: "Déploiement d'un serveur Windows offrant un partage de fichiers SMB et un accès d'administration SSH, tests de robustesse depuis Kali Linux puis durcissement de la configuration.",
      tags: ["SMB", "SSH", "Windows", "Kali Linux", "Durcissement"],
      docs: [{ label: "Compte rendu : partage SMB et accès SSH", file: "docs/e5-05-partage-smb-acces-ssh.pdf", type: "PDF" }]
    },
    {
      id: "E5-06",
      exam: "e5",
      category: "supervision",
      title: "Supervision avec Zabbix",
      summary: "Supervision d'équipements avec Zabbix, en s'appuyant sur le protocole SNMP et les MIB.",
      tags: ["Zabbix", "SNMP", "MIB", "Monitoring"],
      docs: [{ label: "Compte rendu : supervision avec Zabbix, SNMP et MIB", file: "docs/e5-06-supervision-zabbix-snmp.pdf", type: "PDF" }]
    },
    {
      id: "E6-01",
      exam: "e6",
      category: "reseau",
      title: "Mission Cisco : 2 VLANs",
      summary: "Instaurer la communication entre deux VLANs distincts.",
      tags: ["Cisco", "VLAN", "Inter-VLAN", "Câblage"],
      situation: {
        contexte: "Faire communiquer deux ordinateurs.",
        competences: [
          "Savoir coder pour configurer les différentes machines",
          "Savoir câbler correctement",
          "Avoir le bon matériel"
        ],
        resultats: "Les 2 ordinateurs peuvent communiquer entre eux."
      },
      docs: [{ label: "Fiche descriptive de la mission", file: "docs/e6-01-fiche-descriptive.docx", type: "DOCX" }]
    },
    {
      id: "E6-02",
      exam: "e6",
      category: "securite",
      title: "VMware Workstation : Linux",
      summary: "Audit de sécurité d'un poste Windows depuis Kali Linux, dans un environnement virtualisé sous VMware Workstation.",
      tags: ["VMware Workstation", "Kali Linux", "Windows", "Audit de sécurité"],
      docs: [{ label: "Fiche descriptive : audit de sécurité Windows / Kali", file: "docs/e6-02-fiche-descriptive-audit-securite.docx", type: "DOCX" }]
    }
  ],

  /* Compétences de l'épreuve E5 (bloc 1, arrêté du 29 avril 2019 modifié) */
  e5Skills: [
    "Gérer le patrimoine informatique",
    "Répondre aux incidents et aux demandes d'assistance et d'évolution",
    "Développer la présence en ligne de l'organisation",
    "Travailler en mode projet",
    "Mettre à disposition des utilisateurs un service informatique",
    "Organiser son développement professionnel"
  ],

  /* Compétences de l'épreuve E6 (bloc 2, option SISR) */
  e6Skills: [
    "Concevoir une solution d'infrastructure réseau",
    "Installer, tester et déployer une solution d'infrastructure réseau",
    "Exploiter, dépanner et superviser une solution d'infrastructure réseau"
  ],

  certifications: [
    {
      title: "Networking Basics (Introduction réseau)",
      issuer: "Cisco Networking Academy",
      date: "2025-12-12",
      group: "reseau",
      img: "assets/certs/cisco-intro-reseau.png",
      details: [
        "Concepts de la communication réseau : types de réseaux, composants et connexions",
        "Importance des normes et protocoles",
        "Fonctionnement de la communication sur les réseaux Ethernet",
        "Adressage IPv4 et IPv6",
        "Interconnexion de réseaux par les routeurs",
        "Outils de test et de dépannage de la connectivité",
        "Configuration sécurisée d'un routeur sans fil et de ses clients"
      ]
    },
    {
      title: "Introduction à la cybersécurité",
      issuer: "Cisco Networking Academy",
      date: "2026-02-05",
      group: "reseau",
      img: "assets/certs/intro-cybersecurite.png"
    },
    {
      title: "Introduction à la méthode EBIOS Risk Manager",
      issuer: "MOOC : 100 % complété",
      group: "reseau",
      img: "assets/certs/ebios-rm.png",
      details: [
        "Principes de base d'une analyse de risques",
        "Identifier, évaluer et gérer les risques cyber"
      ]
    },
    { title: "Claude 101", issuer: "Anthropic", group: "ia", img: "assets/certs/claude-101.png" },
    { title: "Claude Platform 101", issuer: "Anthropic", group: "ia", img: "assets/certs/claude-platform-101.png" },
    { title: "Claude Code 101", issuer: "Anthropic", group: "ia", img: "assets/certs/claude-code.png" },
    { title: "Claude Code in Action", issuer: "Anthropic", group: "ia", img: "assets/certs/claude-code-in-action.png" },
    { title: "Introduction to Claude Cowork", issuer: "Anthropic", group: "ia", img: "assets/certs/claude-cowork.png" },
    { title: "Introduction to Model Context Protocol", issuer: "Anthropic", group: "ia", img: "assets/certs/mcp-intro.png" },
    { title: "Model Context Protocol: Advanced Topics", issuer: "Anthropic", group: "ia", img: "assets/certs/mcp-advanced.png" },
    { title: "AI Fluency for students", issuer: "Anthropic", group: "ia", img: "assets/certs/ai-fluency-students.png" },
    { title: "AI Fluency for educators", issuer: "Anthropic", group: "ia", img: "assets/certs/ai-fluency-educators.png" },
    { title: "AI Fluency for nonprofits", issuer: "Anthropic × GivingTuesday", group: "ia", img: "assets/certs/ai-fluency-nonprofits.png" }
  ],

  veille: {
    title: "La fibre optique en France : déploiement, fin du cuivre et nouvelles générations",
    doc: { label: "Dossier de veille : la fibre optique", file: "docs/veille-fibre-optique.docx", type: "DOCX" }
  },

  ficheSituation: { label: "Fiche de situation", file: "docs/fiche-de-situation.jpg", type: "JPG" }
};
