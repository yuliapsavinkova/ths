export const CURRENT_YEAR = new Date().getFullYear();
export const SITE_LINK = 'yulia.sitterjourney.com';
export const CONTACT_EMAIL_PARTS = ['sitterjourney', 'gmail', 'com'] as const;
export const PRIVACY_LINK = 'https://sitterjourney.com/privacy';
export const DISCLOSURE_LINK = 'https://sitterjourney.com/disclosure';

export const REVIEWS_LINK = {
  text: 'All TrustedHousesitters Reviews →',
  url: 'https://www.trustedhousesitters.com/house-and-pet-sitters/united-states/california/san-francisco/l/6526245/',
};

export const SPECIALIZED_CARE_OPTIONS = {
  highEnergy: {
    id: 'highEnergy',
    label: 'High-Energy or Reactive Dogs',
    description: 'Separation anxiety care, reactive dog management, & long walks.',
  },
  medications: {
    id: 'medications',
    label: 'Specialized Medical Needs',
    description: 'Complex medication adherence, mobility assistance, vet appointments.',
  },
  garden: {
    id: 'garden',
    label: 'Garden & Plant Care',
    description: 'Watering routines, sensitive plant care & lawn maintenance.',
  },
} as const;

export const COVERAGE_AREAS = [
  'Los Altos',
  'Los Gatos',
  'Monte Sereno',
  'Mountain View',
  'San Francisco',
  'San Jose',
  'San Mateo',
  'Santa Cruz',
  'Saratoga',
  'Sunnyvale',
];

export const SITTER_IMAGES = {
  // Hero & Core sections
  hero: '/images/daisy.webp',
  advantageTrip: '/images/felix.webp',
  advantageRemote: '/images/nala.webp',

  // "THE IDEA" Section
  ideaCards: {
    whoIAm: '/images/toast.webp',
    experienceTrust: '/images/squid.webp',
    whatIAsk: '/images/bestier.webp',
  },

  // "WHAT IS INCLUDED" Section
  includedCards: {
    dailyPetCare: '/images/dallas-harper.webp',
    homePropertyCare: '/images/home-property-care.webp',
    specializedCare: '/images/spike.webp',
    noPetsProbs: '/images/plants-sit.webp',
  },

  // "WHERE I SIT" Section
  whereISitMap: '/images/where-i-sit-map.webp',
};
