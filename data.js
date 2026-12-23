/* Tout le contenu du site est ici. Modifiez ce fichier pour mettre le site à jour. */
"use strict";

/* ---------- Petits outils pour dessiner les schémas ---------- */
const S = {
  svg: (h, desc, corps) =>
    `<svg viewBox="0 0 340 ${h}" role="img" aria-label="${desc}">${corps}</svg>`,
  boite: (x, y, l, h, texte, cls = "") =>
    `<g class="${cls}"><rect class="b" x="${x}" y="${y}" width="${l}" height="${h}" rx="4"/>` +
    `<text x="${x + l / 2}" y="${y + h / 2 + 4.5}" text-anchor="middle">${texte}</text></g>`,
  txt: (x, y, texte, ancre = "middle") => `<text x="${x}" y="${y}" text-anchor="${ancre}">${texte}</text>`,
  trait: (d, cls = "") => `<path class="l ${cls}" d="${d}"/>`,
  fleche: (x1, y1, x2, y2, cls = "") => {
    const a = Math.atan2(y2 - y1, x2 - x1), p = (s) =>
      `${(x2 - 8 * Math.cos(a + s)).toFixed(1)} ${(y2 - 8 * Math.sin(a + s)).toFixed(1)}`;
    return `<path class="l ${cls}" d="M${x1} ${y1}L${x2} ${y2}M${p(0.5)}L${x2} ${y2}L${p(-0.5)}"/>`;
  }
};

