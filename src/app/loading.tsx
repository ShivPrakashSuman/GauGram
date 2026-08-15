/**
 * Route-level fallback for every page in the app.
 *
 * It sits at the root rather than inside a route group on purpose: the site
 * layout awaits its settings before rendering, and a `loading.tsx` deeper in the
 * tree only wraps the page *below* its own layout, so it would still leave that
 * wait uncovered. Here it also gives dynamic routes a prefetchable shell, which
 * is what lets Next start the transition the moment a link is clicked instead of
 * holding the previous page until the server responds.
 */
export default function Loading() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <span className="route-loading__spinner" aria-hidden="true" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
