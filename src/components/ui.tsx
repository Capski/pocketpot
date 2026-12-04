"use client";
import { useEffect, useRef, useState } from "react";
import { X, Spade, ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";
export function Brand() {
  return (
    <Link href="/" className="brand">
      <span className="brand-mark">
        <Spade size={21} fill="currentColor" />
      </span>
      Pocket<span className="brand-light">Pot</span>
    </Link>
  );
}
export function Money({
  amount,
  currency = "HKD",
  signed = false,
}: {
  amount: number;
  currency?: string;
  signed?: boolean;
}) {
  return (
    <>
      {signed && amount > 0 ? "+" : ""}
      {currency === "HKD" ? "$" : "Rp "}
      {amount.toLocaleString("en-US")}
    </>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key === "Tab") {
        const elements = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[role="dialog"] button, [role="dialog"] input, [role="dialog"] select, [role="dialog"] a',
          ),
        ).filter((e) => !e.hasAttribute("disabled"));
        const first = elements[0],
          last = elements.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    document.querySelector<HTMLElement>('[role="dialog"] input')?.focus();
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = overflow;
      before?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section role="dialog" aria-modal="true" aria-label={title} className="modal">
        <div className="section-heading">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
const group = (n: number) => n.toLocaleString("en-US");
const parseAmount = (text: string) => Number(text.replace(/\D/g, "").slice(0, 10) || 0);
/**
 * A whole-number amount box. It can be emptied while typing (no stuck leading 0) and shows
 * thousands separators, which keeps IDR amounts readable. An empty box reports 0 to the parent;
 * `required` still blocks submitting it.
 */
export function AmountInput({
  value,
  onChange,
  ...rest
}: {
  value: number;
  onChange: (n: number) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">) {
  const [draft, setDraft] = useState(() => group(value));
  // Follow changes made outside the box (presets, currency switches) without fighting the
  // person typing: an empty draft and a 0 value already agree.
  useEffect(() => {
    setDraft((d) => (parseAmount(d) === value ? d : group(value)));
  }, [value]);
  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={draft}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
        setDraft(digits ? group(Number(digits)) : "");
        onChange(parseAmount(digits));
      }}
    />
  );
}
/** Edits a room's one-tap "raise to" amounts. Empty boxes are dropped when saved. */
export function QuickRaiseEditor({
  amounts,
  onChange,
  currency,
  max = 4,
}: {
  amounts: number[];
  onChange: (amounts: number[]) => void;
  currency: string;
  max?: number;
}) {
  return (
    <fieldset className="quick-raise-editor">
      <legend>Quick raises</legend>
      <p className="fine-print">
        One-tap “raise to” totals on everyone’s action bar, such as{" "}
        {currency === "IDR" ? "5,000 and 10,000" : "25 and 50"}.
      </p>
      {amounts.map((n, i) => (
        <div className="quick-raise-row" key={i}>
          <AmountInput
            aria-label={`Quick raise ${i + 1} (${currency})`}
            placeholder="Amount"
            value={n}
            onChange={(v) => onChange(amounts.map((a, j) => (j === i ? v : a)))}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={`Remove quick raise ${i + 1}`}
            onClick={() => onChange(amounts.filter((_, j) => j !== i))}
          >
            <X size={18} />
          </button>
        </div>
      ))}
      {amounts.length < max && (
        <button
          type="button"
          className="button ghost small"
          onClick={() => onChange([...amounts, 0])}
        >
          <Plus size={16} /> Add amount
        </button>
      )}
    </fieldset>
  );
}
/**
 * Marks <html data-text-size="large"> when the reader's text size is well above the default
 * (about 140% and up, iOS "xxxLarge" or bigger), so layouts that cannot grow in place, like the
 * oval table, can switch to a stacked arrangement. Follows changes while the app is open.
 */
export function TextSizeWatcher() {
  useEffect(() => {
    const root = document.documentElement;
    const probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:absolute;visibility:hidden;width:1rem;height:0;pointer-events:none";
    document.body.appendChild(probe);
    const update = () => {
      if (probe.getBoundingClientRect().width >= 22) root.dataset.textSize = "large";
      else delete root.dataset.textSize;
    };
    const observer = new ResizeObserver(update);
    observer.observe(probe);
    update();
    return () => {
      observer.disconnect();
      probe.remove();
      delete root.dataset.textSize;
    };
  }, []);
  return null;
}
export function Pwa() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty-state">{children}</div>;
}
export function ExternalNote() {
  return (
    <p className="fine-print">
      <ArrowUpRight size={13} /> Cards on the table. Payments outside the app.
    </p>
  );
}
