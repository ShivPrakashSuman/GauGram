import { BrandMark } from "@/components/ui/BrandMark";

/**
 * Route-level fallback for every page in the app — a mobile-app style splash:
 * the brand medallion, the name under it, then an indeterminate bar.
 *
 * It sits at the root rather than inside a route group on purpose: the site
 * layout awaits its settings before rendering, and a `loading.tsx` deeper in the
 * tree only wraps the page *below* its own layout, so it would still leave that
 * wait uncovered. Here it also gives dynamic routes a prefetchable shell, which
 * is what lets Next start the transition the moment a link is clicked instead of
 * holding the previous page until the server responds.
 *
 * The mark is the same inline SVG the breadcrumb medallion uses, so the splash
 * downloads nothing at all — no logo file, no second request. Its colours come
 * from CSS variables, which is what makes one markup work in both themes.
 *
 * The name is a constant, not `business_name` from Settings: this must render
 * without awaiting anything, and a fetch here would delay the very screen whose
 * job is to appear instantly.
 */
export default function Loading() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <div className="route-loading__mark">
        <BrandMark />
      </div>
      <p className="route-loading__name">GauGram</p>
      <span className="route-loading__bar" aria-hidden="true" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
