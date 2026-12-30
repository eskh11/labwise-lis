'use client';

import React, { useEffect, useRef } from 'react';
import { ChevronsUpDown } from 'lucide-react';

export interface WheelSelectOption {
  value: string;
  label: string;
}

interface WheelSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  value: string;
  options: Array<string | WheelSelectOption>;
  placeholderOption?: string;
  onChangeValue: (nextValue: string) => void;
  wrapperClassName?: string;
  showWheelHint?: boolean;
}

/**
 * Apple-glass select control with native non-passive mouse-wheel cycling
 * so technicians can scroll directly over the field to flip options without opening the menu.
 */
export default function WheelSelect({
  value,
  options,
  placeholderOption,
  onChangeValue,
  className = '',
  wrapperClassName = '',
  showWheelHint = true,
  disabled,
  ...rest
}: WheelSelectProps) {
  const selectRef = useRef<HTMLSelectElement>(null);

  const normalizedOptions: WheelSelectOption[] = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );

  // Include current custom value if missing from options so saved legacy values never disappear
  const hasCurrent = !value || normalizedOptions.some((o) => o.value === value);
  const allOptions = hasCurrent
    ? normalizedOptions
    : [...normalizedOptions, { value, label: value }];

  const latestRef = useRef({ value, allOptions, onChangeValue, disabled });
  latestRef.current = { value, allOptions, onChangeValue, disabled };

  useEffect(() => {
    const el = selectRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      const { value: curVal, allOptions: opts, onChangeValue: emit, disabled: isDis } =
        latestRef.current;
      if (isDis || opts.length === 0) return;

      e.preventDefault();
      e.stopPropagation();

      const step = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0;
      if (step === 0) return;

      const curIndex = opts.findIndex((o) => o.value === curVal);
      let nextIndex: number;
      if (curIndex === -1) {
        nextIndex = step > 0 ? 0 : opts.length - 1;
      } else {
        nextIndex = Math.max(0, Math.min(opts.length - 1, curIndex + step));
      }

      const nextOpt = opts[nextIndex];
      if (nextOpt && nextOpt.value !== curVal) {
        emit(nextOpt.value);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  return (
    <div className={`relative group ${wrapperClassName}`}>
      <select
        ref={selectRef}
        value={value}
        disabled={disabled}
        onChange={(e) => onChangeValue(e.target.value)}
        title="اسكرول بعجلة الماوس للتبديل السريع بين الخيارات (أو افتح القائمة)"
        className={`appearance-none pl-7 pr-7 transition-[background-color,border-color,color,box-shadow,transform] duration-150 cursor-pointer focus:outline-none focus:ring-2 ${className}`}
        {...rest}
      >
        {placeholderOption !== undefined && (
          <option value="">{placeholderOption}</option>
        )}
        {allOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {showWheelHint && (
        <ChevronsUpDown
          className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors"
          strokeWidth={2.2}
        />
      )}
    </div>
  );
}
