/**
 * The inline script that promotes the non-blocking font stylesheets.
 *
 * A stylesheet with a non-matching media query is still downloaded, but it
 * does not block rendering — which is exactly what we want for the two
 * optional typefaces (the brand mark and the serif accent). The catch is
 * that the browser has to be told when to start applying them, and that has
 * to happen without waiting for React to hydrate (the fonts are visible long
 * before hydration finishes).
 *
 * This is the classic async-CSS pattern: the link starts as `print`, and the
 * inline script promotes it to `all` on load. `el.sheet` is already set when
 * the stylesheet came from the cache, so the promotion is instant in that
 * case.
 *
 * It lives in its own module — rather than next to `getFontCssLinks()` —
 * because it has to be importable from a test: `lib/font-css.ts` is marked
 * `server-only` (it reads the generated manifest), and that marker throws
 * when the module is imported outside a React Server Component.
 */
export const ASYNC_STYLESHEET_FLIP = `(function(){var l=document.querySelectorAll('link[rel="stylesheet"][media="print"]');for(var i=0;i<l.length;i++){(function(el){if(el.sheet){el.media="all";}else{el.addEventListener("load",function(){el.media="all";});}})(l[i]);}})();`;

/**
 * Deferred loader for the three EXT font tiers.
 *
 * A `media="print"` stylesheet is non-blocking but STILL downloaded and
 * parsed during the initial load. The ext tiers are 620 + 726 + 670 KB —
 * roughly 1.93 MiB of CSS with ~8,000 mutually exclusive @font-face rules —
 * and none of it is needed to paint the first screen (the hot tiers cover
 * the nav, the hero, and the body copy). Injecting them after `load` during
 * browser idle keeps the bytes and the CSSOM work off the critical path.
 * Characters outside the hot tier fall back to the system font for that
 * short window, which is the same trade the old `media="print"` links made.
 */
export function buildFontExtLoader(extUrls: readonly string[]): string {
  const urls = JSON.stringify(extUrls);
  return `(function(){var urls=${urls};function inject(){for(var i=0;i<urls.length;i++){var l=document.createElement("link");l.rel="stylesheet";l.href=urls[i];document.head.appendChild(l);}}function schedule(){if(window.requestIdleCallback){window.requestIdleCallback(inject,{timeout:2500});}else{setTimeout(inject,200);}}if(document.readyState==="complete"){schedule();}else{window.addEventListener("load",schedule,{once:true});}})();`;
}
