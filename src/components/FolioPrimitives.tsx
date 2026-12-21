import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

export const FolioCornerFlourishes: React.FC<{ className?: string }> = ({ className = '' }) => (
  <>
    {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => {
      const pos =
        corner === 'tl'
          ? 'top-1 left-1'
          : corner === 'tr'
            ? 'top-1 right-1 -scale-x-100'
            : corner === 'bl'
              ? 'bottom-1 left-1 -scale-y-100'
              : 'bottom-1 right-1 -scale-x-100 -scale-y-100';
      return (
        <svg
          key={corner}
          viewBox="0 0 24 24"
          className={`pointer-events-none absolute w-4 h-4 text-ink-700/75 ${pos} ${className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <path d="M2 16 V4 Q2 2 4 2 H16" />
          <path d="M5 11 V6 Q5 5 6 5 H11" strokeOpacity="0.6" />
          <circle cx="3.5" cy="3.5" r="1" fill="currentColor" />
        </svg>
      );
    })}
  </>
);

export const FolioFleuronDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center gap-2 select-none pointer-events-none ${className}`}>
    <div className="flex-1 h-[1.5px] bg-ink-700/65" />
    <svg viewBox="0 0 48 12" className="w-12 h-3 text-ink-700/80 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M2 6 H16 Q20 2 24 6 Q28 10 32 6 H46" />
      <path d="M19 6 Q24 1 29 6 Q24 11 19 6 Z" fill="currentColor" fillOpacity="0.22" />
      <circle cx="24" cy="6" r="1.4" fill="currentColor" />
    </svg>
    <div className="flex-1 h-[1.5px] bg-ink-700/65" />
  </div>
);

export const FolioCheckbox: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}> = ({ checked, onChange, label, disabled = false, className = '' }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`inline-flex items-center gap-2 text-left cursor-pointer disabled:opacity-50 group ${className}`}
  >
    <span className="w-4 h-4 shrink-0 border-[1.5px] border-ink-800 bg-parchment-50/75 rounded-[2px] flex items-center justify-center shadow-[inset_0_0_0_1px_rgba(90,67,48,0.18)] group-hover:bg-parchment-50">
      {checked && (
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-ink-900" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 8.5 Q5.5 11.5 6.5 12.8 Q9.5 6.8 13.8 3.2" />
        </svg>
      )}
    </span>
    {label && <span className="text-ink-900">{label}</span>}
  </button>
);

export const FolioRadio: React.FC<{
  checked: boolean;
  onChange: () => void;
  label?: React.ReactNode;
  className?: string;
}> = ({ checked, onChange, label, className = '' }) => (
  <button
    type="button"
    role="radio"
    aria-checked={checked}
    onClick={onChange}
    className={`inline-flex items-start gap-2 text-left cursor-pointer ${className}`}
  >
    <span
      className={`mt-0.5 w-4 h-4 shrink-0 rounded-full border-[1.5px] flex items-center justify-center transition ${
        checked
          ? 'bg-pigment-carmine border-ink-900 shadow-wax'
          : 'bg-parchment-50/70 border-ink-700'
      }`}
    >
      {checked && <span className="w-1.5 h-1.5 rounded-full bg-parchment-100/90" />}
    </span>
    {label && <span className="flex-1">{label}</span>}
  </button>
);

export const FolioSlider: React.FC<{
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  label?: string;
  valueText?: string;
  className?: string;
}> = ({ min, max, step = 0.05, value, onChange, label, valueText, className = '' }) => (
  <div className={`space-y-0.5 ${className}`}>
    {(label || valueText) && (
      <div className="flex items-center justify-between text-[10px] text-ink-700">
        <span>{label}</span>
        {valueText && <span className="font-semibold text-ink-900">{valueText}</span>}
      </div>
    )}
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="folio-range w-full h-4"
    />
  </div>
);

export interface FolioSelectOption {
  value: string;
  label: string;
  colorDot?: string;
}

export const FolioSelect: React.FC<{
  value: string;
  options: FolioSelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  title?: string;
  compact?: boolean;
  disabled?: boolean;
  className?: string;
}> = ({
  value,
  options,
  onChange,
  ariaLabel,
  title,
  compact = false,
  disabled = false,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const selected = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        title={title ?? selected?.label}
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`folio-ribbon-btn w-full flex items-center justify-between gap-2 rounded-[2px] whitespace-nowrap disabled:opacity-50 ${
          compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          {selected?.colorDot && (
            <span
              className="w-2.5 h-2.5 rounded-full border border-ink-900/40 shrink-0"
              style={{ backgroundColor: selected.colorDot }}
            />
          )}
          <span className="truncate">{selected?.label ?? 'Select...'}</span>
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-ink-700 shrink-0" />
      </button>

      {open && (
        <div className="absolute right-0 left-0 min-w-[180px] mt-1 parchment-surface folio-frame rounded-[2px] shadow-decree z-50 max-h-56 overflow-y-auto parchment-scroll py-1">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 text-xs flex items-center gap-2 hover:bg-parchment-300/65 ${
                opt.value === value ? 'font-bold bg-parchment-200/80 text-ink-900' : 'text-ink-800'
              }`}
            >
              {opt.colorDot && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-ink-900/40 shrink-0"
                  style={{ backgroundColor: opt.colorDot }}
                />
              )}
              <span className="truncate">{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const FolioModalShell: React.FC<{
  title: React.ReactNode;
  subtitle?: string;
  onClose?: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, maxWidthClass = 'max-w-lg', children }) => (
  <div className="fixed inset-0 z-50 bg-ink-900/40 backdrop-blur-[1.5px] flex items-center justify-center p-3">
    <div
      className={`relative parchment-surface folio-frame rounded-[3px] shadow-decree w-full ${maxWidthClass} max-h-[90vh] flex flex-col overflow-hidden`}
    >
      <FolioCornerFlourishes />
      <div className="px-5 pt-4 pb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-ink-900 tracking-wide flex items-center gap-2">
            {title}
          </h3>
          {subtitle && <p className="text-[11px] text-ink-700 mt-0.5">{subtitle}</p>}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-ink-700 hover:text-pigment-carmine rounded transition"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <FolioFleuronDivider className="px-5" />
      <div className="px-5 py-3.5 overflow-y-auto parchment-scroll text-xs space-y-3">
        {children}
      </div>
    </div>
  </div>
);
