export interface NewsFeedItem {
  slug: string;
  title: string;
  image: string;
  views?: number;
  type: "article" | "faq";
}

export interface NewsArticle {
  slug: string;
  headerTitle: string;
  headline: string;
  image: string;
  paragraphs: string[];
}

export const newsFeed: NewsFeedItem[] = [
  {
    slug: "egypt-action",
    title: "L’Égypte dans le feu de l’action",
    image: "/bcb-farm-news/egypt-action.jpg",
    views: 3_284_001,
    type: "article",
  },
  {
    slug: "faq",
    title: "Questions/Réponses fréquemment posées",
    image: "/bcb-farm-news/faq-poultry.jpg",
    views: 602_548,
    type: "faq",
  },
  {
    slug: "cooperation",
    title: "Coopération bilatérale",
    image: "/bcb-farm-news/bilateral.jpg",
    type: "article",
  },
  {
    slug: "us-egypt",
    title: "Grande commission mixte États-Unis–Égypte",
    image: "/bcb-farm-news/us-egypt.jpg",
    type: "article",
  },
  {
    slug: "vet-campaign",
    title: "Agriculture : plus de 46 000 bovins et 66 000 volailles examinés gratuitement",
    image: "/bcb-farm-news/vet-campaign.jpg",
    type: "article",
  },
];

export const newsArticles: NewsArticle[] = [
  {
    slug: "egypt-action",
    headerTitle: "L’Égypte dans le feu de l’action",
    headline: "L’Égypte dans le feu de l’action",
    image: "/bcb-farm-news/egypt-action.jpg",
    paragraphs: [],
  },
  {
    slug: "cooperation",
    headerTitle: "Coopération bilatérale",
    headline:
      "Le ministre de l’Agriculture appelle à renforcer le partenariat stratégique et l’intégration agricole et animale avec l’Occident",
    image: "/bcb-farm-news/bilateral.jpg",
    paragraphs: [
      "Le ministre de l’Agriculture et de la Mise en valeur des terres, Alaa Farouk, a rencontré le ministre ougandais de l’Agriculture, de l’Industrie animale et de la Pêche, Frank Kagyigyi Tumwebaze, ainsi que le ministre d’État ougandais chargé de l’Agriculture, de l’Élevage et de la Pêche, Robert Ndouga Migadde. Une délégation les accompagnait afin d’examiner les moyens de renforcer la coopération bilatérale et de promouvoir le partenariat stratégique entre les deux pays dans les secteurs agricole, animal et halieutique.",
      "Lors de cette rencontre, M. Farouk a souligné la profondeur des relations historiques et fraternelles qui unissent l’Égypte et l’Ouganda. Il a rappelé les directives des dirigeants des deux pays visant à consolider la coopération entre les pays africains. Il a également insisté sur la nécessité de traduire les mémorandums d’entente signés entre Le Caire et Kampala en projets de développement et en investissements concrets.",
      "Les discussions ont porté sur la poursuite des approvisionnements en vaccins contre la fièvre aphteuse et sur l’élargissement de la fourniture de produits vétérinaires destinés à protéger les cheptels des deux pays.",
      "La rencontre a également permis d’examiner les moyens d’ouvrir de nouvelles perspectives au secteur privé, aux entrepreneurs et aux investisseurs, afin de développer des projets agricoles et d’élevage conjoints. Les deux parties ont souligné l’importance du soutien aux entreprises et des partenariats commerciaux contribuant au développement économique.",
      "Les deux ministres ont enfin discuté de l’ouverture du marché ougandais aux produits égyptiens de la volaille et aux œufs, ainsi que des possibilités de coopération technique entre les laboratoires et les centres de recherche.",
    ],
  },
  {
    slug: "us-egypt",
    headerTitle: "États-Unis–Égypte",
    headline: "Grande commission mixte États-Unis–Égypte",
    image: "/bcb-farm-news/us-egypt.jpg",
    paragraphs: [
      "Le ministre de l’Investissement et du Commerce extérieur, Mohamed Farid, le sous-secrétaire adjoint au Commerce des États-Unis pour le Moyen-Orient et l’Afrique, Mark Mitchell, ainsi qu’une délégation de l’ambassade américaine au Caire conduite par le conseiller commercial Paul Oliva, ont examiné les moyens de renforcer la coopération économique et les investissements entre les deux pays.",
      "Le ministère œuvre à lever les obstacles auxquels peuvent être confrontés les investisseurs américains, à améliorer l’environnement d’investissement et à simplifier les procédures, afin d’attirer davantage de capitaux et de renforcer la participation du secteur privé au développement économique.",
      "Les discussions ont porté sur l’évolution des échanges commerciaux entre les deux pays et sur plusieurs possibilités d’investissement, notamment dans les secteurs minier et de l’intelligence artificielle.",
    ],
  },
  {
    slug: "vet-campaign",
    headerTitle: "Mercredi 25 mars 2026 · 09 h 34",
    headline:
      "Agriculture : plus de 46 000 bovins et 66 000 volailles traités et examinés gratuitement",
    image: "/bcb-farm-news/vet-campaign.jpg",
    paragraphs: [
      "Alaa Farouk, ministre de l’Agriculture et de la Réhabilitation des terres, a déclaré qu’en coopération avec le Parti de l’Avenir de la Nation, 26 convois vétérinaires avaient été déployés en octobre dans les gouvernorats de la République. Ils ont traité et examiné gratuitement plus de 46 000 têtes de bétail et 66 000 volailles pour les petits éleveurs et les agriculteurs.",
      "Cette opération s’inscrit dans le cadre d’un protocole de coopération entre le ministère et le parti, ainsi que des directives visant à soutenir les éleveurs, préserver le bétail, accompagner les agriculteurs et renforcer la sécurité alimentaire.",
      "Les responsables ont également évoqué la poursuite des convois vétérinaires, la mise à disposition de fournitures médicales et le soutien aux éleveurs dans les gouvernorats.",
    ],
  },
];

