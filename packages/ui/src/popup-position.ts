export const bottomClearance = 50;

export function opensUp(anchor: HTMLElement) {
  const viewport = anchor.ownerDocument.defaultView;
  return viewport !== null && viewport.innerHeight - anchor.getBoundingClientRect().bottom <= bottomClearance;
}
