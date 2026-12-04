import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "../../lib/format";

interface FieldWrapperProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
}

function FieldWrapper({ label, error, hint, required, htmlFor, children }: FieldWrapperProps) {
  return (
    <div className="space-y-1 sm:space-y-1.5">
      {label && (
        <label htmlFor={htmlFor} className="block text-xs font-medium text-stone-700 sm:text-sm sm:font-semibold">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-stone-500">{hint}</p>
      ) : null}
    </div>
  );
}

const controlClasses =
  "field-control w-full border px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 transition disabled:text-stone-500 sm:px-3.5 sm:py-2.5 sm:text-sm";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, required, id, className, ...rest }: InputProps) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <FieldWrapper label={label} error={error} hint={hint} required={required} htmlFor={inputId}>
      <input
        id={inputId}
        className={cn(controlClasses, error ? "border-rose-300" : "border-stone-300", className)}
        aria-invalid={Boolean(error)}
        required={required}
        {...rest}
      />
    </FieldWrapper>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Select({ label, error, hint, required, id, className, children, ...rest }: SelectProps) {
  const generated = useId();
  const selectId = id ?? generated;
  return (
    <FieldWrapper label={label} error={error} hint={hint} required={required} htmlFor={selectId}>
      <select
        id={selectId}
        className={cn(controlClasses, error ? "border-rose-300" : "border-stone-300", className)}
        aria-invalid={Boolean(error)}
        required={required}
        {...rest}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, required, id, className, ...rest }: TextareaProps) {
  const generated = useId();
  const textareaId = id ?? generated;
  return (
    <FieldWrapper label={label} error={error} hint={hint} required={required} htmlFor={textareaId}>
      <textarea
        id={textareaId}
        className={cn(controlClasses, "min-h-24 resize-y", error ? "border-rose-300" : "border-stone-300", className)}
        aria-invalid={Boolean(error)}
        required={required}
        {...rest}
      />
    </FieldWrapper>
  );
}
