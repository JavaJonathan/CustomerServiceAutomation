import { useState, useCallback } from 'react';
import FileUploader from './components/FileUploader';
import OrderSearch from './components/OrderSearch';
import ShipStationOrderLookup from './components/ShipStationOrderLookup';
import { loadSkuSet, AWAITING_STATUSES } from './utils/skuLookup';

const SHIPSTATION_API_KEY = '';
const SHIPSTATION_API_SECRET = '';
const PO_STORAGE_KEY = 'uploadedCsvPurchaseOrders';
const IN_STOCK_STORAGE_KEY = 'uploadedCsvInStock';

function App() {
  // null = no fallback needed; a string = order number to look up in ShipStation
  const [shipStationOrderNumber, setShipStationOrderNumber] = useState(null);
  // SKU sets populated after ShipStation returns the order
  const [poSkus, setPoSkus] = useState(null);
  const [inStockSkus, setInStockSkus] = useState(null);

  // Called by ShipStationOrderLookup once it has fetched the order.
  // Loads the relevant SKU sets based on the order status.
  const handleOrderFetched = useCallback((items, orderStatus) => {
    if (!items || items.length === 0) {
      setPoSkus(null);
      setInStockSkus(null);
      return;
    }

    // Always load PO SKUs for pre-order checking
    setPoSkus(loadSkuSet(PO_STORAGE_KEY));

    // Only load In Stock SKUs when the order is awaiting shipment
    if (AWAITING_STATUSES.has(orderStatus)) {
      setInStockSkus(loadSkuSet(IN_STOCK_STORAGE_KEY));
    } else {
      setInStockSkus(null);
    }
  }, []);

  return (
    <div style={{ paddingBottom: '48px' }}>
      <OrderSearch onFallbackToShipStation={setShipStationOrderNumber} />
      <ShipStationOrderLookup
        apiKey={SHIPSTATION_API_KEY}
        apiSecret={SHIPSTATION_API_SECRET}
        orderNumber={shipStationOrderNumber}
        poSkus={poSkus}
        inStockSkus={inStockSkus}
        onOrderFetched={handleOrderFetched}
      />
      <FileUploader
        title="Digital Box Upload"
        subtitle="Upload the Digital Box JSON file to check order statuses locally."
        storageKey="uploadedJson"
        accept="json"
      />
      <FileUploader
        title="In Stock Items"
        subtitle="Upload a CSV of currently in-stock items."
        storageKey={IN_STOCK_STORAGE_KEY}
        accept="csv"
      />
      <FileUploader
        title="Purchase Orders"
        subtitle="Upload a CSV of open purchase orders."
        storageKey={PO_STORAGE_KEY}
        accept="csv"
      />
    </div>
  );
}

export default App;
