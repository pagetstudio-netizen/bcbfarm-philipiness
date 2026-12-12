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
    title: "Egypt in action",
    image: "/bcb-farm-news/egypt-action.jpg",
    views: 3_284_001,
    type: "article",
  },
  {
    slug: "faq",
    title: "Frequently asked questions",
    image: "/bcb-farm-news/faq-poultry.jpg",
    views: 602_548,
    type: "faq",
  },
  {
    slug: "cooperation",
    title: "Bilateral cooperation",
    image: "/bcb-farm-news/bilateral.jpg",
    type: "article",
  },
  {
    slug: "us-egypt",
    title: "U.S.–Egypt Joint Commission",
    image: "/bcb-farm-news/us-egypt.jpg",
    type: "article",
  },
  {
    slug: "vet-campaign",
    title: "Agriculture: 46,000 cattle and 66,000 poultry examined for free",
    image: "/bcb-farm-news/vet-campaign.jpg",
    type: "article",
  },
];

export const newsArticles: NewsArticle[] = [
  {
    slug: "egypt-action",
    headerTitle: "Egypt in action",
    headline: "Egypt in action",
    image: "/bcb-farm-news/egypt-action.jpg",
    paragraphs: [],
  },
  {
    slug: "cooperation",
    headerTitle: "Bilateral cooperation",
    headline:
      "Agriculture minister calls for stronger strategic partnership and agricultural integration with Uganda",
    image: "/bcb-farm-news/bilateral.jpg",
    paragraphs: [
      "Egyptian Minister of Agriculture and Land Reclamation Alaa Farouk met with Ugandan Minister of Agriculture, Animal Industry and Fisheries Frank Kagyigyi Tumwebaze and Ugandan State Minister for Agriculture, Animal Husbandry and Fisheries Robert Ndouga Migadde. The delegation discussed ways to strengthen bilateral cooperation and the strategic partnership between the two countries in agriculture, livestock, and fisheries.",
      "Farouk highlighted the long-standing relations between Egypt and Uganda and the two countries' leaders' direction to strengthen cooperation among African nations. He also emphasized turning memorandums signed between Cairo and Kampala into development projects and concrete investments.",
      "Discussions covered continued supplies of foot-and-mouth disease vaccines and expanded supplies of veterinary products to protect livestock in both countries.",
      "The meeting also explored opportunities for private-sector companies, entrepreneurs, and investors to develop joint agriculture and livestock projects. Both sides highlighted the value of business support and commercial partnerships that contribute to economic development.",
      "The ministers also discussed opening the Ugandan market to Egyptian poultry and eggs, as well as technical cooperation between laboratories and research centers.",
    ],
  },
  {
    slug: "us-egypt",
    headerTitle: "United States–Egypt",
    headline: "U.S.–Egypt Joint Commission",
    image: "/bcb-farm-news/us-egypt.jpg",
    paragraphs: [
      "Minister of Investment and Foreign Trade Mohamed Farid, U.S. Deputy Assistant Secretary of Commerce for the Middle East and Africa Mark Mitchell, and a delegation from the U.S. Embassy in Cairo led by Commercial Counselor Paul Oliva discussed ways to strengthen economic cooperation and investment between the two countries.",
      "The ministry is working to remove barriers for U.S. investors, improve the investment climate, and simplify procedures to attract more capital and increase private-sector participation in economic development.",
      "The discussions covered trade between the two countries and investment opportunities, including mining and artificial intelligence.",
    ],
  },
  {
    slug: "vet-campaign",
    headerTitle: "Wednesday, March 25, 2026 · 9:34 AM",
    headline:
      "Agriculture: more than 46,000 cattle and 66,000 poultry treated and examined for free",
    image: "/bcb-farm-news/vet-campaign.jpg",
    paragraphs: [
      "Agriculture and Land Reclamation Minister Alaa Farouk said that, in cooperation with the Nation's Future Party, 26 veterinary convoys were sent to governorates in October. They treated and examined more than 46,000 cattle and 66,000 poultry at no charge for small-scale livestock farmers and agricultural producers.",
      "The initiative is part of a cooperation protocol between the ministry and the party, along with efforts to support livestock farmers, protect herds, assist farmers, and strengthen food security.",
      "Officials also discussed continuing the veterinary convoys, providing medical supplies, and supporting livestock farmers in the governorates.",
    ],
  },
];

export const newsFaq = [
  {
    question: "How do I get started?",
    answer:
      "Create an account, add funds using a payment method configured by the administrator, and choose an item from the product catalog. Each product's price and terms are shown before purchase.",
  },
  {
    question: "How much do products cost?",
    answerHeading: "Where can I see product prices?",
    answer:
      "Open the product catalog to see current PHP prices and terms. The existing catalog is managed by the administrator.",
  },
  {
    question: "What free rewards are available?",
    answerHeading: "What rewards are available?",
    answer:
      "The default signup bonus is PHP 20. Referral rewards follow the current program rules and may be changed by an administrator.",
  },
  {
    question: "Where can I see product benefits?",
    answerHeading: "How do product terms work?",
    answer:
      "Each product's price, duration, and earnings terms are shown in the catalog and product details. Check those details before purchasing.",
  },
  {
    question: "What are the withdrawal settings?",
    answer:
      "The default minimum withdrawal is PHP 30, the fee is 0%, and withdrawals are available from 9:00 AM to 5:00 PM Philippines time. An administrator can change these settings.",
  },
  {
    question: "How do referrals and commissions work?",
    answerHeading: "How do I invite people?",
    answer:
      "Share your invitation code or link from the My Team page. Referral commission eligibility is based on a referred member's first paid stable-product purchase. Free products, activity products, and later purchases do not qualify. See Rules for current rates.",
  },
  {
    question: "How do I secure my account or change my password?",
    answerHeading: "How do I secure my account?",
    answer:
      "Never share your login details or password, including with customer support. To change your password, open Account, select Change Password, and enter your current password. You can update your email under Personal Information.",
  },
];
