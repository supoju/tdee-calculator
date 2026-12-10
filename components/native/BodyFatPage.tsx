import type { NativeRouteProps } from './registry';
import { CalculatorPage } from './HomePage';

export default function BodyFatPage(props: NativeRouteProps) {
  return <CalculatorPage {...props} lean />;
}
