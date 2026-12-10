import type { NativeRouteProps } from './registry';
import { ReadingPage } from './ReadingPage';
import { CopySection } from './EditorialParts';

export default function AboutPage(props: NativeRouteProps) {
  return <ReadingPage {...props} className="about-page">
    {props.content.sections.map(section => <CopySection key={section.id} section={section} band={section.id === 'ownership'}/>)}
  </ReadingPage>;
}
