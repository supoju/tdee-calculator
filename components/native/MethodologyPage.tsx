import type { NativeRouteProps } from './registry';
import { ReadingPage } from './ReadingPage';
import { CopySection } from './EditorialParts';

export default function MethodologyPage(props: NativeRouteProps) {
  return <ReadingPage {...props} className="methodology-page">
    {props.content.sections.map(section => <CopySection key={section.id} section={section} band={section.id === 'equations'}/>)}
  </ReadingPage>;
}
