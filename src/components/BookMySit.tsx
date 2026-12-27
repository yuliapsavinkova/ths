import React, { useState, useEffect, useMemo, useRef, FormEvent } from 'react';
import { Calendar } from 'lucide-react';
import { PrivacyDisclosure } from './PrivacyDisclosure';
import { BookingConfirmation } from './BookingConfirmation';
import { BookingPetsStep } from './BookingPetsStep';
import { BookingContactStep } from './BookingContactStep';
import { BookingReceiptCard } from './BookingReceiptCard';
import ReferralPerkCard from './ReferralPerkCard';
import { PawIcon } from './Icons';
import { getDatesDiff, calculateEndDateStr, getLocalDateStr } from '../utils/calendarUtils';
import { calculateBookingPricing } from '../utils/pricingUtils';
import { EMAIL_REGEX } from '../utils/emailUtils';
import { BookingRequest } from '../types';

interface MilestonePreset {
  days?: number;
  months?: number;
  label: string;
  sublabel: string;
  price: string;
}

const MILESTONE_PRESETS: MilestonePreset[] = [
  { days: 7, label: '1 Week', sublabel: '7 Nights', price: '$299' },
  { days: 30, months: 1, label: '1 Month', sublabel: '30 Nights', price: '$999' },
];

interface BookMySitProps {
  initialDuration?: number;
  initialPetType?: 'dog' | 'cat' | 'mixed' | 'other' | 'none';
  initialPetCount?: number;
  initialHasMedications?: boolean;
  initialHasSeniorPets?: boolean;
  initialStartDate?: string;
  initialEndDate?: string;
}

