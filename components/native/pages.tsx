"use client";

import { useState, useMemo } from "react";
import type { NativeRouteProps } from "./registry";
import { ContentSections, renderMarkdown } from "./content-sections";
import { TdeeTool, ContactForm } from "./tdee-tool";


/* ── Home page ───────────────────────────────────────────────────── */

export function HomeNative({ content }: NativeRouteProps) {
  return (
    <>
      <style>{homeStyles}</style>
      <main>
        <div className="home-first">
          <h1 className="hero-title t-display">{content.h1}</h1>
          <div id="tool">
            <TdeeTool />
          </div>
          <div className="hero-text">
            <p className="lede">{renderMarkdown(content.heroText ?? "")}</p>
            <div className="hero-links">
              <a className="btn-primary" href="#tool">Open the calculator</a>
            </div>
          </div>
          <figure className="hero-figure">
            <img
              src="/images/feet-scale.png"
              alt="A bathroom scale and measuring tape on a wooden floor"
              width={1200}
              height={900}
            />
          </figure>
        </div>
        <ContentSections content={content} closingCta={{ label: "Open the calculator", href: "#tool" }} />
        <section id="contact" className="home-contact">
          <h2 className="t-h2">Send a message</h2>
          <p className="t-body">
            A number that looks wrong, or a question the FAQ does not answer? Write here and the
            owner reads it. The <a href="/contact/">contact page</a> has the same form.
          </p>
          <ContactForm />
        </section>
      </main>
    </>
  );
}

/* ── Pricing page ────────────────────────────────────────────────── */

export function PricingNative({ content }: NativeRouteProps) {
  return (
    <>
      <style>{homeStyles}</style>
      <main>
        <header className="hero-row">
          <div>
            <h1 className="hero-title t-display">{content.h1}</h1>
            <p className="lede">{renderMarkdown(content.heroText ?? "")}</p>
            <div className="hero-links">
              <a className="btn-primary" href="/#tool">Use the calculator</a>
            </div>
          </div>
        </header>
        <ContentSections content={content} closingCta={{ label: "Use the calculator", href: "/#tool" }} />
      </main>
    </>
  );
}

/* ── Generic interior page ───────────────────────────────────────── */

export function InteriorNative({ content }: NativeRouteProps) {
  return <ContentSections content={content} />;
}

/* ── Contact page (interior + form) ──────────────────────────────── */

export function ContactNative({ content }: NativeRouteProps) {
  return (
    <>
      <ContentSections content={content} />
      <section id="contact-form">
        <h2 className="t-h2">Send a message</h2>
        <ContactForm />
      </section>
    </>
  );
}

/* ── Shared styles for native pages ──────────────────────────────── */

