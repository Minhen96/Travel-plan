// The address-bar hash at page load, read before any component effect rewrites it.
export const startHash = typeof window !== 'undefined' ? location.hash : '';
