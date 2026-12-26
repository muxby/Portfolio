/** Keep the page hand-off behind the fully opaque curtain. */
export const portalHref = "/portal/index.html?entry=tree";
export const portalReturnPhase = 91;
export function shouldEnterPortal(phase: number, black: number, ready: boolean, armed: boolean) {
  return ready && armed && phase >= 99.98 && black >= 0.99;
}
