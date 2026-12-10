"use client";
import { usePathname } from "next/navigation";
import type { SiteConfig } from '@/lib/site-config';
import { uiStringsFor } from '@/lib/ui-strings';

type Props = { config: SiteConfig; currentPath?: string; path?: string };
const normalize = (path: string) => path.replace(/\/$/, '');

export function SiteHeader({config, currentPath, path}: Props) {
  const pathname = usePathname();
  const activePath = currentPath ?? path ?? pathname ?? "/";
  const t = uiStringsFor(config.language);
  const links = config.nav.map(({href, label}) => <a key={href} href={href} aria-current={normalize(activePath) === normalize(href) ? 'page' : undefined}>{label}</a>);
  return <>
    <a className="skip-link" href="#main-content">{t.skip}</a>
    <header className="site-header"><div className="wrap head">
      <a className="brand" href="/">{config.brandLogo && <img src={config.brandLogo} alt="" width={32} height={32}/>}<span>{config.brandName}</span></a>
      <nav className="desktop-nav" aria-label={t.navigation}>{links}</nav>
      <details className="mobile-nav"><summary>{t.menu}</summary><nav aria-label={t.navigation}>{links}</nav></details>
    </div></header>
  </>;
}

export function SiteFooter({config, currentPath, path}: Props) {
  const pathname = usePathname();
  const activePath = currentPath ?? path ?? pathname ?? "/";
  const t = uiStringsFor(config.language);
  return <footer className="site-footer"><div className="wrap">
    <nav className="footer-grid" aria-label={t.footerNavigation}>
      {config.footerGroups?.map(group => <div key={group.title}><h2>{group.title}</h2><ul>{group.links.map(({label,href}) => <li key={href}><a href={href} aria-current={normalize(activePath) === normalize(href) ? 'page' : undefined}>{label}</a></li>)}</ul></div>)}
    </nav>
    <p>{config.footerNote}</p>
  </div></footer>;
}
