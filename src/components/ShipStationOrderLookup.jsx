import { useState, useEffect } from 'react';
import styles from './ShipStationOrderLookup.module.css';
import { AWAITING_STATUSES } from '../utils/skuLookup';

const STATUS_COLORS = {
  awaiting_payment: '#f59e0b',
  awaiting_shipment: '#3b82f6',
  pending_fulfillment: '#8b5cf6',
  shipped: '#10b981',
  on_hold: '#6b7280',
  cancelled: '#ef4444',
};

function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] ?? '#6b7280';
  const label = status?.replace(/_/g, ' ') ?? 'Unknown';
  return (
    <span className={styles.statusBadge} style={{ backgroundColor: color }}>
      {label}
    </span>
  );
}

// Determines the per-item inventory status badge for a given SKU.
// Only shown for awaiting orders. Priority: In Stock > Pre-ordered > Unknown.
function ItemStatusBadge({ sku, inStockSkus, poSkus, orderIsAwaiting }) {
  // Status column is only relevant for unshipped orders
  if (!orderIsAwaiting) return null;

  const normalizedSku = sku?.trim().toLowerCase();

  // 1. Item is physically in stock — ready to ship
  if (inStockSkus && normalizedSku && inStockSkus.has(normalizedSku)) {
    return (
      <span className={styles.itemStatusBadge} style={{ backgroundColor: '#8b5cf6' }}>
        Awaiting Shipment in Digital Box - In Stock
      </span>
    );
  }

  // 2. Not in stock — check if it's on a purchase order (incoming stock)
  if (poSkus && normalizedSku && poSkus.has(normalizedSku)) {
    return (
      <span className={styles.itemStatusBadge} style={{ backgroundColor: '#f97316' }}>
        Pre-ordered
      </span>
    );
  }

  // 3. Not in stock and not on a PO — status is unknown
  return (
    <span className={styles.itemStatusBadge} style={{ backgroundColor: '#9ca3af' }}>
      Unknown
    </span>
  );
}

function OrderCard({ order, poSkus, inStockSkus }) {
  const shipTo = order.shipTo ?? {};
  const items = order.items ?? [];
  const tracking = order.shipments?.[0]?.trackingNumber;
  const orderIsAwaiting = AWAITING_STATUSES.has(order.orderStatus);
  // Only show the Status column for unshipped orders — it's not meaningful otherwise
  const showStatusCol = orderIsAwaiting;

  return (
    <div className={styles.orderCard}>
      <div className={styles.orderHeader}>
        <div>
          <p className={styles.orderLabel}>Order Number</p>
          <p className={styles.orderValue}>{order.orderNumber}</p>
        </div>
        <StatusBadge status={order.orderStatus} />
      </div>

      <div className={styles.section}>
        <p className={styles.sectionTitle}>Order Date</p>
        <p className={styles.sectionValue}>
          {order.orderDate ? new Date(order.orderDate).toLocaleDateString() : '—'}
        </p>
      </div>

      <div className={styles.section}>
        <p className={styles.sectionTitle}>Ship To</p>
        <p className={styles.sectionValue}>
          {[shipTo.name, shipTo.street1, shipTo.street2, shipTo.city && `${shipTo.city}, ${shipTo.state} ${shipTo.postalCode}`]
            .filter(Boolean)
            .join('\n')}
        </p>
      </div>

      {tracking && (
        <div className={styles.section}>
          <p className={styles.sectionTitle}>Tracking Number</p>
          <p className={styles.sectionValue}>{tracking}</p>
        </div>
      )}

      {items.length > 0 && (
        <div className={styles.section}>
          <p className={styles.sectionTitle}>Items</p>
          <table className={styles.itemsTable}>
            <thead>
              <tr>
                <th>Name</th>
                <th>SKU</th>
                <th>Qty</th>
                <th>Unit Price</th>
                {showStatusCol && <th>Status</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.name}</td>
                  <td>{item.sku ?? '—'}</td>
                  <td>{item.quantity}</td>
                  <td>${Number(item.unitPrice ?? 0).toFixed(2)}</td>
                  {showStatusCol && (
                    <td>
                      <ItemStatusBadge
                        sku={item.sku}
                        inStockSkus={inStockSkus}
                        poSkus={poSkus}
                        orderIsAwaiting={orderIsAwaiting}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Receives orderNumber as a prop from the parent (App.js via OrderSearch).
// Auto-fetches whenever orderNumber changes and is non-null.
// onOrderFetched(items) — called after a successful fetch so App.js can run SKU matching.
export default function ShipStationOrderLookup({ apiKey, apiSecret, orderNumber, poSkus, inStockSkus, onOrderFetched }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderNumber) {
      setOrder(null);
      setError(null);
      onOrderFetched?.([]);
      return;
    }

    async function fetchOrder() {
      setLoading(true);
      setOrder(null);
      setError(null);
      onOrderFetched?.([]);

      try {
        // Call the local proxy server directly on port 3001 to avoid CORS.
        // The proxy forwards the request to ShipStation server-side.
        const url = `http://localhost:3001/api/shipstation/orders?orderNumber=${encodeURIComponent(orderNumber)}`;

        const response = await fetch(url, {
          headers: {
            'x-shipstation-key': apiKey,
            'x-shipstation-secret': apiSecret,
          },
        });

        if (!response.ok) {
          if (response.status === 401) throw new Error('Invalid API key. Please check your credentials.');
          if (response.status === 404) throw new Error('Order not found in ShipStation.');
          throw new Error(`ShipStation request failed with status ${response.status}.`);
        }

        const data = await response.json();
        const orders = data.orders ?? [];

        if (orders.length === 0) {
          throw new Error(`No order found for "${orderNumber}" in ShipStation.`);
        }

        const fetched = orders[0];
        setOrder(fetched);
        onOrderFetched?.(fetched.items ?? [], fetched.orderStatus);
      } catch (err) {
        setError(err.message ?? 'An unexpected error occurred.');
      } finally {
        setLoading(false);
      }
    }

    fetchOrder();
  }, [orderNumber, apiKey, apiSecret]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!orderNumber) return null;

  return (
    <div className={styles.container}>
      <p className={styles.sourceLabel}>Results from ShipStation</p>

      {loading && (
        <p className={styles.loadingText}>Checking ShipStation…</p>
      )}

      {error && (
        <div className={styles.errorBox} role="alert">
          <span className={styles.errorIcon}>!</span>
          {error}
        </div>
      )}

      {order && (
        <OrderCard
          order={order}
          poSkus={poSkus}
          inStockSkus={inStockSkus}
        />
      )}
    </div>
  );
}
