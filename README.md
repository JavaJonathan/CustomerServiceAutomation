# Customer Service Automation

A React-based order lookup tool for customer service teams. Quickly check order status across multiple data sources — Digital Box exports, in-stock inventory, purchase orders, and ShipStation — all from a single search.

---

## Prerequisites

- Node.js v16 or higher
- ShipStation API Key and Secret
- npm

---

## Getting Started

### 1. Configure your ShipStation credentials

Open `src/App.js` and set your API key and secret:

```js
const SHIPSTATION_API_KEY = 'your_api_key_here';
const SHIPSTATION_API_SECRET = 'your_api_secret_here';
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the backend server

The backend server proxies ShipStation API calls to avoid browser CORS restrictions.

```bash
npm run server
```

This starts the Express server on `http://localhost:3001`.

### 4. Start the React app

In a separate terminal:

```bash
npm start
```

Open `http://localhost:3000` in your browser.

> Both the backend server and the React app must be running at the same time.

---

## How It Works

### Order Lookup Flow

When you enter an order number and click Search, the app checks sources in this order:

```
1. Digital Box JSON upload
   ├── Found in ShippedOrders → "Shipped" (green)
   ├── Found in Orders + SKU in In Stock CSV → "Unshipped - In Stock" (purple)
   ├── Found in Orders → "Awaiting Shipment in Digital Box" (blue)
   └── Found in CancelledOrders → "Cancelled" (red)

2. ShipStation API (if not found in Digital Box)
   └── Returns full order details including items, tracking, and shipping address
       └── Per-item status (for awaiting orders only):
           ├── SKU in In Stock CSV → "Unshipped - In Stock" (purple)
           ├── SKU in Purchase Orders CSV → "Pre-ordered" (orange)
           └── Not found → "Unknown" (gray)
```

### Status Definitions

| Status | Color | Meaning |
|--------|-------|---------|
| Shipped | Green | Order confirmed shipped in Digital Box |
| Unshipped - In Stock | Purple | Order is awaiting shipment, item is in stock |
| Awaiting Shipment in Digital Box | Blue | Order is pending in Digital Box, not yet shipped |
| Pre-ordered | Orange | Item found in Purchase Orders CSV, not yet in stock |
| Unknown | Gray | Item not found in any uploaded file |
| Cancelled | Red | Order was cancelled |

---

## Data Files

Upload your data files using the upload cards at the bottom of the app. Files are saved in your browser's localStorage and persist across page refreshes.

### Digital Box JSON

JSON export from the Digital Box system. Expected structure:

```json
{
  "Orders": [
    {
      "FileContents": [
        { "OrderNumber": "114-XXXX", "Title": "Product Name", "SKU": "ABC123", "Quantity": 1, "ShipDate": "2025-01-15" }
      ]
    }
  ],
  "ShippedOrders": [ ... ],
  "CancelledOrders": [ ... ]
}
```

Top-level entries may also include `shippedOn`, `canceledOn`, and `note` fields.

### In Stock Items CSV

CSV export of currently in-stock inventory. Must include a `SKU` column (case-insensitive). Example:

```
SKU,Title,Quantity
ABC123,Widget Pro,50
XYZ456,Gadget Plus,12
```

### Purchase Orders CSV

CSV export of open purchase orders. Must include a `SKU` column (case-insensitive). Used to identify items that are on order but not yet in stock.

---

## Project Structure

```
customer-service-automation/
├── server.js                          # Express backend — proxies ShipStation API calls
├── src/
│   ├── App.js                         # Root component, API credentials, state management
│   ├── components/
│   │   ├── OrderSearch.jsx            # Global order input + Digital Box lookup logic
│   │   ├── OrderSearch.module.css
│   │   ├── ShipStationOrderLookup.jsx # ShipStation result card with per-item status badges
│   │   ├── ShipStationOrderLookup.module.css  # Shared styles (also used by DigitalBoxOrderCard)
│   │   ├── DigitalBoxOrderCard.jsx    # Order detail card for Digital Box results
│   │   ├── FileUploader.jsx           # Generic file upload card (JSON or CSV)
│   │   └── FileUploader.module.css
│   └── utils/
│       └── skuLookup.js               # CSV SKU parser + shared status constants
└── package.json
```

---

## Architecture

```
Browser (React, port 3000)
│
├── OrderSearch           — reads localStorage (Digital Box JSON, In Stock CSV)
├── ShipStationOrderLookup — fetches from backend, reads localStorage (PO CSV, In Stock CSV)
└── FileUploader ×3       — writes to localStorage
         │
         ▼
Express Server (port 3001)
         │
         ▼
ShipStation API (ssapi.shipstation.com)
  ├── GET /orders?orderNumber=...
  └── GET /shipments?orderNumber=...   (merged into one response)
```

The backend server is necessary because browsers block direct cross-origin requests to the ShipStation API. The Express server makes server-to-server calls where CORS doesn't apply.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start the React development server on port 3000 |
| `npm run server` | Start the Express backend server on port 3001 |
| `npm run build` | Build the React app for production |
| `npm test` | Run the test suite |
