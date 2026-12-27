/**
 * Whether a URL's query string leaves the page as the bare URL draws it, so
 * the proxy may serve the kept copy (D203). Pure, no imports.
 *
 * An allow-list of advertising and analytics parameters, which no page here
 * reads: every link opened from Facebook, Instagram or a Google ad carries
 * one, and each used to be drawn from scratch. A parameter that is not on the
 * list, one added to the site next year included, gets the page drawn per
 * request, so forgetting to update this file costs speed and never a wrong
 * page.
 */
const TRACKING_PARAM =
  /^(utm_[a-z_]+|fbclid|gclid|gbraid|wbraid|gad_source|gad_campaignid|dclid|msclkid|ttclid|twclid|igsh|igshid|mc_cid|mc_eid|srsltid|_ga|_gl)$/;

export function isBareQuery(params: URLSearchParams): boolean {
  for (const name of params.keys()) {
    if (!TRACKING_PARAM.test(name)) return false;
  }
  return true;
}
