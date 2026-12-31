import {
  useEffect,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "../../lib/format";

const OTP_LENGTH = 6;

interface OtpInputProps {
  value: string[];
  onChange: (digits: string[]) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
}

/**
 * Six editable OTP boxes with paste distribution and smooth Backspace handling:
 * Backspace on a filled box clears it; on an empty box it clears and focuses
 * the previous box. Inputs are never locked after typing.
 */
export function OtpInput({
  value,
  onChange,
  disabled = false,
  invalid = false,
  autoFocus = true,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const focusBox = (index: number) => {
    const target = refs.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))];
    target?.focus();
    target?.select();
  };

  const setDigit = (index: number, digit: string) => {
    const next = [...value];
    next[index] = digit;
    onChange(next);
  };

  const handleChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const digits = event.target.value.replace(/\D/g, "");
    if (!digits) {
      setDigit(index, "");
      return;
    }

    const next = [...value];
    if (digits.length > 1) {
      // Handles SMS/OS autofill that drops the whole code into one box.
      for (let offset = 0; offset < digits.length && index + offset < OTP_LENGTH; offset++) {
        next[index + offset] = digits[offset];
      }
      onChange(next);
      focusBox(index + Math.min(digits.length, OTP_LENGTH - index) - 1);
      return;
    }

    next[index] = digits;
    onChange(next);
    if (index < OTP_LENGTH - 1) focusBox(index + 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (value[index]) {
        setDigit(index, "");
      } else if (index > 0) {
        const next = [...value];
        next[index - 1] = "";
        onChange(next);
        focusBox(index - 1);
      }
    } else if (event.key === "Delete") {
      event.preventDefault();
      setDigit(index, "");
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!digits) return;

    let next: string[];
    let focusIndex: number;
    if (digits.length >= OTP_LENGTH) {
      // Pasting a full 6-digit code fills all boxes from the start.
      next = digits.split("");
      focusIndex = OTP_LENGTH - 1;
    } else {
      next = [...value];
      for (let offset = 0; offset < digits.length && index + offset < OTP_LENGTH; offset++) {
        next[index + offset] = digits[offset];
      }
      focusIndex = Math.min(index + digits.length, OTP_LENGTH - 1);
    }
    onChange(next);
    focusBox(focusIndex);
  };

  return (
    <div
      className="mx-auto grid w-full max-w-[320px] grid-cols-6 gap-1.5 sm:max-w-sm sm:gap-2"
      role="group"
      aria-label="6-digit verification code"
    >
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1}`}
          aria-invalid={invalid}
          disabled={disabled}
          value={value[index] ?? ""}
          onChange={(event) => handleChange(index, event)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
          onFocus={(event) => event.target.select()}
          className={cn(
            "field-control h-11 w-full min-w-0 px-0 text-center text-base font-bold text-stone-900 sm:h-14 sm:text-xl",
            invalid ? "border-rose-300" : "border-stone-300",
          )}
        />
      ))}
    </div>
  );
}
