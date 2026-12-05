const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const orders = [
  {
    id: 1001,
    items: [
      { id: 'rice', name: 'Rice', sku: 'RICE', hsn: '1006', gstRate: 5, price: 1000, qty: 1 },
      { id: 'ghee', name: 'Ghee', sku: 'GHEE', hsn: '0405', gstRate: 12, price: 500, qty: 1 }
    ]
  },
  {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { id: 'rice', name: 'Rice', sku: 'RICE', hsn: '1006', gstRate: 5, price: 1000, qty: 1 },
      { id: 'tea', name: 'Tea', sku: 'TEA', hsn: '0902', gstRate: 18, price: 500, qty: 1 }
    ]
  },
  {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { id: 'rice', name: 'Rice', sku: 'RICE', hsn: '1006', gstRate: 5, price: 1400, qty: 1 },
      { id: 'tea', name: 'Tea', sku: 'TEA', hsn: '0902', gstRate: 18, price: 840, qty: 1 }
    ]
  },
  {
    id: 1008,
    items: [
      { id: 'tea', name: 'Tea', sku: 'TEA', hsn: '0902', gstRate: 18, price: 1000, qty: 1 }
    ]
  }
];

test('invoice matches checkout totals, capped discount, and post-discount line tax', () => {
  for (const order of orders) {
    const actual = invoice.computeInvoiceFigures(order);
    const checkout = pricing.computeTotals(order.items, order.coupon);

    assert.deepEqual(
      { subtotal: actual.subtotal, discount: actual.discount, tax: actual.tax, cgst: actual.cgst, sgst: actual.sgst, total: actual.total },
      { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, cgst: checkout.cgst, sgst: checkout.sgst, total: checkout.total },
      `order #${order.id}`
    );
    assert.deepEqual(actual.rows.map(row => row.gstPercent), checkout.lines.map(line => line.gstPercent));
    assert.deepEqual(actual.rows.map(row => row.lineTax), checkout.lines.map(line => line.tax));
  }
});

for (const order of orders) {
  test(`invoice figures match checkout for order #${order.id}`, () => {
    const actual = invoice.computeInvoiceFigures(order);
    const checkout = pricing.computeTotals(order.items, order.coupon);

    assert.equal(actual.subtotal, checkout.subtotal);
    assert.equal(actual.discount, order.id === 1002 || order.id === 1004 ? 150 : 0);

    if (order.id === 1001) {
      assert.deepEqual(
        { subtotal: actual.subtotal, discount: actual.discount, tax: actual.tax, cgst: actual.cgst, sgst: actual.sgst, total: actual.total },
        { subtotal: 1500, discount: 0, tax: 110, cgst: 55, sgst: 55, total: 1610 }
      );
      assert.deepEqual(actual.rows.map(row => [row.gstPercent, row.lineTax]), [[5, 50], [12, 60]]);
      assert.equal(checkout.total, 1610);
    } else if (order.id === 1002) {
      assert.equal(actual.tax, 126);
      assert.equal(actual.total, 1476);
      assert.equal(checkout.discount, 150);
      assert.equal(checkout.total, 1476);
    } else if (order.id === 1004) {
      assert.equal(actual.tax, 206.39);
      assert.equal(actual.total, 2296.39);
      assert.equal(checkout.discount, 150);
      assert.equal(checkout.total, 2296.39);
    } else {
      assert.deepEqual(
        { subtotal: actual.subtotal, discount: actual.discount, tax: actual.tax, cgst: actual.cgst, sgst: actual.sgst, total: actual.total },
        { subtotal: 1000, discount: 0, tax: 180, cgst: 90, sgst: 90, total: 1180 }
      );
      assert.equal(checkout.total, 1180);
    }
  });
}
