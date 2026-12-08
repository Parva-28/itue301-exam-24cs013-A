import { passwordStrength, STRENGTH_LEVELS } from '../utils/passwordStrength.js';

const COLOURS = ['var(--red)', 'var(--orange)', 'var(--blue)', 'var(--green)'];

// Presentational: the level is derived from the password prop on every render
export default function PasswordStrength({ password }) {
  if (!password) return null;

  const level = passwordStrength(password);
  const colour = COLOURS[level];

  return (
    <div className="strength" aria-live="polite">
      <div className="strength-bars">
        {STRENGTH_LEVELS.map((name, i) => (
          <span key={name} style={{ backgroundColor: i <= level ? colour : undefined }} />
        ))}
      </div>
      <span className="mono" style={{ color: colour }}>
        Strength: {STRENGTH_LEVELS[level]}
      </span>
    </div>
  );
}
