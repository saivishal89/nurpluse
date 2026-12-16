import { useEffect, useState } from 'react';

interface NumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number;
  onValueChange: (next: number) => void;
  fallback?: number;
  allowDecimal?: boolean;
  min?: number;
  max?: number;
}

/**
 * Controlled numeric input that keeps raw text state while focused so clearing
 * a field leaves it empty instead of snapping to "0" and producing "083".
 */
export function NumericInput({
  value,
  onValueChange,
  fallback,
  allowDecimal = false,
  min,
  max,
  onFocus,
  onBlur,
  ...rest
}: NumericInputProps) {
  const [raw, setRaw] = useState(() => String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setRaw(String(value));
    }
  }, [value, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let nextRaw = e.target.value.replace(/,/g, '.');
    const pattern = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
    if (!pattern.test(nextRaw)) return;

    // Strip accidental leading zeros before digits (e.g. "083" -> "83"), preserving "0" and "0.5"
    nextRaw = nextRaw.replace(/^0+(?=\d)/, '');
    setRaw(nextRaw);

    if (nextRaw === '' || nextRaw === '.') return;
    const parsed = Number(nextRaw);
    if (!Number.isNaN(parsed)) {
      const aboveMin = min === undefined || parsed >= min;
      const belowMax = max === undefined || parsed <= max;
      if (aboveMin && belowMax) {
        onValueChange(parsed);
      }
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    const parsed = Number(raw);
    let finalValue =
      raw.trim() === '' || raw === '.' || Number.isNaN(parsed)
        ? (fallback ?? value)
        : parsed;

    if (typeof min === 'number') finalValue = Math.max(min, finalValue);
    if (typeof max === 'number') finalValue = Math.min(max, finalValue);
    finalValue = allowDecimal ? Number(finalValue.toFixed(1)) : Math.round(finalValue);

    setRaw(String(finalValue));
    if (finalValue !== value) {
      onValueChange(finalValue);
    }
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      value={raw}
      onChange={handleChange}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={handleBlur}
    />
  );
}
