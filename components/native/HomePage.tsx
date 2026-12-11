import { HeroTool, Closing } from '@/components/Layout';
import { SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { uiStringsFor } from '@/lib/ui-strings';
import type { NativeRouteProps } from './registry';
import { EnergyCalculator } from './EnergyCalculator';
import { CopySection, Prose } from './EditorialParts';

export function CalculatorPage({route, config, content, lean = false}: NativeRouteProps & {lean?: boolean}) {
  const t = uiStringsFor(config.language);
  const returnLink = <a className="energy-primary return-link" href="#calculator">{t.calculate}</a>;
  const faq = content.faq?.map(({ question, answer }) => (
    <details key={question}>
      <summary>{question}</summary>
      <Prose text={answer} />
    </details>
  ));
  const sections = content.sections.map((section) => {
    if (section.id === 'back-to-calculator') {
      return <Closing key={section.id} id={section.id} title={section.title} line={lean ? undefined : section.body} action={returnLink} />;
    }
    return (
      <CopySection key={section.id} section={section} band={section.id === 'formula-comparison'}>
        {section.id === 'faq' ? faq : null}
      </CopySection>
    );
  });
  return (
    <>
      <SiteHeader config={config} path={route.path} />
      <main id="main-content">
        <HeroTool title={content.h1} lead={content.heroText} className="calculator-hero">
          <EnergyCalculator t={t} lean={lean} />
        </HeroTool>
        {!lean && <div className="ss-lines"><p><time dateTime="2026-12-11">Last updated December 11, 2026</time></p></div>}
        {sections}
      </main>
      <SiteFooter config={config} path={route.path} />
    </>
  );
}

export default function HomePage(props: NativeRouteProps) {
  return <CalculatorPage {...props} />;
}
