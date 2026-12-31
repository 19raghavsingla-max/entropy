"use client";

import { useEffect, useRef, useState } from "react";

const NAV_ITEMS = [
  { href: "#void", label: "Void" },
  { href: "#tension", label: "Tension" },
  { href: "#equilibrium", label: "Equilibrium" },
] as const;

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const firstLink = drawerRef.current?.querySelector<HTMLAnchorElement>("a");
    firstLink?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] px-[var(--gutter-x)] pt-[calc(var(--gutter-y)+env(safe-area-inset-top))]">
        <div className="pointer-events-auto flex items-center justify-between border-b border-[var(--rule-hairline)] pb-4">
          <div className="flex items-center gap-4 min-w-0">
            <a
              href="#void"
              translate="no"
              className="font-sans text-[15px] font-semibold tracking-[0.28em] text-[var(--ink-highlight)] uppercase transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ink-highlight)]"
            >
              ENTROPY
            </a>
            <span className="hidden h-3 w-px bg-[var(--rule-hairline)] sm:block" aria-hidden="true" />
            <span className="hidden font-mono text-[10px] tracking-[0.2em] text-[var(--ink-muted)] uppercase sm:inline">
              Proto 01 / Void
            </span>
          </div>

          <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)] uppercase transition-colors duration-200 hover:text-[var(--ink-highlight)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ink-highlight)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <button
            ref={toggleRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="entropy-mobile-menu"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-10 items-center gap-2.5 border border-[var(--rule-hairline)] bg-[var(--surface-control)] px-3.5 font-mono text-[10px] tracking-[0.2em] text-[var(--ink-silver)] uppercase transition-transform duration-150 ease-[var(--ease-press)] hover:border-[var(--rule-strong)] hover:text-[var(--ink-highlight)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-highlight)] md:hidden"
          >
            <span>{menuOpen ? "Close" : "Menu"}</span>
            <span className="flex flex-col gap-1" aria-hidden="true">
              <span
                className={`block h-px w-3.5 bg-current transition-transform duration-200 ${
                  menuOpen ? "translate-y-[2.5px] rotate-45" : ""
                }`}
              />
              <span
                className={`block h-px w-3.5 bg-current transition-transform duration-200 ${
                  menuOpen ? "-translate-y-[2.5px] -rotate-45" : ""
                }`}
              />
            </span>
          </button>
        </div>
      </header>

      {menuOpen ? (
        <div
          id="entropy-mobile-menu"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-[var(--z-drawer)] flex flex-col justify-between bg-[var(--void-obsidian)]/96 px-[var(--gutter-x)] py-[calc(var(--gutter-y)+env(safe-area-inset-top))] backdrop-blur-sm overscroll-contain md:hidden"
        >
          <div className="flex items-center justify-between border-b border-[var(--rule-hairline)] pb-4">
            <span
              translate="no"
              className="font-sans text-[15px] font-semibold tracking-[0.28em] text-[var(--ink-highlight)] uppercase"
            >
              ENTROPY
            </span>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                toggleRef.current?.focus();
              }}
              aria-label="Close navigation menu"
              className="h-10 border border-[var(--rule-strong)] px-3.5 font-mono text-[10px] tracking-[0.2em] text-[var(--ink-highlight)] uppercase transition-transform duration-150 ease-[var(--ease-press)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-highlight)]"
            >
              Close
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-6">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="font-sans text-[clamp(2rem,10vw,3.5rem)] font-medium tracking-[-0.03em] text-[var(--ink-highlight)] transition-opacity duration-200 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ink-highlight)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <p className="font-mono text-[10px] tracking-[0.2em] text-[var(--ink-muted)] uppercase">
            Prototype 01 — The Geometric Void
          </p>
        </div>
      ) : null}
    </>
  );
}
