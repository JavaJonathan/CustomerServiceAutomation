import { useState } from 'react';
import styles from './OrderSearch.module.css';
import { loadSkuSet } from '../utils/skuLookup';
import DigitalBoxOrderCard from './DigitalBoxOrderCard';

const JSON_STORAGE_KEY = 'uploadedJson';
const IN_STOCK_STORAGE_KEY = 'uploadedCsvInStock';

// Search a list of order objects (each has a FileContents array) for the order number.
// Returns the matched entry or null.
function findInList(list, orderNumber) {
  if (!Array.isArray(list)) return null;
  return list.find((entry) =>
    Array.isArray(entry.FileContents) &&
    entry.FileContents.some(
      (fc) => fc.OrderNumber?.trim().toLowerCase() === orderNumber.trim().toLowerCase()
    )
  ) ?? null;
}

// Check whether any SKU in the In Stock CSV appears within the title of any item in the order.
function isAnyItemInStock(matchedEntry) {
  try {
    const inStockSkus = loadSkuSet(IN_STOCK_STORAGE_KEY);
    if (!inStockSkus || inStockSkus.size === 0) return false;

    return matchedEntry.FileContents.some((fc) => {
      const title = fc.Title?.trim().toLowerCase();
      if (!title) return false;
      for (const sku of inStockSkus) {
        if (title.includes(sku)) return true;
      }
      return false;
    });
  } catch {
    return false;
  }
}

// Returns { status, label, color, entry } or null
function lookupInJson(orderNumber) {
  try {
    const stored = localStorage.getItem(JSON_STORAGE_KEY);
    if (!stored) return null;

    const { content } = JSON.parse(stored);
    if (!content) return null;

    const data = JSON.parse(content);

    const shippedMatch = findInList(data.ShippedOrders, orderNumber);
    if (shippedMatch) {
      return { status: 'shipped_digital', label: 'Shipped', color: '#10b981', entry: shippedMatch };
    }

    const awaitingMatch = findInList(data.Orders, orderNumber);
    if (awaitingMatch) {
      if (isAnyItemInStock(awaitingMatch)) {
        return { status: 'in_stock', label: 'Awaiting Shipment in Digital Box - In Stock', color: '#8b5cf6', entry: awaitingMatch };
      }
      return { status: 'awaiting_digital', label: 'Awaiting Shipment in Digital Box - Out of Stock', color: '#3b82f6', entry: awaitingMatch };
    }

    const cancelledMatch = findInList(data.CancelledOrders, orderNumber);
    if (cancelledMatch) {
      return { status: 'cancelled_digital', label: 'Cancelled', color: '#ef4444', entry: cancelledMatch };
    }

    return null;
  } catch {
    return null;
  }
}

function StatusBadge({ label, color, source }) {
  return (
    <div className={styles.resultCard}>
      <div className={styles.resultRow}>
        <div>
          <p className={styles.resultLabel}>Order Status</p>
          <span className={styles.statusBadge} style={{ backgroundColor: color }}>
            {label}
          </span>
        </div>
        <p className={styles.resultSource}>{source}</p>
      </div>
    </div>
  );
}

export default function OrderSearch({ onFallbackToShipStation }) {
  const [orderNumber, setOrderNumber] = useState('');
  const [result, setResult] = useState(null); // { status, label, color, entry, source }
  const [searched, setSearched] = useState(false);

  function handleSearch() {
    const trimmed = orderNumber.trim();
    if (!trimmed) return;

    setSearched(true);
    setResult(null);

    const jsonMatch = lookupInJson(trimmed);
    if (jsonMatch) {
      setResult({ ...jsonMatch, source: 'Found in Digital Box' });
      onFallbackToShipStation(null);
    } else {
      onFallbackToShipStation(trimmed);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSearch();
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Order Lookup</h1>
      <p className={styles.subtitle}>
        Enter an order number to check its status across your uploaded JSON and ShipStation.
      </p>

      <div className={styles.searchRow}>
        <input
          className={styles.input}
          type="text"
          placeholder="e.g. 114-4065844-2591402"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Order number"
        />
        <button
          className={styles.button}
          onClick={handleSearch}
          disabled={!orderNumber.trim()}
        >
          Search
        </button>
      </div>

      {result && (
        <DigitalBoxOrderCard entry={result.entry} status={result.status} />
      )}

      {searched && !result && (
        <p className={styles.fallbackNote}>
          Not found in Digital Box — checking ShipStation below…
        </p>
      )}
    </div>
  );
}
