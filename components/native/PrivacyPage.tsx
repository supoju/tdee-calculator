import type { NativeRouteProps } from './registry';
import { ReadingPage } from './ReadingPage';
import { CopySection } from './EditorialParts';

export default function PrivacyPage(props: NativeRouteProps) {
  return <ReadingPage {...props} className="policy-page" close={false}>
    {props.content.sections.map(section => <CopySection key={section.id} section={section}/>)}
  </ReadingPage>;
}
