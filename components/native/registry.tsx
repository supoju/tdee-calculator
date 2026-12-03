import type { ComponentType } from "react";
import type { Route, SiteConfig } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";
import { HomeNative, PricingNative, InteriorNative, ContactNative } from "./pages";

// map a native "interior" route component to a site route path.  Every
// non-redirect route must have a registered component here, and every
// component must fully render that page (including required interior
// copy and nav/footer CTA links) when given the site's content data.
// While rendering a primary-language route, looks up nativeRoutes by the
// path keys exactly as content routes and the plan store use them; on a
// locale variant, the same component receives locale-specific content.
export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

// The previous export is a placeholder Record that is intentionally
// filled in by each site's build. Keep `nativeRoutes` exported with
// route-path keys ("/about/", …) so PageRenderer can look up the
// component for a route and fall back to a composed page when a route
// has no native implementation.
// - This module must always compile with `nativeRoutes` exported: the
//   default is an empty map, so a route without a registered native
//   page falls through to PageRenderer's composed fallback.
export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomeNative,
  "/pricing/": PricingNative,
  "/about/": InteriorNative,
  "/methodology/": InteriorNative,
  "/privacy/": InteriorNative,
  "/terms/": InteriorNative,
  "/contact/": ContactNative,
};