export default function BookMySit({
  initialDuration = 30,
  initialPetType = 'none',
  initialPetCount = 0,
  initialHasMedications = false,
  initialHasSeniorPets = false,
  initialStartDate = '',
  initialEndDate = '',
}: BookMySitProps) {
  // System date anchor for min picker limits (visitor's local calendar date)
  const todayStr = getLocalDateStr();

  // ─── DATE & DURATION STATE ───
  const [startDate, setStartDate] = useState<string>(() => {
    if (initialStartDate) return initialStartDate;
    return getLocalDateStr();
  });
  const [endDate, setEndDate] = useState<string>(() => {
    if (initialEndDate) return initialEndDate;
    if (initialStartDate && initialDuration) {
      return calculateEndDateStr(initialStartDate, initialDuration);
    }
    const defaultEnd = new Date();
    defaultEnd.setDate(defaultEnd.getDate() + initialDuration);
    return getLocalDateStr(defaultEnd);
  });
  const [duration, setDuration] = useState<number>(initialDuration);

  // ─── PET PROFILE STATE ───
  const [dogCount, setDogCount] = useState<number>(() => {
    const safeCount = Math.min(4, Math.max(0, initialPetCount));
    if (initialPetType === 'dog') return safeCount;
    if (initialPetType === 'mixed') return Math.max(1, Math.floor(safeCount / 2));
    return 0;
  });
  const [catCount, setCatCount] = useState<number>(() => {
    const safeCount = Math.min(4, Math.max(0, initialPetCount));
    if (initialPetType === 'cat') return safeCount;
    if (initialPetType === 'mixed') return Math.max(1, Math.ceil(safeCount / 2));
    return 0;
  });
  const [otherCount, setOtherCount] = useState<number>(() => {
    const safeCount = Math.min(4, Math.max(0, initialPetCount));
    if (initialPetType === 'other') return safeCount;
    return 0;
  });

  // ─── CARE OPTIONS ───
  const [hasMedications, setHasMedications] = useState<boolean>(initialHasMedications);
  const [hasSeniorPets, setHasSeniorPets] = useState<boolean>(initialHasSeniorPets);
  const [largeGarden, setLargeGarden] = useState<boolean>(false);

  // ─── CONTACT & CLIENT PERKS ───
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [isRepeatClient, setIsRepeatClient] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');
  const [hpTrap, setHpTrap] = useState<string>('');

  // ─── SYSTEM STATUS ───
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmationMeta, setConfirmationMeta] = useState<{
    clientConfirmationSent?: boolean;
    emailConfigured?: boolean;
  }>({});
  const [submittedBooking, setSubmittedBooking] = useState<BookingRequest | null>(null);

  // DOM Refs for smooth viewport alignment across mobile / iOS Safari
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const successPanelRef = useRef<HTMLDivElement | null>(null);

  // Reliable scroll helper to ensure the booking header and active content stay in view
  const scrollToBookingTop = () => {
    // Unfocus any active inputs or submit buttons to dismiss mobile keyboards
    if (document.activeElement && 'blur' in document.activeElement) {
      (document.activeElement as HTMLElement).blur();
    }

    const targetElement =
      document.getElementById('booking-section-header') ||
      document.getElementById('booking-form-section') ||
      widgetRef.current;

    if (targetElement) {
      const headerOffset = 90; // Clearance for mobile/desktop sticky header
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = targetElement.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = Math.max(0, elementPosition - headerOffset);

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
    }
  };

  // Scroll to success panel immediately and after DOM reflow
  useEffect(() => {
    if (isSuccess) {
      scrollToBookingTop();
      const timer = setTimeout(() => {
        scrollToBookingTop();
        if (successPanelRef.current) {
          successPanelRef.current.focus({ preventScroll: true });
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isSuccess]);

  // Derive exact night count synchronously from dates to match server calculation
  const effectiveDuration =
    startDate && endDate && endDate > startDate
      ? getDatesDiff(startDate, endDate)
      : Math.max(1, duration);

  // ─── PRICING BREAKDOWN (synchronous, zero stale render frames) ───
  const pricing = useMemo(
    () =>
      calculateBookingPricing({
        duration: effectiveDuration,
        dogCount,
        catCount,
        otherCount,
        hasSeniorPets,
        hasMedications,
        largeGarden,
        isRepeatClient,
      }),
    [
      effectiveDuration,
      dogCount,
      catCount,
      otherCount,
      hasSeniorPets,
      hasMedications,
      largeGarden,
      isRepeatClient,
    ],
  );

  // Synchronize internal state with changes to props
  useEffect(() => {
    if (initialStartDate) setStartDate(initialStartDate);
    if (initialEndDate) setEndDate(initialEndDate);
    if (initialDuration) setDuration(initialDuration);
  }, [initialStartDate, initialEndDate, initialDuration]);

  useEffect(() => {
    const safeCount = Math.min(4, Math.max(0, initialPetCount));
    if (initialPetType === 'dog') {
      setDogCount(safeCount);
      setCatCount(0);
      setOtherCount(0);
    } else if (initialPetType === 'cat') {
      setDogCount(0);
      setCatCount(safeCount);
      setOtherCount(0);
    } else if (initialPetType === 'mixed') {
      setDogCount(Math.max(1, Math.floor(safeCount / 2)));
      setCatCount(Math.max(1, Math.ceil(safeCount / 2)));
      setOtherCount(0);
    } else if (initialPetType === 'other') {
      setDogCount(0);
      setCatCount(0);
      setOtherCount(safeCount);
    } else {
      setDogCount(0);
      setCatCount(0);
      setOtherCount(0);
    }
  }, [initialPetType, initialPetCount]);

  useEffect(() => {
    setHasMedications(initialHasMedications);
  }, [initialHasMedications]);

  useEffect(() => {
    setHasSeniorPets(initialHasSeniorPets);
  }, [initialHasSeniorPets]);

  // Sync dates & duration
  useEffect(() => {
    if (startDate && endDate) {
      const computedNights = getDatesDiff(startDate, endDate);
      if (computedNights !== duration) {
        setDuration(computedNights);
      }
    }
  }, [startDate, endDate]);

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (val) {
      if (!endDate || endDate <= val) {
        const computedEnd = calculateEndDateStr(val, Math.max(1, duration));
        setEndDate(computedEnd);
      } else {
        const computedNights = getDatesDiff(val, endDate);
        setDuration(Math.max(1, computedNights));
      }
    }
  };

  const handleEndDateChange = (val: string) => {
    if (!val) {
      setEndDate('');
      return;
    }
    const currentStart = startDate || todayStr;
    if (val <= currentStart) {
      // Enforce at least 1 night
      const adjustedEnd = calculateEndDateStr(currentStart, 1);
      setEndDate(adjustedEnd);
      setDuration(1);
    } else {
      setEndDate(val);
      const computedNights = getDatesDiff(currentStart, val);
      setDuration(Math.max(1, computedNights));
    }
  };

  const handleMilestoneSelect = (item: MilestonePreset) => {
    const start = startDate || todayStr;
    if (!startDate) {
      setStartDate(start);
    }
    const nightsCount = Math.max(1, item.days ?? 30);
    const end = calculateEndDateStr(start, nightsCount);
    setEndDate(end);
    setDuration(nightsCount);
  };

  // Listen for milestone selections from hero rate badge circle
  useEffect(() => {
    const applyMilestoneDetail = (detail?: { type?: 'week' | 'month'; days?: number }) => {
      if (detail?.type === 'week' || detail?.days === 7) {
        handleMilestoneSelect(MILESTONE_PRESETS[0]);
      } else if (detail?.type === 'month' || detail?.days === 30) {
        handleMilestoneSelect(MILESTONE_PRESETS[1]);
      }
    };

    const win = window as Window & {
      __bmsPendingMilestone?: { type?: 'week' | 'month'; days?: number };
    };
    if (win.__bmsPendingMilestone) {
      applyMilestoneDetail(win.__bmsPendingMilestone);
      delete win.__bmsPendingMilestone;
    }

    const handleMilestoneEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ type?: 'week' | 'month'; days?: number }>;
      delete win.__bmsPendingMilestone;
      applyMilestoneDetail(customEvent.detail);
    };
    window.addEventListener('bms-select-milestone', handleMilestoneEvent);
    return () => {
      window.removeEventListener('bms-select-milestone', handleMilestoneEvent);
    };
  }, [startDate]);


  const handleReset = () => {
    const today = new Date();
    const defaultEnd = new Date();
    defaultEnd.setDate(defaultEnd.getDate() + 30);

    setStartDate(getLocalDateStr(today));
    setEndDate(getLocalDateStr(defaultEnd));
    setDuration(30);

    setDogCount(0);
    setCatCount(0);
    setOtherCount(0);

    setHasMedications(false);
    setHasSeniorPets(false);
    setLargeGarden(false);

    setName('');
    setEmail('');
    setPhone('');
    setLocation('');
    setIsRepeatClient(false);
    setNotes('');
    setHpTrap('');
    setSubmittedBooking(null);
    setSubmitError(null);
    setConfirmationMeta({});
    setIsSuccess(false);

    // Scroll to the start of the form immediately and after DOM expansion
    scrollToBookingTop();
    setTimeout(() => {
      scrollToBookingTop();
    }, 60);
  };

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_REGEX.test(trimmedEmail);

  const isFormValid =
    name.trim().length > 0 &&
    isEmailValid &&
    duration >= 1 &&
    Boolean(startDate) &&
    Boolean(endDate) &&
    dogCount + catCount + otherCount <= 4;

  const getCurrentBookingData = (): BookingRequest => {
    const derivedPetType =
      (dogCount > 0 && catCount > 0) ||
      (dogCount > 0 && otherCount > 0) ||
      (catCount > 0 && otherCount > 0)
        ? 'mixed'
        : dogCount > 0
          ? 'dog'
          : catCount > 0
            ? 'cat'
            : otherCount > 0
              ? 'other'
              : 'none';

    return {
      name,
      email,
      phone,
      location,
      isRepeatClient,
      startDate,
      endDate,
      duration: effectiveDuration,
      petCount: dogCount + catCount + otherCount,
      petType: derivedPetType,
      dogCount,
      catCount,
      otherCount,
      hasMedications,
      hasSeniorPets,
      largeGarden,
      notes,
      pricing,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!name.trim()) {
      setSubmitError('Please enter your name before submitting.');
      return;
    }

    if (!isEmailValid) {
      setSubmitError('Please enter a valid email address so I can follow up with you.');
      return;
    }

    if (!isFormValid) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const bookingPayload = getCurrentBookingData();

    try {
      const response = await fetch('/api/submit-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...bookingPayload, hpTrap, source: 'bookmysit_v2' }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data || data.success === false) {
        throw new Error(
          data?.message ||
            'Unable to submit your sit request right now. Please try again or use the direct email option below.',
        );
      }

      setSubmittedBooking(bookingPayload);
      setConfirmationMeta({
        clientConfirmationSent: data.clientConfirmationSent,
        emailConfigured: data.emailConfigured,
      });
      setIsSuccess(true);
    } catch (err: unknown) {
      console.error('Booking submit error:', err);
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to submit your sit request right now. Please try again or use the direct email option below.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="booking-form-section">
      <div className="wrap" id="booking-section-wrap">
        <div className="section-header" id="booking-section-header">
          <span className="section-tag">
            <PawIcon size={14} /> Get Estimate
          </span>
          <h2 className="section-title">Your Trip Details</h2>
          <p className="section-subtitle">
            Tell me about your travel dates, location, pets, and any special needs.
          </p>
        </div>

        <div id="bookmysit-app-widget" ref={widgetRef} className="bms-flex-outer-container">
      {isSuccess ? (
        <BookingConfirmation
          booking={submittedBooking || getCurrentBookingData()}
          onReset={handleReset}
          panelRef={successPanelRef}
          clientConfirmationSent={confirmationMeta.clientConfirmationSent}
          emailConfigured={confirmationMeta.emailConfigured}
        />
      ) : (
        <form onSubmit={handleSubmit} className="bms-form">
          <div className="hp-field" aria-hidden="true">
            <label htmlFor="bms-hp-x9">Leave this field empty</label>
            <input
              id="bms-hp-x9"
              name="hp_x9_confirm"
              type="text"
              value={hpTrap}
              onChange={(e) => setHpTrap(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              data-1p-ignore="true"
              data-lpignore="true"
              data-bwignore="true"
            />
          </div>
          <div className="bms-form-flex-container">
            <div className="bms-flex-col bms-col-left">
              {/* STEP 1: DATES & STAY LENGTH */}
              <div className="bms-step-group bms-step-1">
                <div className="bms-step-title">
                  <span className="bms-number">1</span>
                  Travel Dates
                </div>

                <div className="bms-dates-row">
                  <div className="bms-input-wrapper">
                    <label htmlFor="bms-start-date-input" className="bms-input-icon-label">
                      <Calendar size={12} /> Check-in
                    </label>
                    <input
                      id="bms-start-date-input"
                      type="date"
                      required
                      min={todayStr}
                      value={startDate}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className="bms-date-input"
                      aria-label="Check-in date"
                    />
                  </div>
                  <div className="bms-input-wrapper">
                    <label htmlFor="bms-end-date-input" className="bms-input-icon-label">
                      <Calendar size={12} /> Check-out
                    </label>
                    <input
                      id="bms-end-date-input"
                      type="date"
                      required
                      min={calculateEndDateStr(startDate || todayStr, 1)}
                      value={endDate}
                      onChange={(e) => handleEndDateChange(e.target.value)}
                      className="bms-date-input"
                      aria-label="Check-out date"
                    />
                  </div>
                </div>
              </div>

              {/* STEP 2: PET COUNTS (Horizontal compact counter) */}
              <BookingPetsStep
                dogCount={dogCount}
                catCount={catCount}
                otherCount={otherCount}
                onDogCountChange={setDogCount}
                onCatCountChange={setCatCount}
                onOtherCountChange={setOtherCount}
                onSelectHomeOnly={() => {
                  setDogCount(0);
                  setCatCount(0);
                  setOtherCount(0);
                }}
              />

              {/* 
              TEMPORARILY COMMENTED OUT - DO NOT DELETE:
              Step 3 (Specialized Care) is hidden for now and will be added back later.
            */}
              {/* 
            <div className="bms-step-group bms-step-3">
              <div className="bms-step-title">
                <span className="bms-number">3</span>
                Specialized Care
              </div>
              <div className="bms-care-rows-list">
                <label className={`bms-care-row-card ${hasSeniorPets ? 'active' : ''}`}>
                  <input
                    type="checkbox"
                    checked={hasSeniorPets}
                    onChange={(e) => setHasSeniorPets(e.target.checked)}
                    className="bms-checkbox"
                  />
                  <div className="bms-care-info">
                    <span className="bms-care-label">{SPECIALIZED_CARE_OPTIONS.highEnergy.label}</span>
                    <span className="bms-care-desc">
                      {SPECIALIZED_CARE_OPTIONS.highEnergy.description}
                    </span>
                  </div>
                </label>

                <label className={`bms-care-row-card ${hasMedications ? 'active' : ''}`}>
                  <input
                    type="checkbox"
                    checked={hasMedications}
                    onChange={(e) => setHasMedications(e.target.checked)}
                    className="bms-checkbox"
                  />
                  <div className="bms-care-info">
                    <span className="bms-care-label">{SPECIALIZED_CARE_OPTIONS.medications.label}</span>
                    <span className="bms-care-desc">
                      {SPECIALIZED_CARE_OPTIONS.medications.description}
                    </span>
                  </div>
                </label>

                <label className={`bms-care-row-card ${largeGarden ? 'active' : ''}`}>
                  <input
                    type="checkbox"
                    checked={largeGarden}
                    onChange={(e) => setLargeGarden(e.target.checked)}
                    className="bms-checkbox"
                  />
                  <div className="bms-care-info">
                    <span className="bms-care-label">{SPECIALIZED_CARE_OPTIONS.garden.label}</span>
                    <span className="bms-care-desc">
                      {SPECIALIZED_CARE_OPTIONS.garden.description}
                    </span>
                  </div>
                </label>
              </div>
            </div>
            */}

              {/* STEP 3 (formerly STEP 4): CONTACT DETAILS */}
              <BookingContactStep
                name={name}
                email={email}
                phone={phone}
                location={location}
                notes={notes}
                onNameChange={setName}
                onEmailChange={setEmail}
                onPhoneChange={setPhone}
                onLocationChange={setLocation}
                onNotesChange={setNotes}
              />
            </div>

            <div className="bms-flex-col bms-col-right">
              {/* STEP 5: REVIEW AND SUBMIT */}
              <BookingReceiptCard
                startDate={startDate}
                endDate={endDate}
                effectiveDuration={effectiveDuration}
                dogCount={dogCount}
                catCount={catCount}
                otherCount={otherCount}
                pricing={pricing}
                isRepeatClient={isRepeatClient}
                onRepeatClientChange={setIsRepeatClient}
                submitError={submitError}
                isSubmitting={isSubmitting}
                isFormValid={isFormValid}
                hasRequiredContact={Boolean(name.trim() && trimmedEmail)}
                isEmailValid={isEmailValid}
              />
            </div>
          </div>

          {/* Friend & Neighbor Referral Reward Card */}
          <ReferralPerkCard id="bms-form-referral-perk" />

          <PrivacyDisclosure type="booking" align="center" />
        </form>
      )}
        </div>
      </div>
    </section>
  );
}
