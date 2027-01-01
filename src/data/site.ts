export const CURRENT_YEAR = new Date().getFullYear();
export const SITE_LINK = 'yulia.sitterjourney.com';
export const CONTACT_EMAIL_PARTS = ['sitterjourney', 'gmail', 'com'] as const;
export const PRIVACY_LINK = 'https://sitterjourney.com/privacy';
export const DISCLOSURE_LINK = 'https://sitterjourney.com/disclosure';

export const REVIEWS_LINK = {
  text: 'All TrustedHousesitters Reviews →',
  url: 'https://www.trustedhousesitters.com/house-and-pet-sitters/l/6526245/',
};

export const GOOGLE_REVIEWS_LINK = {
  text: 'Google Business Reviews',
  url: 'https://g.page/r/CSbvNNDCm1HxEBM',
};

export const TRUSTED_HOUSESITTERS_REF_LINK = 'https://www.trustedhousesitters.com/refer/raf943607/';

export const SITTER_IMAGES = {
  // Hero & Core sections
  hero: '/images/daisy.webp',
  advantageTrip: '/images/felix.webp',
  advantageRemote: '/images/nala.webp',

  // "THE IDEA" Section
  ideaCards: {
    whoIAm: '/images/kentucky-tuffy.webp',
    experienceTrust: '/images/squid.webp',
    whatIAsk: '/images/bestier.webp',
  },

  // "WHAT IS INCLUDED" Section
  includedCards: {
    dailyPetCare: '/images/bella-molly.webp',
    homePropertyCare: '/images/home-property-care.webp',
    specializedCare: '/images/spike.webp',
    noPetsProbs: '/images/plants-sit.webp',
  },

  // "WHERE I SIT" Section
  whereISitMap: '/images/where-i-sit-usa-map.webp',
  // Previous world map (kept for reference)
  // whereISitMap: '/images/where-i-sit-map.webp',
  promoDestinations: '/images/destinations-beach-home.webp',
  promoPetCare: '/images/pet-care-cat-sleeping.webp',
};
