import { Star } from 'lucide-react';
import './Reviews.css';

const SCORES = [1, 2, 3, 4, 5];
const LABELS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export function Stars({ value, size = 15 }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5`}>
      {SCORES.map((score) => (
        <Star key={score} size={size} data-on={score <= Math.round(value)} />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div className="star-input">
      <div role="radiogroup" aria-label="Rating">
        {SCORES.map((score) => (
          <label key={score}>
            <input
              type="radio"
              name="rating"
              className="sr-only"
              aria-label={`${score} out of 5, ${LABELS[score - 1]}`}
              checked={value === score}
              onChange={() => onChange(score)}
            />
            <Star size={30} data-on={score <= value} aria-hidden="true" />
          </label>
        ))}
      </div>
      <span className="muted">{value ? LABELS[value - 1] : 'Choose a rating'}</span>
    </div>
  );
}
