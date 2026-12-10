import type { NativeRouteProps } from './registry';
import { ReadingPage } from './ReadingPage';
import { CopySection } from './EditorialParts';

export default function MedicalDisclaimerPage(props: NativeRouteProps) {
  return <ReadingPage {...props} className="disclaimer-page">
    {props.content.sections.map(section => <CopySection key={section.id} section={section} band={section.id === 'personal-advice'}/>)}
  </ReadingPage>;
}
