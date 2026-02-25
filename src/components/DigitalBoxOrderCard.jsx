import styles from './ShipStationOrderLookup.module.css';

// Decodes URL-encoded characters and replaces soft-hyphens/special chars from the JSON titles
function cleanTitle(title) {
  try {
    return decodeURIComponent(title)
      .replace(/\u00AD/g, '') // soft hyphen
      .replace(/\uFFFD/g, '') // replacement character
      .trim();
  } catch {
    return title?.trim() ?? '';
  }
}

const STATUS_CONFIG = {
  shipped_digital:   { label: 'Shipped',                                          color: '#10b981' },
  in_stock:          { label: 'Awaiting Shipment in Digital Box - In Stock',      color: '#8b5cf6' },
  awaiting_digital:  { label: 'Awaiting Shipment in Digital Box - Out of Stock',  color: '#3b82f6' },
  cancelled_digital: { label: 'Cancelled',                                        color: '#ef4444' },
};

export default function DigitalBoxOrderCard({ entry, status }) {
  if (!entry) return null;

  const cfg = STATUS_CONFIG[status] ?? { label: 'Unknown', color: '#6b7280' };
  const items = entry.FileContents ?? [];
  const shippedOn = entry.shippedOn;
  const canceledOn = entry.canceledOn;
  const note = entry.note;

  // Use first item's OrderNumber and ShipDate as the order-level values
  const orderNumber = items[0]?.OrderNumber ?? '—';
  const shipDate = items[0]?.ShipDate ?? null;

  return (
    <div className={styles.orderCard}>
      {/* Header: order number + status badge */}
      <div className={styles.orderHeader}>
        <div>
          <p className={styles.orderLabel}>Order Number</p>
          <p className={styles.orderValue}>{orderNumber}</p>
        </div>
        <span
          className={styles.statusBadge}
          style={{ backgroundColor: cfg.color }}
        >
          {cfg.label}
        </span>
      </div>

      {/* Expected Ship Date */}
      {shipDate && (
        <div className={styles.section}>
          <p className={styles.sectionTitle}>Expected Ship Date</p>
          <p className={styles.sectionValue}>{shipDate}</p>
        </div>
      )}

      {/* Shipped On — only for ShippedOrders */}
      {shippedOn && (
        <div className={styles.section}>
          <p className={styles.sectionTitle}>Shipped On</p>
          <p className={styles.sectionValue}>{shippedOn}</p>
        </div>
      )}

      {/* Cancelled On — only for CancelledOrders */}
      {canceledOn && (
        <div className={styles.section}>
          <p className={styles.sectionTitle}>Cancelled On</p>
          <p className={styles.sectionValue}>{canceledOn}</p>
        </div>
      )}

      {/* Note — optional field */}
      {note && (
        <div className={styles.section}>
          <p className={styles.sectionTitle}>Note</p>
          <p className={styles.sectionValue}>{note}</p>
        </div>
      )}

      {/* Items table */}
      {items.length > 0 && (
        <div className={styles.section}>
          <p className={styles.sectionTitle}>Items</p>
          <table className={styles.itemsTable}>
            <thead>
              <tr>
                <th>Title</th>
                <th>Qty</th>
                <th>Ship Date</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={idx}>
                  <td>{cleanTitle(item.Title)}</td>
                  <td>{item.Quantity ?? '—'}</td>
                  <td>{item.ShipDate ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
