var test = require('node:test');
var assert = require('node:assert');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('inventory.check allows exactly the remaining sellable quantity, but never more', function () {
  var products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.strictEqual(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
});

test('cancelling a pending order restores its items exactly once', function () {
  var db = {
    products: [{ id: 1, sku: 'W-1', name: 'Widget', hsn: '1234', price: 10, stock: 4, reserved: 3 }],
    orders: [{
      id: 1001,
      status: 'pending',
      paymentMode: 'cash',
      items: [{ id: 1, sku: 'W-1', name: 'Widget', hsn: '1234', price: 10, qty: 1 }]
    }]
  };

  inventory.reserve(db.products, db.orders[0].items);
  assert.deepStrictEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 3, reserved: 3 });
  assert.strictEqual(orders.cancel(db, 1001, 'test cancellation').ok, true);
  assert.deepStrictEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 4, reserved: 3 });
  assert.strictEqual(orders.cancel(db, 1001, 'duplicate cancellation').ok, false);
  assert.deepStrictEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 4, reserved: 3 });
});

test('CURRENT BEHAVIOUR: inventory.check allows buying the last sellable unit', function () {
  var products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantities above sellable stock', function () {
  var products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Widget is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: inventory.check accepts quantity zero when sellable stock is one', function () {
  var products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check allows the final unreserved unit', function () {
  var products = [{ id: 1, name: 'Widget', stock: 4, reserved: 3 }];
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock and leaves reserved unchanged', function () {
  var db = {
    products: [{ id: 1, sku: 'W-1', name: 'Widget', hsn: '1234', price: 10, stock: 4, reserved: 3 }],
    orders: [{
      id: 1001,
      status: 'pending',
      paymentMode: 'cash',
      items: [{ id: 1, sku: 'W-1', name: 'Widget', hsn: '1234', price: 10, qty: 1 }]
    }]
  };
  var product = db.products[0];

  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 4, reserved: 3 });
  inventory.reserve(db.products, db.orders[0].items);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 3, reserved: 3 });
  assert.strictEqual(orders.cancel(db, 1001, 'test cancellation').ok, true);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 4, reserved: 3 });
});
