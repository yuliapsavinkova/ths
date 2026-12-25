import { FaqItem } from '../types';
import { REFERRAL_PERK } from './policies';

export const FAQS: FaqItem[] = [
  {
    id: 'faq-live-in-meaning',
    question: 'What is live-in house sitting?',
    answer:
      'Live-in house sitting is a dedicated sitting service where a sitter lives in your home during your trip, staying overnight and spending most of the day there so your pets can remain comfortable in their normal routine. Your sitter provides attentive overnight care and extended daytime presence so your pets spend far less time alone.',
  },
  {
    id: 'faq1',
    question: 'Where do you sit?',
    answer:
      'For long sit arrangements, I sit across the USA and nationwide. I also welcome ongoing house and pet sitting arrangements for homeowners with multiple residences or regular travel plans. For select dates and locations that align with my travel plans, I offer free house and pet sitting — I only ask that you cover travel expenses (tickets or mileage to your destination).',
  },
  {
    id: 'faq2',
    question: 'Do you sit in any home?',
    answer:
      "Since I stay in your home full-time during your trip, its condition matters — not just for comfort, but for my ability to work remotely. I expect a clean, tidy space, working essentials (reliable Wi-Fi, hot water, and heating/cooling where appropriate), and a home that's in good working order. I treat your home with care and expect the same standard in return.",
  },
  {
    id: 'faq3',
    question: 'Why live in full time instead of drop-in visits?',
    answer:
      "Routine and presence. Staying in the home keeps your pets' schedule consistent and avoids the stress that comes from long gaps alone.",
  },
  {
    id: 'faq-exchange',
    question: 'Trying to decide between exchange and professional house sitting?',
    answer:
      'Exchange platforms (like TrustedHousesitters) can be a wonderful budget-friendly option for easygoing pets and homeowners with flexible needs. If your pets have medical needs, separation anxiety, strict routines, or you simply want guaranteed accountability and dedicated remote-work presence, a professional live-in sitter ensures customized, round-the-clock peace of mind.',
    linkText: 'Read my guide: Exchange vs. Professional House Sitting →',
    linkUrl:
      'https://sitterjourney.com/blog/trusted-housesitters-exchange-vs-professional-house-sitting',
  },
  {
    id: 'faq4',
    question: 'How do we confirm a booking?',
    answer: 'We schedule a video call, agree on expectations, and confirm with an agreement.',
  },
  {
    id: 'faq5',
    question: 'Do you have references or background checks?',
    answer: 'Yes. References and background verification are available upon request.',
    linkText: 'Or read verified reviews on TrustedHousesitters →',
    linkUrl:
      'https://www.trustedhousesitters.com/house-and-pet-sitters/united-states/california/san-francisco/l/6526245/',
  },
  {
    id: 'faq6',
    question: 'What happens in an emergency?',
    answer:
      'I contact you immediately and follow your provided veterinary or emergency instructions.',
  },
  {
    id: 'faq7',
    question: 'Are you a repeat client? Do you offer returning discounts?',
    answer:
      'Yes! Returning clients receive a 10% discount off their entire booking. Simply check the "Repeat Client" option when submitting your trip details.',
  },
  {
    id: 'faq8',
    question: 'How does the friend or neighbor referral reward work?',
    answer: `${REFERRAL_PERK.title} ${REFERRAL_PERK.description} (${REFERRAL_PERK.disclaimer})`,
  },
];