export const newsFaq = [
  {
    question: "Comment commencer à gagner de l'argent ?",
    answer:
      "Tout d'abord, vous devez créer un compte agricole, puis y déposer des fonds. Une fois le paiement effectué, vous pourrez acheter le produit. Vous recevrez alors un revenu quotidien fixe, que vous devez collecter chaque jour sur la section collecte. Le revenu est ajouté au solde de votre compte agricole et la collecte est mis à jour chaque jour a 00h01 UTC",
  },
  {
    question: "Quel est le montant minimum d'investissement?",
    answerHeading: "Quel est le montant minimum d'investissement ?",
    answer:
      "Le montant minimum d'investissement pour un produit est de 3 000 FCFA. Le cycle d'investissement est de 365 jours, avec un gain quotidien de 150 FCFA. Les gains sont versés automatiquement toutes les 24 heures et peuvent être retirés à tout moment.",
  },
  {
    question: "Comment gagner gratuitement?",
    answerHeading: "Comment gagner gratuitement ?",
    answer:
      "Investir dans les produits avicoles de BCB Farms est un moyen sûr de gagner de l'argent. Bien sûr, vous pouvez également promouvoir BCB Farms pour générer des revenus gratuits. Vous recevrez une commission d'investissement de 10 %, un bonus allant de 350 à 36 150 CFA et un rendement quotidien de 15 % sur la ferme grâce à vos affiliés (10% niveau1, 3% niveau2, 2% niveau3).",
  },
  {
    question: "Quels sont les avantages de VIP ?",
    answerHeading: "Quels sont les avantages du niveau VIP ?",
    answer:
      "En promouvant votre ferme, vous pouvez non seulement générer des revenus gratuits, mais aussi améliorer votre statut VIP et acquérir davantage de produits avicoles, augmentant ainsi vos revenus quotidiens. En atteignant le niveau VIP 6, vous pourrez nous rejoindre en tant qu'e-manager et toucher un salaire mensuel de 240 000 CFA.",
  },
  {
    question: "Quel est le montant minimum de retrait ?",
    answer:
      "Nos heures de retrait sont du lundi au vendredi, de 9 h à 17 h. Vous pouvez demander un retrait à tout moment pendant cette période. Le montant minimum de retrait est de 800 FCFA.",
  },
  {
    question: "Comment fonctionne le parrainage et les commissions ?",
    answerHeading: "Comment parrainer des membres ?",
    answer:
      "Depuis la page « Mon équipe », partagez votre code ou votre lien d’invitation. Une commission est attribuée selon le niveau de parrainage lorsqu’un filleul effectue son premier achat payé d’un produit stable. Les achats de produits gratuits, les produits d’activité et les achats suivants ne déclenchent pas de commission. Consultez la page « Règles » pour connaître les taux en vigueur.",
  },
  {
    question: "Comment protéger mon compte et changer mon mot de passe ?",
    answerHeading: "Comment protéger mon compte ?",
    answer:
      "Ne partagez jamais vos identifiants ou votre mot de passe, même avec le service client. Pour modifier votre mot de passe, ouvrez « Compte », puis « Changer le mot de passe » et saisissez votre mot de passe actuel. Vous pouvez modifier votre adresse e-mail depuis « Informations personnelles ».",
  },
];