const homeStyles = `
  .hero-row { display: grid; grid-template-columns: 7fr 5fr; gap: 36px; align-items: center; padding: 22px 0 14px; }
  .hero-title { font-family: var(--heading); font-size: clamp(26px, 3vw, 38px); line-height: 1.05; margin: 0 0 10px; letter-spacing: -0.015em; }
  .hero-links { margin-top: 12px; display: flex; gap: 12px; flex-wrap: wrap; }
  .hero-figure { margin: 0; } .hero-figure img { width: 100%; height: auto; max-height: 168px; object-fit: cover; border-radius: 14px; }
  .lede { font-size: 15px; line-height: 1.5; color: var(--text-muted); max-width: 46em; }
  .home-first { display: grid; grid-template-columns: 7fr 5fr; column-gap: 36px; align-items: center; padding: 22px 0 0; }
  .home-first .hero-title { grid-area: 1 / 1 / 2 / 2; }
  .home-first .hero-text { grid-area: 2 / 1 / 3 / 2; }
  .home-first .hero-figure { grid-area: 1 / 2 / 3 / 3; margin: 0; }
  .home-first #tool { grid-area: 3 / 1 / 4 / 3; margin-top: 14px; }
  .bench { background: var(--surface); border-radius: 18px; padding: 28px; margin-bottom: 32px; }
  .bench-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }
  .operands { display: grid; gap: 12px; }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field span { font-size: 13px; font-weight: 600; color: var(--text-muted); }
  .field input, .field textarea, .field select { padding: 10px 12px; border: 1.5px solid var(--surface-deep); border-radius: 8px; font-size: 15px; background: var(--background); color: var(--text); }
  .field input:focus, .field textarea:focus, .field select:focus { outline: 2px solid var(--accent); outline-offset: 1px; border-color: var(--accent); }
  .field textarea { min-height: 120px; resize: vertical; }
  .select-wrap select { width: 100%; padding: 10px 12px; border: 1.5px solid var(--surface-deep); border-radius: 8px; font-size: 15px; background: var(--background); color: var(--text); }
  .seg { display: inline-flex; border: 1.5px solid var(--surface-deep); border-radius: 10px; overflow: hidden; }
  .seg button { padding: 8px 16px; border: none; background: var(--background); cursor: pointer; font-size: 14px; color: var(--text); }
  .seg button.is-on { background: var(--accent-hover); color: #fff; font-weight: 600; }
  .goal-row { display: flex; gap: 8px; margin-top: 16px; flex-wrap: wrap; }
  .chip { padding: 6px 14px; border-radius: 20px; border: 1.5px solid var(--surface-deep); background: var(--background); cursor: pointer; font-size: 13px; color: var(--text); min-height: 32px; }
  .chip.is-on, .chip[aria-pressed="true"] { background: var(--accent-hover); border-color: var(--accent-hover); color: #fff; font-weight: 600; }
  .more-toggle { background: none; border: none; cursor: pointer; font-size: 14px; color: var(--text-muted); padding: 4px 0; }
  .more-body { padding: 8px 0; display: grid; gap: 8px; }
  .btn-primary, .hero-links .btn-primary { display: inline-block; padding: 12px 24px; background: var(--accent-press); color: #fff; border: none; border-radius: 10px; font-size: 15px; font-weight: 600; cursor: pointer; text-decoration: none; min-height: 44px; text-align: center; }
  .btn-primary:hover, .hero-links .btn-primary:hover { background: var(--accent-press); color: #fff; }
  .btn-secondary { display: inline-block; padding: 10px 20px; background: var(--background); color: var(--text); border: 1.5px solid var(--surface-deep); border-radius: 10px; font-size: 14px; cursor: pointer; text-decoration: none; min-height: 40px; text-align: center; }
  .well { background: var(--surface-deep); border-radius: 14px; padding: 24px; min-height: 260px; display: flex; flex-direction: column; gap: 16px; }
  .well-hint { display: flex; flex-direction: column; gap: 8px; justify-content: center; flex: 1; }
  .answer { display: flex; align-items: baseline; gap: 12px; }
  .answer-row { display: flex; gap: 24px; }
  .answer-side { flex: 1; }
  .answer-unit { font-size: 15px; color: var(--text-muted); font-weight: 400; }
  .t-figure { font-family: var(--heading); font-size: 32px; font-weight: 700; line-height: 1.1; }
  .t-sub { font-family: var(--heading); font-size: 17px; font-weight: 600; color: var(--text-muted); margin-bottom: 2px; }
  .t-display { font-family: var(--heading); }
  .t-h2 { font-family: var(--heading); font-size: 26px; font-weight: 700; margin: 48px 0 16px; }
  .t-body { font-size: 16px; line-height: 1.65; max-width: 42em; margin-bottom: 16px; }
  .t-small { font-size: 13px; }
  .hint { font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .foot-note { font-size: 13px; color: var(--text-muted); margin-top: 16px; }
  .split-bar { display: flex; height: 10px; border-radius: 5px; overflow: hidden; margin-top: 12px; }
  .split-legend { display: flex; gap: 16px; font-size: 13px; color: var(--text-muted); margin-top: 6px; flex-wrap: wrap; }
  .pair { display: grid; gap: 12px; margin-bottom: 24px; }
  .pair dt { font-weight: 700; font-family: var(--heading); font-size: 16px; }
  .pair dd { margin: 2px 0 0; font-size: 15px; line-height: 1.55; color: var(--text-muted); }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px; }
  th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--surface-deep); }
  th { background: var(--surface); font-family: var(--heading); font-weight: 600; }
  thead th { border-bottom: 2px solid var(--surface-deep); }
  dl.faq { display: grid; gap: 24px; margin-bottom: 24px; }
  dl.faq dt { font-family: var(--heading); font-weight: 700; font-size: 17px; margin-bottom: 4px; }
  dl.faq dd { margin: 0; font-size: 15px; line-height: 1.6; color: var(--text-muted); }
  .closing { display: flex; gap: 12px; flex-wrap: wrap; padding: 32px 0; }
  section { margin-bottom: 24px; }
  @media (max-width: 768px) {
    .hero-row { grid-template-columns: 1fr; gap: 14px; padding: 14px 0 10px; }
    .hero-title { font-size: clamp(24px, 6.5vw, 30px); }
    .lede { font-size: 15px; }
    .hero-figure img { max-height: 132px; }
    .hero-links { margin-top: 8px; }
    .home-first { grid-template-columns: 1fr; padding: 12px 0 0; }
    .home-first .hero-title { grid-area: auto; margin-bottom: 2px; }
    .home-first #tool { grid-area: auto; margin-top: 10px; }
    .home-first .hero-text { grid-area: auto; margin-top: 12px; }
    .home-first .hero-figure { grid-area: auto; margin-top: 12px; }
    .bench-grid { grid-template-columns: 1fr; }
    .answer-row { flex-direction: column; gap: 12px; }
    .t-figure { font-size: 28px; }
    .t-h2 { font-size: 22px; margin: 32px 0 12px; }
  }
`;
