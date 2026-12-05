const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

const mixedOrders = [
  { id: 1, date: '15/03/2022' },
  { id: 2, date: '30/01/2022' },
  { id: 3, date: '28/12/2021' }
];

function settlementDb() {
  return {
    customers: [{ id: 7, name: 'Meera', openingBalance: 0, totalBilled: 2432.01, totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('orders.list returns orders newest first by real date', () => {
  assert.deepEqual(orders.list({ orders: mixedOrders }).map(order => order.id), [1, 2, 3]);
});

test('orders.list applies YYYY-MM-DD from/to filters against DD/MM/YYYY order dates', () => {
  assert.deepEqual(orders.list({ orders: mixedOrders }, { from: '2022-01-01' }).map(order => order.id), [1, 2]);
  assert.deepEqual(orders.list({ orders: mixedOrders }, { to: '2022-01-31' }).map(order => order.id), [2, 3]);
  assert.deepEqual(orders.list({ orders: mixedOrders }, { from: '2022-01-01', to: '2022-03-01' }).map(order => order.id), [2]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey swaps YYYY-MM-DD components without chronological conversion', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey('2022-3-5'), '5/3/2022');
  assert.equal(dates.normalizeDateKey('not-a-date'), 'date/a/not');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement numeric amount reduces Meera balance to 732.01', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 7, 500, 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('ledger.recordSettlement treats string amounts as numbers', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 7, '500', 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement rejects zero and negative amounts without a settlement', () => {
  for (const amount of [0, -1]) {
    const db = settlementDb();
    const result = ledger.recordSettlement(db, 7, amount, 'cash');

    assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.settlements.length, 0);
  }
});

test('ledger.recordSettlement rejects nonnumeric string amounts without changing the customer', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 7, 'oops', 'cash');

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});