const SCHEMAS = {
  orchestre: S.svg(210, "Un orchestrateur coordonne trois agents autonomes qui négocient entre eux",
    S.boite(105, 8, 130, 38, "Orchestrateur", "acc") +
    S.fleche(140, 46, 62, 104) + S.fleche(170, 46, 170, 104) + S.fleche(200, 46, 278, 104) +
    S.boite(16, 108, 86, 38, "Agent") + S.boite(127, 108, 86, 38, "Agent") + S.boite(238, 108, 86, 38, "Agent") +
    S.trait("M59 146C59 186 170 186 170 146M170 146C170 186 281 186 281 146", "tiret") +
    S.txt(170, 201, "Négociation")),

  bus: S.svg(210, "Un agent généraliste échange avec trois spécialistes par un message bus",
    S.boite(105, 8, 130, 38, "Generalist", "acc") +
    S.trait("M170 46V82") +
    `<rect class="p" x="16" y="82" width="308" height="28" rx="4"/><text class="inv" x="170" y="101" text-anchor="middle">Message bus</text>` +
    S.trait("M59 110V138M170 110V138M281 110V138") +
    S.boite(16, 138, 86, 38, "Specialist") + S.boite(127, 138, 86, 38, "Specialist") + S.boite(238, 138, 86, 38, "Specialist") +
    S.txt(170, 201, "Vote et consensus")),

  video: S.svg(190, "Les images d’une vidéo et une requête texte deviennent des embeddings, comparés dans une base vectorielle",
    [0, 1, 2].map((i) => `<rect class="b" x="${8 + i * 33}" y="22" width="29" height="40" rx="2"/><circle class="p" cx="${17 + i * 6 + i * 33}" cy="${48 - i * 5}" r="4"/>`).join("") +
    S.txt(56, 82, "Vidéo") +
    S.boite(8, 116, 95, 34, "« texte »", "acc") + S.txt(56, 170, "Recherche") +
    S.fleche(110, 42, 142, 74) + S.fleche(110, 133, 142, 104) +
    [0, 1, 2, 3, 4, 5].map((i) => `<rect class="${i % 2 ? "b" : "p"}" x="150" y="${58 + i * 11}" width="42" height="9"/>`).join("") +
    S.txt(171, 146, "Embeddings") +
    S.fleche(200, 90, 230, 90) +
    [[250, 58], [262, 84], [285, 50], [300, 72], [322, 60], [318, 102], [248, 112], [274, 118], [302, 122]].map(([x, y]) => `<circle class="p" cx="${x}" cy="${y}" r="3.5"/>`).join("") +
    `<circle class="a" cx="286" cy="90" r="6"/>` + S.trait("M286 90L300 72M286 90L262 84M286 90L318 102", "ca") +
    S.txt(284, 146, "Base") + S.txt(284, 162, "vectorielle")),

  chutes: S.svg(190, "Une silhouette suivie image par image, puis détectée au sol",
    S.trait("M8 158H332") +
    `<g class="gros"><circle cx="42" cy="62" r="10"/><path d="M42 72V116M42 84L28 104M42 84L56 104M42 116L32 156M42 116L52 156"/></g>` +
    `<g class="gros"><circle cx="124" cy="72" r="10"/><path d="M120 82L108 122M117 92L136 108M117 92L98 102M108 122L122 140L116 156M108 122L94 156"/></g>` +
    `<g class="gros"><circle cx="207" cy="101" r="10"/><path d="M198 107L168 130M190 113L212 128M186 116L180 98M168 130L186 146L178 156M168 130L152 156"/></g>` +
    `<g class="gros"><circle cx="308" cy="144" r="10"/><path d="M298 146L258 149M286 147L292 132M258 149L242 136L232 152M258 149L226 154"/></g>` +
    S.trait("M42 44Q190 30 308 122", "tiret") +
    `<rect class="cadre" x="218" y="124" width="110" height="38"/>` +
    S.txt(273, 182, "Chute détectée")),

  art: (() => {
    const motif = (x, y) => `translate(${x} ${y})`;
    const mont = "M0 62L22 28L36 46L54 18L84 62Z";
    return S.svg(200, "Une image de départ déclinée en trois styles artistiques",
      `<g transform="${motif(8, 62)}"><rect class="b" width="84" height="74"/><path class="l" d="${mont}"/><circle class="l" cx="24" cy="16" r="7"/></g>` +
      S.txt(50, 156, "Image") +
      S.fleche(100, 88, 146, 40) + S.fleche(100, 99, 146, 99) + S.fleche(100, 110, 146, 160) +
      `<g transform="${motif(158, 4)} scale(.78)"><rect class="b" width="84" height="74"/><path class="p" d="${mont}"/><circle class="a" cx="24" cy="16" r="9"/></g>` +
      `<g transform="${motif(158, 71)} scale(.78)"><rect class="b" width="84" height="74"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path class="l" d="M${4 + i * 3} ${68 - i * 9}Q${22 + i * 2} ${40 - i * 6} 42 ${60 - i * 9}T80 ${66 - i * 9}"/>`).join("")}</g>` +
      `<g transform="${motif(158, 138)} scale(.78)"><rect class="b" width="84" height="74"/>${Array.from({ length: 48 }, (_, i) => { const c = i % 8, r = Math.floor(i / 8); return `<circle class="${r < 2 && c < 3 ? "a" : "p"}" cx="${7 + c * 10}" cy="${8 + r * 11.6}" r="${(1 + ((r * 1.1 + (c % 4) * 0.6) % 4)).toFixed(1)}"/>`; }).join("")}</g>` +
      S.txt(236, 37, "Aplats", "start") + S.txt(236, 104, "Lignes", "start") + S.txt(236, 171, "Points", "start"));
  })(),

  api: S.svg(170, "Un client envoie une requête à une API FastAPI hébergée dans le cloud, qui interroge des services",
    S.trait("M124 148H306A27 27 0 0 0 314 95A42 42 0 0 0 268 46A56 56 0 0 0 166 44A36 36 0 0 0 122 92A28 28 0 0 0 124 148Z") +
    S.boite(6, 78, 66, 38, "Client") +
    S.fleche(76, 90, 134, 90, "ca") + S.fleche(134, 106, 76, 106) +
    S.boite(138, 78, 72, 38, "FastAPI", "acc") +
    S.fleche(212, 90, 232, 80) + S.fleche(212, 104, 232, 114) +
    S.boite(236, 62, 64, 30, "Service") + S.boite(236, 103, 64, 30, "Service") +
    S.txt(6, 140, "Requête", "start") + S.txt(6, 156, "et réponse", "start")),

  yes: S.svg(200, "Un bilan de santé en lignes de texte devient une vue visuelle avec des repères",
    `<rect class="b" x="8" y="10" width="120" height="152" rx="3"/>` +
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => S.trait(`M20 ${28 + i * 14}H${[112, 96, 116, 84, 108, 100, 114, 78, 104][i]}`, "fin")).join("") +
    S.txt(68, 184, "Bilan brut") + S.fleche(138, 86, 170, 86) +
    `<rect class="b" x="182" y="10" width="150" height="152" rx="3"/>` +
    [0.3, 0.72, 0.5].map((v, i) => `<g transform="translate(198 ${34 + i * 46})"><path class="fond" d="M0 0H118"/><path class="milieu" d="M36 0H82"/><circle class="${i === 1 ? "p" : "a"}" cx="${118 * v}" cy="0" r="8"/><path class="l fin" d="M0 17H54"/></g>`).join("") +
    S.txt(257, 184, "Bilan lisible")),

  pepiniere: S.svg(200, "Des capteurs près des plants transmettent en LoRa vers une interface web, qui pilote l’automatisation",
    S.trait("M6 132H116") +
    [24, 60, 96].map((x) => S.trait(`M${x} 132V98M${x} 116Q${x - 16} 112 ${x - 14} 96Q${x} 98 ${x} 116M${x} 108Q${x + 14} 104 ${x + 13} 90Q${x} 92 ${x} 108`)).join("") +
    `<rect class="a" x="38" y="124" width="10" height="16"/><rect class="a" x="74" y="124" width="10" height="16"/>` +
    S.txt(61, 158, "Capteurs") +
    S.trait("M134 100A18 18 0 0 1 134 126M146 90A32 32 0 0 1 146 136M158 80A46 46 0 0 1 158 146", "ca") +
    S.txt(152, 64, "LoRa") +
    `<rect class="b" x="206" y="70" width="126" height="78" rx="4"/>` + S.trait("M206 86H332") +
    S.trait("M218 132L238 116L256 122L276 102L298 110L320 96") +
    S.txt(269, 168, "Interface web") +
    S.trait("M269 70V24H60V80M55 72L60 80L65 72", "tiret") + S.txt(164, 18, "Automatisation"))
};

/* ---------- Contenu ---------- */
const DATA = {
  identite: {
    nom: "Mathéo Stephan",
    titre: "Ingénieur intelligence artificielle",
    statut: "À la recherche d’un emploi",
    lieu: "Roubaix",
    permis: "Permis B",
    accroche: "Passionné par l’IA, je conçois des solutions innovantes pour répondre à des problématiques concrètes et complexes.",
    email: "matheo.stephan@outlook.fr",
    linkedin: "https://www.linkedin.com/in/matheo-stephan/",
    /* Déposez un CV SANS numéro de téléphone dans le dossier, puis indiquez son nom ici,
       par exemple "cv-matheo-stephan.pdf". Tant que c'est vide, le bouton reste masqué. */
    cv: ""
  },

  /* 7 projets. "court" est l'étiquette sur la carte, "mots" aide la recherche. */
  projets: [
    {
      id: "multi-agent", court: "Multi-agent Pokémon", nom: "Système multi-agent et Agentic AI, Pokémon",
      demo: "Démo recréée pour ce site : trois agents à règles fixes, sans LLM. Touchez un membre de l’équipe pour le fatiguer et changer le vote.",
      texte: "Deux architectures multi-agents conçues avec Mistral AI. Les agents s’appuient sur des mécanismes de négociation, de vote et de consensus.",
      vedette: [
        { titre: "Agents autonomes orchestrés", schema: SCHEMAS.orchestre },
        { titre: "Generalist / Specialists avec message bus", schema: SCHEMAS.bus }
      ],
      mots: "projet IA LLM agents autonomes orchestration négociation vote consensus message bus Mistral intelligence artificielle",
      question: "Parle-moi du système multi-agent Pokémon"
    },
    {
      id: "video", court: "Vidéo surveillance", nom: "Vidéo surveillance générative",
      demo: "Démo recréée pour ce site : la recherche compare des mots (TF-IDF). Le projet, lui, utilisait des embeddings image et texte.",
      texte: "Approche multimodale combinant embeddings image/texte, Transformers et base vectorielle pour l’analyse et la recherche dans des vidéos.",
      schema: SCHEMAS.video, mots: "projet IA générative recherche sémantique computer vision",
      question: "Comment fonctionne la vidéo surveillance générative ?"
    },
    {
      id: "chutes", court: "Détection de chutes", nom: "Détection de chutes",
      demo: "Démo recréée pour ce site : des règles simples lisent la posture. Le projet, lui, analysait de vraies vidéos avec du Machine Learning.",
      texte: "Détection et classification de mouvements dans des flux vidéo par Computer Vision et Machine Learning.",
      schema: SCHEMAS.chutes, mots: "projet IA analyse de mouvements",
      question: "Parle-moi de la détection de chutes"
    },
    {
      id: "art", court: "Images artistiques", nom: "Génération artistique d’images",
      demo: "Démo recréée pour ce site : les styles sont des algorithmes de dessin. Le projet, lui, utilisait de l’IA générative.",
      texte: "Application d’IA générative transformant une image en plusieurs styles artistiques.",
      schema: SCHEMAS.art, mots: "projet art style",
      question: "Parle-moi de la génération artistique d’images"
    },
    {
      id: "api", court: "API Cloud", nom: "API Cloud FastAPI",
      demo: "Démo recréée pour ce site : l’API répond dans votre navigateur, avec les vraies données de ce portfolio.",
      texte: "Conception et déploiement d’une API REST dans un environnement cloud.",
      schema: SCHEMAS.api, mots: "projet backend service",
      question: "Parle-moi de l’API Cloud FastAPI"
    },
    {
      id: "yes", court: "Projet YES", nom: "Projet YES, CHU Lille / Tempoforme",
      demo: "Démo recréée pour ce site, avec des valeurs fictives. Ce n’est pas l’outil du projet ni un avis médical.",
      texte: "Outil visuel interactif améliorant la lisibilité et la compréhension des bilans de santé.",
      schema: SCHEMAS.yes, mots: "projet santé hôpital visualisation interface",
      question: "Qu’est-ce que le projet YES ?"
    },
    {
      id: "pepiniere", court: "Pépinière connectée", nom: "Pépinière connectée et autonome",
      demo: "Démo recréée pour ce site : la serre, le capteur et l’envoi radio sont simulés.",
      texte: "Capteurs, LoRa, automatisation et interface web de suivi.",
      schema: SCHEMAS.pepiniere, mots: "projet IoT objets connectés agriculture plantes",
      question: "Parle-moi de la pépinière connectée"
    }
  ],

  /* Dates au format "AAAA-MM", fin incluse. "carte: true" = point sur la carte. */
  parcours: [
    {
      id: "malaisie", type: "experience", debut: "2018-06", fin: "2018-06", dates: "Juin 2018, 2 semaines",
      court: "Malaisie", titre: "Bénévole", lieu: "Happy Family Home Malaysia",
      texte: "Construction de deux maisons dans un projet solidaire international.",
      mots: "expérience bénévolat humanitaire Malaisie étranger", question: "Raconte ton bénévolat en Malaisie"
    },
    { id: "bac", type: "formation", debut: "2020-06", fin: "2020-07", dates: "2020", titre: "Baccalauréat scientifique, mention Très bien", lieu: "École Jeannine Manuel" },
    { id: "medecine", type: "formation", debut: "2020-09", fin: "2021-08", dates: "2020-2021", titre: "Année de médecine", lieu: "Collège Médecine Henry Warembourg, Loos" },
    {
      id: "cerp", type: "experience", parallele: true, debut: "2021-03", fin: "2024-09", dates: "Mars 2021 à septembre 2024",
      court: "CERP Rouen", titre: "Préparateur de commandes, CDI étudiant", lieu: "CERP Rouen, Villeneuve-d’Ascq",
      texte: "Préparation et contrôle de commandes pharmaceutiques en parallèle des études.",
      mots: "expérience job étudiant pharmacie logistique santé", question: "En quoi consistait ton CDI étudiant chez CERP Rouen ?"
    },
    { id: "prepa", type: "formation", debut: "2021-09", fin: "2023-08", dates: "2021-2023", titre: "Classe préparatoire MPSI / PSI", lieu: "JUNIA ISEN Lille" },
    {
      id: "norvege", type: "experience", debut: "2023-06", fin: "2023-07", dates: "Juin à juillet 2023",
      court: "Norvège", titre: "WWOOFeur", lieu: "Norvège",
      texte: "Activités et amélioration d’exploitations agricoles biologiques.",
      mots: "expérience agriculture ferme étranger", question: "Qu’as-tu fait en Norvège ?"
    },
    { id: "ingenieur", type: "formation", debut: "2023-09", fin: "2026-08", dates: "2023-2026", titre: "Diplôme d’ingénieur", lieu: "JUNIA ISEN Lille", texte: "Spécialité Intelligence Artificielle & Manager." },
    {
      id: "roumanie", type: "experience", debut: "2025-05", fin: "2025-07", dates: "Mai à juillet 2025",
      court: "IEEIA, Roumanie", titre: "Stage de professionnalisation", lieu: "IEEIA, Iași (Roumanie)",
      texte: "Interface interactive pour le placement optimal d’un système de stockage d’énergie.",
      mots: "expérience stage étranger optimisation énergie", question: "Parle-moi de ton stage en Roumanie"
    },
    {
      id: "chu", type: "experience", debut: "2026-04", fin: "2026-10", dates: "Avril à octobre 2026",
      court: "CHU de Lille", titre: "Stagiaire chef de projets santé connectée", lieu: "CHU de Lille",
      texte: "Pilotage de projets en IA, télésurveillance et e-santé. Coordination des acteurs et suivi des expérimentations. Veille, sourcing et benchmark de solutions IA, interopérabilité et santé numérique. Livrables et accompagnement des déploiements.",
      mots: "expérience stage santé hôpital gestion de projet", question: "Quel était ton rôle au CHU de Lille ?"
    }
  ],

  competences: [
    { nom: "IA et Machine Learning", liste: ["Machine Learning", "Deep Learning", "LLMs", "Transformers", "IA générative", "NLP"] },
    { nom: "Computer Vision", liste: ["Classification", "Détection d’anomalies", "Analyse de mouvements"] },
    { nom: "Langages", liste: ["Python", "R", "Java", "C/C++/C#", "SQL", "HTML/CSS/JavaScript"] },
    { nom: "Data et systèmes", liste: ["Bases de données", "Embeddings", "Bases vectorielles", "Traitement de données"] },
    { nom: "Gestion de projet", liste: ["Coordination", "Organisation", "Résolution de problème", "Collaboration interdisciplinaire"] }
  ],
  langues: [
    { nom: "Français", niveau: "Langue maternelle" },
    { nom: "Anglais", niveau: "C1" },
    { nom: "Espagnol", niveau: "Scolaire, LV2" },
    { nom: "Chinois", niveau: "Scolaire, LV3" }
  ],
  interets: ["Sport mécanique", "Sports", "Robotique", "Agriculture"],

  apropos: [
    "Je suis ingénieur, diplômé de JUNIA ISEN Lille, spécialité Intelligence Artificielle & Manager. Avant l’école d’ingénieurs, j’ai fait une année de médecine.",
    "Le lien avec la santé est resté : le projet YES sur les bilans de santé, puis un stage de chef de projets en santé connectée au CHU de Lille.",
    "J’habite à Roubaix et j’ai le permis B. Je cherche un emploi d’ingénieur IA."
  ],

  /* ---------- Comparaison avec une offre ----------
     present : [nom affiché, motif sans accents, groupe de compétences, bouton à allumer].
     absent : termes courants que ce site ne mentionne pas. Si vous les maîtrisez, passez-les dans "present". */
  offre: {
    exemple: "Ingénieur IA (H/F). Vous concevez des agents à base de LLM et des modèles de Computer Vision, de la donnée au déploiement d’API sur le cloud. Compétences : Python, SQL, PyTorch, bases vectorielles, Docker. Anglais courant. Une expérience en santé est un plus. 2 ans d’expérience.",
    present: [
      ["Python", "python", "Langages", "Python"], ["R", "r(?= ?[,;/)]| et | ou | and | or )", "Langages", "R"], ["Java", "java", "Langages", "Java"], ["C, C++ ou C#", "c\\+\\+|c#|langage c", "Langages", "C/C++/C#"], ["SQL", "sql", "Langages", "SQL"], ["HTML, CSS, JavaScript", "html5?|css3?|javascript", "Langages", "HTML/CSS/JavaScript"],
      ["Machine Learning", "machine learning|apprentissage automatique|ml", "IA et Machine Learning", "Machine Learning"], ["Deep Learning", "deep learning|apprentissage profond|reseaux? de neurones|neural networks?", "IA et Machine Learning", "Deep Learning"], ["LLM", "llms?|large language models?|(grands )?modeles? de langage", "IA et Machine Learning", "LLMs"], ["Transformers", "transformers?", "IA et Machine Learning", "Transformers"], ["IA générative", "ia generatives?|genai|gen ai|generative ai|intelligence artificielle generative", "IA et Machine Learning", "IA générative"], ["NLP", "nlp|traitement (automatique )?du langage( naturel)?|natural language processing", "IA et Machine Learning", "NLP"],
      ["Agents IA", "agents?( ia| ai| autonomes?| a base de llms?)|ai agents?|agentic|agentique|multi-?agents?", "IA et Machine Learning"], ["Mistral AI", "mistral( ai)?", "IA et Machine Learning"],
      ["Computer Vision", "computer vision|vision par ordinateur|traitement d images?|analyse d images?", "Computer Vision"], ["Classification", "classification", "Computer Vision", "Classification"], ["Détection d’anomalies", "detections? d anomalies?|anomaly detection", "Computer Vision", "Détection d’anomalies"], ["Analyse de mouvements", "analyse d[eu]s? mouvements?|pose estimation", "Computer Vision", "Analyse de mouvements"],
      ["Bases de données", "bases? de donnees|databases?", "Data et systèmes", "Bases de données"], ["Embeddings", "embeddings?", "Data et systèmes", "Embeddings"], ["Bases vectorielles", "bases? (de donnees )?vectorielles?|vector (databases?|stores?|db)", "Data et systèmes", "Bases vectorielles"], ["Traitement de données", "traitement d[eu]s? donnees|data processing", "Data et systèmes", "Traitement de données"], ["FastAPI", "fastapi", "Data et systèmes"], ["API", "apis?|api rest|rest api", "Data et systèmes"], ["Cloud", "cloud", "Data et systèmes"], ["IoT", "iot|objets connectes|lora(wan)?|capteurs?", "Data et systèmes"],
      ["Gestion de projet", "gestion de projets?|chef(fe)? de projets?|project management|pilotage de projets?", "Gestion de projet", "Coordination"], ["Travail pluridisciplinaire", "pluridisciplinaires?|interdisciplinaires?|multidisciplinaires?|cross-functional", "Gestion de projet", "Collaboration interdisciplinaire"], ["Santé", "sante|e-sante|hopital|hospitaliere?s?|medical(e|es)?|medicaux|healthcare", "Gestion de projet"],
      ["Anglais", "anglais|english", "Langues"], ["Espagnol", "espagnol|spanish", "Langues"], ["Chinois", "chinois|mandarin|chinese", "Langues"], ["Permis B", "permis b", ""]
    ],
    absent: [
      ["PyTorch", "pytorch"], ["TensorFlow", "tensorflow"], ["Keras", "keras"], ["scikit-learn", "scikit-?learn|sklearn"], ["pandas", "pandas"], ["NumPy", "numpy"], ["OpenCV", "opencv"], ["Hugging Face", "hugging ?face"], ["LangChain", "langchain"], ["LangGraph", "langgraph"], ["RAG", "rag"], ["Fine-tuning", "fine-?tuning"], ["OpenAI", "openai"], ["MLOps", "mlops"], ["MLflow", "mlflow"],
      ["Docker", "docker"], ["Kubernetes", "kubernetes|k8s"], ["Terraform", "terraform"], ["AWS", "aws"], ["Azure", "azure"], ["GCP", "gcp|google cloud"], ["CI/CD", "ci ?/ ?cd"], ["Git", "git|github|gitlab"], ["Linux", "linux"], ["Spark", "spark|pyspark"], ["Airflow", "airflow"], ["Kafka", "kafka"], ["Databricks", "databricks"], ["Snowflake", "snowflake"], ["dbt", "dbt"],
      ["TypeScript", "typescript"], ["React", "react"], ["Angular", "angular"], ["Node.js", "node(\\.js)?"], ["Go", "golang"], ["Rust", "rust"], ["Scala", "scala"], ["MATLAB", "matlab"], ["PHP", "php"], ["Flask", "flask"], ["Django", "django"], ["Streamlit", "streamlit"], ["Power BI", "power ?bi"], ["Tableau", "tableau software"], ["Excel", "excel"], ["Scrum ou agile", "scrum|agiles?"], ["MongoDB", "mongodb"], ["PostgreSQL", "postgres(ql)?"], ["Elasticsearch", "elasticsearch"],
      ["Allemand", "allemand|german"], ["Italien", "italien|italian"], ["Néerlandais", "neerlandais|dutch"], ["Doctorat", "doctorat|phd|these"]
    ]
  },

  /* ---------- Chat ---------- */
  chat: {
    accueil: "Bonjour, je suis Mathéo. Ici, rien à lire comme un CV : essayez mes projets, collez votre offre d’emploi, ou posez-moi une question.",
    note: "Réponses préparées à partir de mon CV, recherche calculée dans votre navigateur.",
    inconnu: "Je n’ai pas cette information ici. Le plus simple est de m’écrire, je vous répondrai directement.",
    seuil: 0.42,
    exemple: "Qui es-tu ?", // question affichée à l'ouverture du site
    suggestions: ["Quels sont tes projets IA ?", "Es-tu disponible ?", "Quelle est ton expérience en santé ?", "Quelles technologies maîtrises-tu ?"],

    /* Chaque réponse est trouvée par ses formulations de "questions".
       "liens" : ancres de la page, ou "mail" / "linkedin". */
    reponses: [
      { id: "salut", questions: ["bonjour", "salut", "hello", "bonsoir coucou"],
        texte: "Bonjour ! Demandez-moi par exemple quels sont mes projets IA, ce que j’ai fait au CHU de Lille ou si je suis disponible." },
      { id: "merci", questions: ["merci", "thanks", "au revoir", "bonne journée"],
        texte: "Merci de votre visite. Si mon profil vous intéresse, écrivez-moi.", liens: ["mail"] },
      { id: "presentation", questions: ["présente-toi", "qui es-tu", "présentation", "parle-moi de toi", "ton profil", "qui est Mathéo Stephan", "résume ton parcours", "ton parcours"],
        texte: "Je suis Mathéo Stephan, ingénieur en intelligence artificielle, diplômé de JUNIA ISEN Lille. Mes projets portent surtout sur les systèmes multi-agents, la vision par ordinateur et l’IA générative. J’ai terminé ma formation par un stage de chef de projets en santé connectée au CHU de Lille, et je cherche aujourd’hui un emploi d’ingénieur IA.", liens: ["#parcours"] },
      { id: "atouts", questions: ["quels sont tes atouts", "pourquoi te recruter", "tes points forts", "tes qualités", "tes forces", "pourquoi toi", "qu’est-ce qui te distingue", "valeur ajoutée"],
        texte: "Trois éléments de mon parcours :",
        liste: ["De la pratique en IA : systèmes multi-agents, vision par ordinateur, IA générative et API cloud.", "Une double lecture technique et projet : ma spécialité est Intelligence Artificielle & Manager, et j’ai piloté des projets d’IA au CHU de Lille.", "De la constance : j’ai tenu un CDI étudiant de mars 2021 à septembre 2024 en parallèle de mes études."] },

      { id: "projets", questions: ["quels sont tes projets IA", "tes projets", "projets intelligence artificielle", "qu’as-tu réalisé", "montre tes réalisations", "portfolio", "sur quoi as-tu travaillé comme projets", "projet machine learning", "le projet dont tu es le plus fier", "ton meilleur projet"],
        texte: "J’ai sept projets à montrer. Quatre sont centrés sur l’IA :",
        liste: ["Système multi-agent Pokémon : deux architectures avec Mistral AI.", "Vidéo surveillance générative : recherche dans des vidéos par embeddings.", "Détection de chutes : analyse de mouvements dans des flux vidéo.", "Génération artistique d’images : une image déclinée en plusieurs styles."],
        suite: "Les trois autres sont une API cloud avec FastAPI, le projet YES sur les bilans de santé et une pépinière connectée.", liens: ["#projets"] },
      { id: "multi-agent", questions: ["parle-moi du système multi-agent Pokémon", "projet Pokémon", "agents autonomes", "agentic AI", "Mistral AI", "négociation vote consensus", "message bus generalist specialists", "expérience avec les agents IA", "orchestration d’agents LLM"],
        texte: "J’ai conçu deux architectures multi-agents avec Mistral AI, autour de Pokémon. La première fait travailler des agents autonomes orchestrés. La seconde suit un modèle Generalist / Specialists, où les agents communiquent par un message bus. Pour décider ensemble, les agents négocient, votent et cherchent un consensus.", liens: ["#projet-multi-agent"] },
      { id: "video", questions: ["comment fonctionne la vidéo surveillance générative", "vidéo surveillance", "projet vidéo", "recherche dans des vidéos", "multimodal image texte", "recherche sémantique"],
        texte: "C’est une approche multimodale : elle combine des embeddings image/texte, des Transformers et une base vectorielle. L’objectif est d’analyser des vidéos et d’y faire des recherches.", liens: ["#projet-video"] },
      { id: "chutes", questions: ["parle-moi de la détection de chutes", "détection de chutes", "chute d’une personne", "détection de mouvements", "reconnaissance de mouvements"],
        texte: "Ce projet détecte et classe des mouvements dans des flux vidéo, pour repérer les chutes. Il s’appuie sur la Computer Vision et le Machine Learning.", liens: ["#projet-chutes"] },
      { id: "art", questions: ["parle-moi de la génération artistique d’images", "génération d’images", "transformer une image en style artistique", "projet art", "style artistique"],
        texte: "J’ai développé une application d’IA générative qui transforme une image en plusieurs styles artistiques.", liens: ["#projet-art"] },
      { id: "api", questions: ["parle-moi de l’API Cloud FastAPI", "API REST", "FastAPI", "déploiement cloud", "backend", "as-tu déjà déployé une application", "expérience cloud", "mise en production"],
        texte: "J’ai conçu une API REST avec FastAPI, puis je l’ai déployée dans un environnement cloud pour exposer des services applicatifs.", liens: ["#projet-api"] },
      { id: "yes", questions: ["qu’est-ce que le projet YES", "projet YES Tempoforme", "bilans de santé", "Tempoforme", "visualisation de bilans de santé"],
        texte: "Le projet YES, avec le CHU de Lille et Tempoforme, est un outil visuel interactif. Il rend les bilans de santé plus lisibles et plus faciles à comprendre.", liens: ["#projet-yes"] },
      { id: "pepiniere", questions: ["parle-moi de la pépinière connectée", "pépinière", "LoRa", "capteurs IoT", "objets connectés", "expérience en robotique ou électronique", "système embarqué"],
        texte: "C’est une pépinière connectée et autonome. Elle réunit des capteurs, une communication LoRa, de l’automatisation et une interface web pour suivre les plants.", liens: ["#projet-pepiniere"] },

      { id: "sante", questions: ["quelle est ton expérience en santé", "santé", "domaine médical", "travaillé à l’hôpital", "projets en santé", "e-santé télésurveillance", "santé numérique"],
        texte: "La santé revient à plusieurs étapes de mon parcours :",
        liste: ["CHU de Lille, d’avril à octobre 2026 : stagiaire chef de projets santé connectée, sur des projets d’IA, de télésurveillance et d’e-santé.", "Projet YES, avec le CHU de Lille et Tempoforme : un outil visuel pour mieux comprendre les bilans de santé.", "CERP Rouen, de 2021 à 2024 : préparation et contrôle de commandes pharmaceutiques.", "Une année de médecine en 2020-2021."], liens: ["#parcours"] },
      { id: "experiences", questions: ["quelles sont tes expériences professionnelles", "ton expérience", "où as-tu travaillé", "tes stages", "as-tu fait des stages", "expérience en entreprise", "tes emplois précédents", "stages et expériences"],
        texte: "Voici mes expériences, de la plus récente à la plus ancienne :",
        liste: ["2026 : stagiaire chef de projets santé connectée au CHU de Lille.", "2025 : stage de professionnalisation à l’IEEIA, à Iași en Roumanie.", "2021 à 2024 : préparateur de commandes en CDI étudiant chez CERP Rouen.", "2023 : WWOOFeur en Norvège.", "2018 : bénévole en Malaisie."], liens: ["#parcours"] },
      { id: "chu", questions: ["quel était ton rôle au CHU de Lille", "CHU de Lille", "stage au CHU", "stage santé connectée", "chef de projets", "ta dernière expérience", "ton dernier stage", "stage de fin d’études"],
        texte: "D’avril à octobre 2026, j’étais stagiaire chef de projets santé connectée au CHU de Lille. Mes missions :",
        liste: ["Piloter des projets en IA, télésurveillance et e-santé.", "Coordonner les acteurs et suivre les expérimentations.", "Faire la veille, le sourcing et le benchmark de solutions en IA, interopérabilité et santé numérique.", "Préparer les livrables et accompagner les déploiements."], liens: ["#parcours-chu"] },
      { id: "roumanie", questions: ["parle-moi de ton stage en Roumanie", "stage IEEIA Iași", "Roumanie", "stockage d’énergie", "énergie batterie", "optimisation"],
        texte: "De mai à juillet 2025, j’ai fait un stage de professionnalisation à l’IEEIA, à Iași en Roumanie. J’y ai conçu une interface interactive pour le placement optimal d’un système de stockage d’énergie.", liens: ["#parcours-roumanie"] },
      { id: "cerp", questions: ["en quoi consistait ton CDI étudiant chez CERP Rouen", "CERP Rouen", "CDI étudiant", "job étudiant", "préparateur de commandes", "travailler en parallèle des études", "travaillais-tu pendant tes études", "pharmacie logistique"],
        texte: "De mars 2021 à septembre 2024, j’étais préparateur de commandes en CDI étudiant chez CERP Rouen, à Villeneuve-d’Ascq. Je préparais et contrôlais des commandes pharmaceutiques, en parallèle de mes études : rigueur, organisation et respect des procédures.", liens: ["#parcours-cerp"] },
      { id: "norvege", questions: ["qu’as-tu fait en Norvège", "Norvège", "WWOOF woofing", "ferme biologique", "expérience en agriculture"],
        texte: "En juin et juillet 2023, j’ai été WWOOFeur en Norvège. J’ai participé aux activités et à l’amélioration d’exploitations agricoles biologiques.", liens: ["#parcours-norvege"] },
      { id: "malaisie", questions: ["raconte ton bénévolat en Malaisie", "Malaisie", "bénévolat", "projet solidaire humanitaire", "engagement associatif", "Happy Family Home"],
        texte: "En juin 2018, j’ai passé deux semaines comme bénévole avec Happy Family Home Malaysia. Nous avons construit deux maisons, dans un projet solidaire international.", liens: ["#parcours-malaisie"] },
      { id: "international", questions: ["as-tu une expérience internationale", "expérience à l’étranger", "voyages à l’étranger", "as-tu travaillé dans un autre pays"],
        texte: "Oui, trois fois : un stage à Iași en Roumanie en 2025, du WWOOFing en Norvège en 2023 et un projet solidaire en Malaisie en 2018. Je parle anglais au niveau C1.", liens: ["#parcours"] },

      { id: "formation", questions: ["quelle est ta formation", "tes études", "quel est ton diplôme", "ton école", "JUNIA ISEN", "école d’ingénieur", "niveau d’études", "spécialité", "où as-tu étudié", "classe préparatoire", "baccalauréat mention"],
        texte: "Mon parcours d’études :",
        liste: ["2023-2026 : diplôme d’ingénieur, JUNIA ISEN Lille, spécialité Intelligence Artificielle & Manager.", "2021-2023 : classe préparatoire MPSI / PSI, JUNIA ISEN Lille.", "2020-2021 : année de médecine, Collège Médecine Henry Warembourg, Loos.", "2020 : baccalauréat scientifique, École Jeannine Manuel, mention Très bien."], liens: ["#parcours"] },
      { id: "medecine", questions: ["pourquoi une année de médecine", "études de médecine", "médecine", "année de médecine"],
        texte: "J’ai fait une année de médecine en 2020-2021, au Collège Médecine Henry Warembourg à Loos, avant de rejoindre JUNIA ISEN Lille en classe préparatoire.", liens: ["#parcours-medecine"] },

      { id: "technologies", questions: ["quelles technologies maîtrises-tu", "tes compétences", "compétences techniques", "stack technique", "quels outils utilises-tu", "que sais-tu faire", "frameworks et technologies"],
        texte: "Mes compétences techniques :",
        liste: ["IA et Machine Learning : Machine Learning, Deep Learning, LLMs, Transformers, IA générative, NLP.", "Computer Vision : classification, détection d’anomalies, analyse de mouvements.", "Langages : Python, R, Java, C/C++/C#, SQL, HTML/CSS/JavaScript.", "Data et systèmes : bases de données, embeddings, bases vectorielles, traitement de données."],
        suite: "En projet, j’ai aussi utilisé Mistral AI, FastAPI et LoRa.", liens: ["#competences"] },
      { id: "langages", questions: ["quels langages de programmation connais-tu", "Python", "sais-tu coder en Python", "Java", "SQL", "C++", "JavaScript HTML CSS", "langage R", "C#", "programmation", "développement web", "front-end interface web"],
        texte: "Je programme en Python, R, Java, C, C++, C#, SQL et HTML/CSS/JavaScript.", liens: ["#competences"] },
      { id: "llm", questions: ["connais-tu les LLM", "deep learning", "machine learning", "IA générative", "NLP traitement du langage", "Transformers", "expérience en IA générative", "compétences en intelligence artificielle"],
        texte: "Je travaille avec le Machine Learning, le Deep Learning, les LLMs, les Transformers, l’IA générative et le NLP. Trois projets les mettent en pratique : le système multi-agent avec Mistral AI, la vidéo surveillance générative et la génération artistique d’images.", liens: ["#projets", "#competences"] },
      { id: "vision", questions: ["computer vision", "vision par ordinateur", "expérience en computer vision", "traitement d’images", "reconnaissance d’images", "détection d’anomalies", "analyse d’images", "classification", "analyse de mouvements"],
        texte: "En Computer Vision, je connais la classification, la détection d’anomalies et l’analyse de mouvements. Je l’ai appliquée à la détection de chutes dans des flux vidéo, et à la recherche dans des vidéos par embeddings image/texte.", liens: ["#projet-chutes", "#projet-video"] },
      { id: "data", questions: ["bases de données", "embeddings", "base vectorielle", "traitement de données", "data", "RAG recherche vectorielle"],
        texte: "Côté données, je connais les bases de données, les embeddings, les bases vectorielles et le traitement de données. Mon projet de vidéo surveillance générative utilise justement des embeddings image/texte et une base vectorielle.", liens: ["#projet-video", "#competences"] },
      { id: "gestion", questions: ["gestion de projet", "sais-tu travailler en équipe", "management", "pilotage de projet", "coordination", "soft skills", "organisation", "résolution de problème", "expérience en gestion de projet"],
        texte: "J’ai piloté des projets en IA, télésurveillance et e-santé pendant mon stage au CHU de Lille : coordination des acteurs, suivi des expérimentations, livrables et accompagnement des déploiements. Mes points d’appui sont l’organisation, la résolution de problème et la collaboration interdisciplinaire.", liens: ["#parcours-chu"] },
      { id: "langues", questions: ["quelles langues parles-tu", "parles-tu anglais", "niveau d’anglais", "espagnol", "chinois", "français langue maternelle", "langues étrangères"],
        texte: "Je parle français (langue maternelle) et anglais (niveau C1). J’ai aussi étudié l’espagnol en LV2 et le chinois en LV3, à un niveau scolaire.", liens: ["#competences"] },
      { id: "interets", questions: ["quels sont tes centres d’intérêt", "tes loisirs", "hobbies", "tes passions", "que fais-tu en dehors du travail", "fais-tu du sport", "sport mécanique", "robotique"],
        texte: "Mes centres d’intérêt sont le sport mécanique, le sport en général, la robotique et l’agriculture.", liens: ["#apropos"] },

      { id: "disponible", questions: ["es-tu disponible", "disponibilité", "quand peux-tu commencer", "cherches-tu un emploi", "cherches-tu un CDI", "open to work looking for a job", "quel poste recherches-tu", "es-tu en recherche d’emploi", "type de contrat recherché", "es-tu à l’écoute d’opportunités"],
        texte: "Oui, je cherche un emploi d’ingénieur IA. Mon stage au CHU de Lille s’est terminé en octobre 2026. Écrivez-moi pour parler du poste et de la date de début.", liens: ["mail"] },
      { id: "lieu", questions: ["où habites-tu", "où es-tu basé", "ta localisation", "ville Roubaix", "as-tu le permis de conduire", "permis B"],
        texte: "J’habite à Roubaix et j’ai le permis B." },
      { id: "contact", questions: ["comment te contacter", "ton adresse mail", "contact", "e-mail", "ton LinkedIn", "prendre rendez-vous pour un entretien", "envoyer un message"],
        texte: "Le plus simple est de m’écrire à matheo.stephan@outlook.fr. Vous pouvez aussi me contacter sur LinkedIn.", liens: ["mail", "linkedin"] },
      { id: "telephone", questions: ["quel est ton numéro de téléphone", "téléphone", "t’appeler", "numéro portable"],
        texte: "Je n’affiche pas mon numéro de téléphone sur ce site. Écrivez-moi et nous conviendrons d’un appel.", liens: ["mail"] },
      { id: "cv", questions: ["télécharger ton CV", "ton CV", "CV pdf"],
        texte: "Mon parcours complet est sur cette page. Pour recevoir mon CV, écrivez-moi.", texteAvecCv: "Vous pouvez télécharger mon CV dans la section Contact.", liens: ["#contact"] },
      { id: "demos", questions: ["puis-je tester tes projets", "essayer une démo interactive", "projets jouables", "montre une démo", "demo playground"],
        texte: "Oui, mes sept projets s’essaient ici : faites tomber un personnage, retrouvez une scène avec une phrase, faites voter des agents. Ce sont des versions simplifiées, recréées pour ce site.", liens: ["#projet-chutes", "#projet-video", "#projet-multi-agent"] },
      { id: "offre", questions: ["compare ton profil avec mon offre", "corresponds-tu à mon offre d’emploi", "analyse ma fiche de poste", "match with my job description"],
        texte: "Collez votre offre dans la vue Compétences. Vous verrez ce qui correspond à mon profil, et aussi ce qui n’y figure pas.", liens: ["#competences"] },
      { id: "chatbot", questions: ["comment fonctionne ce chat", "es-tu un robot", "es-tu une IA", "ce chatbot utilise-t-il un LLM", "comment marche la carte", "comment fonctionne le réseau de neurones affiché", "comment ce site est-il fait", "TF-IDF similarité cosinus"],
        texte: "Ce chat n’utilise pas de LLM. J’ai préparé les réponses à l’avance. Votre question est transformée en vecteur TF-IDF, puis comparée à chaque réponse par similarité cosinus, directement dans votre navigateur. La sphère montre ce calcul : le métal coule vers les projets et expériences les plus proches, et chaque goutte grossit avec son score." }
    ],

    /* Synonymes et mots-clés anglais : tous les mots d'une ligne partagent un même concept. */
    concepts: {
      sante: "santé médical médicaux hôpital hospitalier chu clinique patient soin médecine médecin health healthcare hospital medical esanté pharmaceutique",
      projet: "projet réalisation project projects portfolio",
      ia: "ia ai|intelligence artificielle|artificial intelligence",
      experience: "expérience stage stagiaire travaillé travaillais internship intern experience work worked job jobs|parcours professionnel|professional background",
      techno: "technologie techno compétence compétent maîtrise maîtriser outil framework skill skills stack tools technology technologies",
      formation: "formation étude étudié étudier diplôme école scolarité université cursus degree education school studies university studied bac baccalauréat prépa",
      emploi: "disponible disponibilité dispo emploi poste available availability opportunité contrat commencer start",
      recruter: "recruter recrutement embauche embaucher hire hiring",
      norvege: "norvège norway",
      malaisie: "malaisie malaysia",
      roumanie: "roumanie romania",
      langue: "langue langues language languages parles parler speak",
      anglais: "anglais english",
      espagnol: "espagnol spanish",
      chinois: "chinois chinese",
      francais: "français french",
      code: "langage langages programmation programmer coder code développeur développement programming coding|programming languages|programming language",
      contact: "contact contacter joindre écrire mail email courriel message reach|e mail",
      vision: "|computer vision|vision par ordinateur",
      image: "image images photo picture pictures",
      video: "vidéo vidéos video videos caméra caméras",
      agent: "agent agents agentic agentique multiagent",
      loisir: "loisir hobby hobbies intérêt intérêts passion passions interests",
      ml: "ml|machine learning|apprentissage automatique",
      dl: "deep|deep learning|apprentissage profond|réseaux de neurones|neural networks",
      llm: "llm llms gpt nlp|large language model|modèle de langage|modèles de langage|traitement du langage",
      generatif: "génératif générative génération generative generation generate genai",
      etranger: "étranger international internationale abroad voyage voyages",
      lieu: "habites habiter localisation basé vis ville région based live located location mobilité",
      energie: "énergie énergétique energy batterie battery stockage",
      agri: "agriculture agricole ferme farm farming plante plantes",
      atout: "atout atouts force forces qualité qualités strengths strength",
      equipe: "équipe team teamwork collaboration management manager gestion pilotage piloter",
      tel: "téléphone tel phone portable numéro appeler",
      salut: "bonjour bonsoir salut hello hi hey coucou",
      merci: "merci thanks thank revoir bye",
      iot: "iot capteur capteurs sensor sensors lora embarqué|objets connectés",
      donnees: "donnée données data dataset",
      chute: "chute chutes fall falls falling tomber",
      cloud: "cloud déployer déploiement déployé deploy deployment aws azure gcp",
      benevole: "bénévole bénévolat volontariat volunteer volunteering humanitaire solidaire associatif",
      presentation: "présenter présente présentation profil introduce|qui es tu|parle moi de toi|parlez moi de vous|tell me about yourself|who are you|about you",
      surveillance: "surveillance vidéosurveillance"
    }
  }
};
