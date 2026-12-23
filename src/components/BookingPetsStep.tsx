import React from 'react';
import { Minus, Plus } from 'lucide-react';

interface BookingPetsStepProps {
  dogCount: number;
  catCount: number;
  otherCount: number;
  onDogCountChange: React.Dispatch<React.SetStateAction<number>>;
  onCatCountChange: React.Dispatch<React.SetStateAction<number>>;
  onOtherCountChange: React.Dispatch<React.SetStateAction<number>>;
  onSelectHomeOnly: () => void;
}

interface PetCounterRowConfig {
  key: string;
  emoji: string;
  label: string;
  count: number;
  decreaseLabel: string;
  increaseLabel: string;
  onChange: React.Dispatch<React.SetStateAction<number>>;
}

const MAX_TOTAL_PETS = 4;

export function BookingPetsStep({
  dogCount,
  catCount,
  otherCount,
  onDogCountChange,
  onCatCountChange,
  onOtherCountChange,
  onSelectHomeOnly,
}: BookingPetsStepProps) {
  const totalPets = dogCount + catCount + otherCount;

  const petRows: PetCounterRowConfig[] = [
    {
      key: 'dog',
      emoji: '🐶',
      label: 'Dogs',
      count: dogCount,
      decreaseLabel: 'Decrease dog count',
      increaseLabel: 'Increase dog count',
      onChange: onDogCountChange,
    },
    {
      key: 'cat',
      emoji: '🐱',
      label: 'Cats',
      count: catCount,
      decreaseLabel: 'Decrease cat count',
      increaseLabel: 'Increase cat count',
      onChange: onCatCountChange,
    },
    {
      key: 'other',
      emoji: '🦜',
      label: 'Other',
      count: otherCount,
      decreaseLabel: 'Decrease other pet count',
      increaseLabel: 'Increase other pet count',
      onChange: onOtherCountChange,
    },
  ];

  return (
    <div className="bms-step-group bms-step-2">
      <div className="bms-step-title">
        <span className="bms-number">2</span>
        Pets (4 max)
      </div>

      <div className="bms-pet-counters-container">
        {petRows.map((row) => (
          <div key={row.key} className={`bms-pet-row ${row.count > 0 ? 'has-pets' : ''}`}>
            <div className="bms-pet-label-group">
              <span className="bms-pet-emoji">{row.emoji}</span>
              <span className="bms-pet-name">{row.label}</span>
            </div>
            <div className="bms-pet-stepper">
              <button
                type="button"
                disabled={row.count <= 0}
                onClick={() => row.onChange((prev) => Math.max(0, prev - 1))}
                className="bms-circle-btn"
                aria-label={row.decreaseLabel}
              >
                <Minus size={12} />
              </button>
              <span className="bms-counter-value">{row.count}</span>
              <button
                type="button"
                disabled={totalPets >= MAX_TOTAL_PETS}
                onClick={() => row.onChange((prev) => Math.min(MAX_TOTAL_PETS, prev + 1))}
                className="bms-circle-btn"
                aria-label={row.increaseLabel}
              >
                <Plus size={12} />
              </button>
            </div>
          </div>
        ))}

        {/* Home Only */}
        <button
          type="button"
          onClick={onSelectHomeOnly}
          className={`bms-pet-row bms-home-only-tile ${totalPets === 0 ? 'active' : ''}`}
        >
          <div className="bms-pet-label-group">
            <span className="bms-pet-emoji">🏡</span>
            <span className="bms-pet-name">Home Only</span>
          </div>
          <span className="bms-toggle-indicator">{totalPets === 0 ? '✓' : ''}</span>
        </button>
      </div>
    </div>
  );
}
