import type { BookingRequest } from '../types.ts';

function toSafeCount(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0;
}

/**
 * Shared helper to format human-readable pet descriptions.
 */
export function formatPetTypeLabel(booking: Partial<BookingRequest>): string {
  if (
    booking.dogCount !== undefined ||
    booking.catCount !== undefined ||
    booking.otherCount !== undefined
  ) {
    const dogs = toSafeCount(booking.dogCount);
    const cats = toSafeCount(booking.catCount);
    const others = toSafeCount(booking.otherCount);
    const parts: string[] = [];
    if (dogs > 0) {
      parts.push(`${dogs} ${dogs === 1 ? 'Dog' : 'Dogs'}`);
    }
    if (cats > 0) {
      parts.push(`${cats} ${cats === 1 ? 'Cat' : 'Cats'}`);
    }
    if (others > 0) {
      parts.push(`${others} ${others === 1 ? 'Other' : 'Others'}`);
    }
    if (parts.length > 0) {
      return parts.join(', ');
    }
    return 'No Pets';
  }

  const petCount = toSafeCount(booking.petCount);
  if (booking.petType === 'none' || petCount <= 0) return 'No Pets';
  if (booking.petType === 'dog') return `${petCount} ${petCount === 1 ? 'Dog' : 'Dogs'}`;
  if (booking.petType === 'cat') return `${petCount} ${petCount === 1 ? 'Cat' : 'Cats'}`;
  if (booking.petType === 'other') return `${petCount} ${petCount === 1 ? 'Other' : 'Others'}`;
  if (booking.petType === 'mixed') return `${petCount} Mixed Pets`;

  return `${petCount} Pets`;
}

/**
 * Shared helper to format booking duration in nights.
 */
export function formatBookingDuration(booking: Partial<BookingRequest>): string {
  const nights = toSafeCount(booking.duration);
  if (nights <= 0) {
    return 'Not specified';
  }
  return `${nights} ${nights === 1 ? 'night' : 'nights'}`;
}
