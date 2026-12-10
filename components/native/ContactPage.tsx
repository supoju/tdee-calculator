import { contactStrings } from '@/lib/ui-strings';
import { CopySection } from './EditorialParts';
import { ReadingPage } from './ReadingPage';
import ContactForm from './ContactForm';
import type { NativeRouteProps } from './registry';

export default function ContactPage(props: NativeRouteProps) {
  return <ReadingPage {...props} close={false} className="contact-page">
    <ContactForm t={contactStrings}/>
    {props.content.sections?.map(section => <CopySection key={section.id} section={section}/>)}
  </ReadingPage>;
}
