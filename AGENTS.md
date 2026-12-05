# ShopLedger repository guidance

## Project shape

- `server.js` builds the Express app, serves `public/`, mounts the API routers under `/api`, and renders printable invoices.
- API routes live in `routes/`; business logic lives in `lib/`.
- `lib/store.js` reads and writes the entire `data/db.json` file synchronously. Treat that file as application data: do not reset, reformat, or edit its records unless the task explicitly requires it.
- The browser UI is in `public/` (`index.html`, `js/app.js`, and `css/style.css`). Runtime settings and shop/tax/coupon configuration live in `config.js`.

## Important data and behavior

- Product inventory fields are `stock` and `reserved`. Sellable stock is calculated as `stock - reserved` in `lib/inventory.js`.
- Persisted order line items currently use `id`, `sku`, `name`, `hsn`, `price`, and `qty`. Preserve these field names when working with orders and inventory.
- Review `lib/inventory.js` and `lib/orders.js` together before changing stock or cancellation behavior. In the current code, `inventory.reserve()` subtracts quantities from `stock`, but `inventory.release()` looks up `productId` on line items and subtracts from `reserved`; this does not match the saved order-line schema or restore the stock deducted on placement.
- Order placement is handled by `routes/orders.js` and coordinates inventory, pricing, coupons, Khata ledger updates, order creation, audit logging, and persistence.
- Store writes are synchronous whole-file writes. Consider concurrent update and partial-write risks when changing persistence behavior.

## Working and verification

- Start the app with `npm start`; `PORT` overrides the default port 3000.
- `npm test` is a placeholder that exits with an error; there is no configured test suite.
- Do not describe a change as tested unless a relevant check was actually run. Prefer focused checks for the changed behavior and avoid mutating `data/db.json` during verification.
