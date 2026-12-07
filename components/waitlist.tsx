"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { joinWaitlist } from "@/app/waitlist-actions";
import { buttonClass, inputClass, Notice, textareaClass } from "./ui";

const kinds = [
  { value: "seller", label: "Sell products" },
  { value: "influencer", label: "Promote products" },
  { value: "buyer", label: "Buy products" },
];

// "Join the waitlist" button. Opens a popup that asks for name, email and a few words about their product.
export function WaitlistButton({ className, label = "Join the waitlist" }: { className?: string; label?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(joinWaitlist, {});
  const [kind, setKind] = useState("seller");

  // After someone joins, opening the popup again shows the thank-you message instead of a blank form.
  const open = () => dialog.current?.showModal();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    // Close when the dark area around the popup is clicked.
    const onClick = (e: MouseEvent) => { if (e.target === d) d.close(); };
    d.addEventListener("click", onClick);
    return () => d.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <button type="button" onClick={open} className={className ?? buttonClass("primary")}>
        {label}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="waitlist-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg overflow-x-hidden rounded-3xl border border-line bg-card p-0 text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="waitlist-title" className="font-display text-2xl font-semibold">Join the waitlist</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                We&apos;re opening soon. Leave your details and we&apos;ll let you know first.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
              className="-mr-2 -mt-1 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-xl text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
            >
              ×
            </button>
          </div>

          {state.success ? (
            <div className="mt-6 space-y-5">
              <div className="break-words"><Notice tone="success">{state.success}</Notice></div>
              <button type="button" onClick={() => dialog.current?.close()} className={buttonClass("primary", "w-full")}>
                Done
              </button>
            </div>
          ) : (
            <form action={action} className="mt-6 space-y-5">
              <fieldset>
                <legend className="text-sm font-medium">I want to</legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {kinds.map((k) => (
                    <label
                      key={k.value}
                      className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-center text-sm transition-colors ${kind === k.value ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40"}`}
                    >
                      <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="sr-only" />
                      {k.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="block text-sm font-medium">
                Name
                <input name="name" required maxLength={100} autoComplete="name" placeholder="Priya Sharma" className={inputClass} />
              </label>

              <label className="block text-sm font-medium">
                Email
                <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="priya@gmail.com" className={inputClass} />
              </label>

              <label className="block text-sm font-medium">
                {kind === "influencer" ? "Where you post and what you'd like to promote" : kind === "buyer" ? "What you're looking for" : "Tell us about your digital product"}
                <span className="font-normal text-ink-soft"> (optional)</span>
                <textarea
                  name="about"
                  rows={3}
                  maxLength={1000}
                  placeholder={kind === "influencer" ? "Instagram, 40k followers. Design and productivity." : kind === "buyer" ? "Reel templates for my café's Instagram" : "Canva templates for small businesses, ₹299 each"}
                  className={textareaClass}
                />
              </label>

              {/* Trap for bots: hidden from people and screen readers. */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

              {state.error ? <Notice tone="alert">{state.error}</Notice> : null}

              <button type="submit" disabled={pending} className={buttonClass("primary", "h-12 w-full text-base")}>
                {pending ? "Joining…" : "Join the waitlist"}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
