/**
 * Parses a CSV from localStorage and returns a Set of lowercase SKU strings.
 * Expects the CSV to have a header row containing a "sku" column.
 *
 * @param {string} storageKey - The localStorage key to read from
 * @returns {Set<string> | null} - Set of lowercase SKUs, or null if unavailable
 */
export function loadSkuSet(storageKey) {
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return null;

    const { content } = JSON.parse(stored);
    if (!content) return null;

    const rows = content.trim().split('\n');
    if (rows.length < 2) return null;

    // Strip BOM if present and find the "sku" column by header name
    const rawHeader = rows[0].replace(/^\uFEFF/, '');
    const headers = rawHeader.split(',').map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase());
    const skuIndex = headers.indexOf('sku');
    if (skuIndex === -1) return null;

    const skuSet = new Set();
    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i].split(',');
      const sku = cols[skuIndex]?.trim().replace(/^"|"$/g, '').toLowerCase();
      if (sku) skuSet.add(sku);
    }
    return skuSet;
  } catch {
    return null;
  }
}

/** ShipStation order statuses that mean the order is waiting to be shipped */
export const AWAITING_STATUSES = new Set(['awaiting_shipment', 'awaiting_payment', 'pending_fulfillment']);
