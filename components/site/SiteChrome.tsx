"use client";
import { usePathname } from 'next/navigation';
import type { SiteConfig } from '@/lib/site-config';
import { uiStringsFor } from '@/lib/ui-strings';

type Props = { config: SiteConfig; currentPath?: string; path?: string };
const normalize = (path: string) => path.replace(/\/$/, '');

export function SiteHeader({ config, currentPath, path }: Props) {
  const pathname = usePathname();
  const activePath = currentPath ?? path ?? pathname ?? '/';
  const t = uiStringsFor(config.language);
  const links = config.nav.map(({ href, label }) => (
    <a key={href} href={href} aria-current={normalize(activePath) === normalize(href) ? 'page' : undefined}>{label}</a>
  ));
  return <>
    <a className="skip-link" href="#main-content">{t.skip}</a>
    <header className="ss-header ss-lines" data-chrome="site">
      <div className="ss-header-row ss-container">
        <a className="brand ss-cluster" href="/">
          {config.brandLogo && <img src={config.brandLogo} alt="" width={32} height={32} />}
          <span>{config.brandName}</span>
        </a>
        <nav className="ss-header-nav" aria-label={t.navigation}>{links}</nav>
        <div className="ss-header-actions">
          <details className="ss-header-menu">
            <summary>{t.menu}</summary>
            <nav className="ss-header-drawer" aria-label={t.navigation}>{links}</nav>
          </details>
        </div>
      </div>
    </header>
  </>;
}

export function SiteFooter({ config, currentPath, path }: Props) {
  const pathname = usePathname();
  const activePath = currentPath ?? path ?? pathname ?? '/';
  const t = uiStringsFor(config.language);
  return <footer className="ss-footer ss-lines" data-chrome="site">
    <div className="ss-container">
      <nav className="ss-footer-columns" aria-label={t.footerNavigation}>
        {config.footerGroups?.map(({ title, links }) => (
          <div key={title}>
            <h2>{title}</h2>
            <ul>{links.map(({ label, href }) => (
              <li key={href}>
                <a href={href} aria-current={normalize(activePath) === normalize(href) ? 'page' : undefined}>{label}</a>
              </li>
            ))}</ul>
          </div>
        ))}
      </nav>
      <p className="ss-footer-small">{config.footerNote}</p>
    </div>
  </footer>;
}
