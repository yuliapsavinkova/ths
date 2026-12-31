import React from 'react';
import { Mail, MapPin, MessageSquare, Phone, User } from 'lucide-react';

interface BookingContactStepProps {
  name: string;
  email: string;
  phone: string;
  location: string;
  notes: string;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onNotesChange: (value: string) => void;
}

export function BookingContactStep({
  name,
  email,
  phone,
  location,
  notes,
  onNameChange,
  onEmailChange,
  onPhoneChange,
  onLocationChange,
  onNotesChange,
}: BookingContactStepProps) {
  return (
    <div className="bms-step-group bms-step-4">
      <div className="bms-step-title">
        <span className="bms-number">3</span>
        Contact Details
      </div>

      <div className="bms-fields-grid">
        <div className="bms-field">
          <label htmlFor="bms-name-input" className="bms-field-label">
            <User size={12} /> Name
          </label>
          <input
            id="bms-name-input"
            type="text"
            required
            autoComplete="name"
            placeholder="e.g. John Smith"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            maxLength={150}
            className="bms-text-input"
            aria-label="Your full name"
          />
        </div>

        <div className="bms-field">
          <label htmlFor="bms-email-input" className="bms-field-label">
            <Mail size={12} /> Email
          </label>
          <input
            id="bms-email-input"
            type="email"
            required
            autoComplete="email"
            placeholder="e.g. john@mail.com"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            maxLength={150}
            className="bms-text-input"
            aria-label="Your email address"
          />
        </div>

        <div className="bms-field">
          <label htmlFor="bms-phone-input" className="bms-field-label">
            <Phone size={12} /> Phone
          </label>
          <input
            id="bms-phone-input"
            type="tel"
            autoComplete="tel"
            placeholder="e.g. (555) 234-5678"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            maxLength={50}
            className="bms-text-input"
            aria-label="Your phone number"
          />
        </div>

        <div className="bms-field">
          <label htmlFor="bms-location-input" className="bms-field-label">
            <MapPin size={12} /> Location
          </label>
          <input
            id="bms-location-input"
            type="text"
            placeholder="e.g. San Francisco"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            maxLength={150}
            className="bms-text-input"
            aria-label="Your location or neighborhood"
          />
        </div>

        <div className="bms-field col-span-2">
          <label htmlFor="bms-notes-input" className="bms-field-label">
            <MessageSquare size={12} />
            Message
          </label>
          <textarea
            id="bms-notes-input"
            placeholder="Tell me about your trip, your pets' routines, or any special needs..."
            rows={5}
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            maxLength={3000}
            className="bms-textarea"
            aria-label="Additional notes or details about your sit"
          />
        </div>
      </div>
    </div>
  );
}
