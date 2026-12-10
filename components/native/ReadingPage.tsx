import { Section, Closing } from '@/components/Layout';
import { SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import type { NativeRouteProps } from './registry';

export function ReadingPage({route, config, content, children, className, close = true}: NativeRouteProps & {children: React.ReactNode; className?: string; close?: boolean}) {
  const action = close ? content.ctas?.[0] : undefined;
  const actionLink = action ? <a className="energy-primary return-link" href={action.href}>{action.label}</a> : null;
  const closing = action ? <Closing title={action.label} action={actionLink} /> : null;
  return (
    <>
      <SiteHeader config={config} path={route.path} />
      <main id="main-content" className={className}>
        <Section id="introduction" level={1} title={content.h1} lead={content.heroText} className="reading-intro" />
        {children}
        {closing}
      </main>
      <SiteFooter config={config} path={route.path} />
    </>
  );
}
