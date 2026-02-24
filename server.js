const express = require('express');
const https = require('https');
const cors = require('cors');

const app = express();
const PORT = 3001;

// Allow requests from the React dev server
app.use(cors({
  origin: 'http://localhost:3000',
  allowedHeaders: ['x-shipstation-key', 'x-shipstation-secret', 'Content-Type'],
}));

// Helper: make a ShipStation API request and resolve with the parsed JSON body
function shipstationRequest(path, credentials) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'ssapi.shipstation.com',
      path,
      method: 'GET',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
    };

    const req = https.request(options, (response) => {
      let body = '';
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => {
        try {
          resolve({ status: response.statusCode, data: JSON.parse(body) });
        } catch {
          reject(new Error('Failed to parse ShipStation response'));
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

// GET /api/shipstation/orders?orderNumber=XXX
// Fetches the order AND its shipments from ShipStation, merges tracking info, returns combined result.
app.get('/api/shipstation/orders', async (req, res) => {
  const { orderNumber } = req.query;
  const apiKey = req.headers['x-shipstation-key'];
  const apiSecret = req.headers['x-shipstation-secret'];

  if (!apiKey || !apiSecret) {
    return res.status(400).json({ error: 'Missing x-shipstation-key or x-shipstation-secret header.' });
  }
  if (!orderNumber) {
    return res.status(400).json({ error: 'Missing orderNumber query parameter.' });
  }

  const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
  const encoded = encodeURIComponent(orderNumber);

  try {
    // Fetch order and shipments in parallel
    const [orderResult, shipmentsResult] = await Promise.all([
      shipstationRequest(`/orders?orderNumber=${encoded}`, credentials),
      shipstationRequest(`/shipments?orderNumber=${encoded}`, credentials),
    ]);

    if (orderResult.status !== 200) {
      return res.status(orderResult.status).json(orderResult.data);
    }

    const orders = orderResult.data.orders ?? [];
    if (orders.length === 0) {
      return res.status(200).json({ orders: [] });
    }

    // Merge shipments onto the order so the React app has everything in one response
    const shipments = shipmentsResult.status === 200
      ? (shipmentsResult.data.shipments ?? [])
      : [];

    const order = { ...orders[0], shipments };

    return res.status(200).json({ orders: [order] });
  } catch (err) {
    console.error('ShipStation request error:', err.message);
    return res.status(502).json({ error: 'Failed to reach ShipStation API.' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
