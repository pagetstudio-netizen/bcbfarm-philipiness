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
    question: "Comment commencer à gagner de l’argent ?",
    answer:
      "Créez un compte, puis consultez les produits disponibles. Le prix, la durée et les revenus indiqués sur chaque offre sont ceux à vérifier avant de confirmer un achat.",
  },
  {
    question: "Quel est le montant minimum d’investissement ?",
    answer:
      "Le montant dépend du produit disponible. Consultez le prix affiché sur sa carte et les conditions présentées dans l’application avant de confirmer.",
  },
  {
    question: "Comment gagner gratuitement ?",
    answer:
      "Les tâches, récompenses et offres gratuites disponibles sont présentées dans l’application avec leurs conditions.",
  },
  {
    question: "Quels sont les avantages du niveau VIP ?",
    answer:
      "Les avantages associés à chaque niveau sont indiqués dans l’application. Ils peuvent varier selon les offres disponibles.",
  },
  {
    question: "Quel est le montant minimum de retrait ?",
    answer:
      "Le montant minimum et les conditions de retrait sont affichés sur la page Retrait avant la validation de la demande.",
  },
];
