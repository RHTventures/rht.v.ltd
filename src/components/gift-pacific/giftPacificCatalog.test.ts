import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPLIMENTARY_DELIVERY_THRESHOLD_BDT,
  GIFT_BOX_FINISHES,
  GIFT_PACIFIC_CATALOG,
  MAX_CUSTOM_BOX_ITEMS,
  STANDARD_DELIVERY_FEE_BDT,
  addCustomBoxToBag,
  addProductToBag,
  calculateCustomBoxSummary,
  computeBagTotals,
  createGiftOrderReceipt,
  filterGiftCatalog,
  formatBdtPrice,
  removeBagEntry,
  toggleComboProduct,
  updateBagQuantity,
  validateGiftOrderForm,
} from './giftPacificCatalog';

test('filterGiftCatalog filters accurately across all gifting categories', () => {
  assert.equal(filterGiftCatalog(GIFT_PACIFIC_CATALOG, 'all').length, GIFT_PACIFIC_CATALOG.length);

  const jewellery = filterGiftCatalog(GIFT_PACIFIC_CATALOG, 'jewellery');
  assert.ok(jewellery.length >= 2);
  assert.ok(jewellery.every((item) => item.category === 'jewellery'));

  const boxes = filterGiftCatalog(GIFT_PACIFIC_CATALOG, 'gift-boxes');
  assert.ok(boxes.length >= 2);
  assert.ok(boxes.every((item) => item.category === 'gift-boxes'));

  const personalized = filterGiftCatalog(GIFT_PACIFIC_CATALOG, 'personalized');
  assert.ok(personalized.length >= 1);
  assert.ok(personalized.every((item) => item.category === 'personalized'));
});

test('toggleComboProduct enforces 3-item maximum and toggles deselection cleanly', () => {
  let ids: string[] = [];
  ids = toggleComboProduct(ids, 'gp-aurelia-box');
  ids = toggleComboProduct(ids, 'gp-marina-pearls');
  ids = toggleComboProduct(ids, 'gp-cedar-amber-ritual');
  assert.equal(ids.length, MAX_CUSTOM_BOX_ITEMS);

  // Attempting to add a 4th item is ignored without mutating existing selection
  const capped = toggleComboProduct(ids, 'gp-solstice-duo');
  assert.deepEqual(capped, ids);

  // Toggling an existing item removes it
  const removed = toggleComboProduct(ids, 'gp-marina-pearls');
  assert.deepEqual(removed, ['gp-aurelia-box', 'gp-cedar-amber-ritual']);
});

test('calculateCustomBoxSummary applies finish surcharge and 8% 3-piece bundle savings', () => {
  const emptySummary = calculateCustomBoxSummary({
    finishId: 'heritage-olive',
    selectedProductIds: [],
    recipientName: '',
    noteMessage: '',
  });
  assert.equal(emptySummary.canAddToBag, false);
  assert.equal(emptySummary.totalBdt, 0);

  const twoItemSummary = calculateCustomBoxSummary({
    finishId: 'smoked-obsidian',
    selectedProductIds: ['gp-marina-pearls', 'gp-cedar-amber-ritual'],
    recipientName: 'Nadia',
    noteMessage: 'Happy anniversary',
  });
  assert.equal(twoItemSummary.canAddToBag, true);
  assert.equal(twoItemSummary.bundleSavingsBdt, 0);
  assert.equal(twoItemSummary.boxSurchargeBdt, 250);
  assert.equal(twoItemSummary.totalBdt, 3950 + 3250 + 250);

  const fullBoxSummary = calculateCustomBoxSummary({
    finishId: 'heritage-olive',
    selectedProductIds: ['gp-aurelia-box', 'gp-marina-pearls', 'gp-cedar-amber-ritual'],
    recipientName: 'Amina',
    noteMessage: 'With warmth',
  });
  const expectedItemsSum = 4850 + 3950 + 3250;
  const expectedSavings = Math.round(expectedItemsSum * 0.08);
  assert.equal(fullBoxSummary.bundleSavingsBdt, expectedSavings);
  assert.equal(fullBoxSummary.totalBdt, expectedItemsSum - expectedSavings);
});

test('Gift bag supports single items with personalization, custom boxes, quantity updates, and free delivery threshold', () => {
  const candle = GIFT_PACIFIC_CATALOG.find((p) => p.id === 'gp-cedar-amber-ritual')!;
  let bag = addProductToBag([], candle, { giftNote: 'Warm wishes' });
  assert.equal(bag.length, 1);

  const totalsLow = computeBagTotals(bag);
  assert.equal(totalsLow.itemCount, 1);
  assert.equal(totalsLow.subtotalBdt, candle.priceBdt);
  assert.equal(totalsLow.qualifiesForFreeDelivery, false);
  assert.equal(totalsLow.deliveryFeeBdt, STANDARD_DELIVERY_FEE_BDT);
  assert.equal(
    totalsLow.amountToFreeDeliveryBdt,
    COMPLIMENTARY_DELIVERY_THRESHOLD_BDT - candle.priceBdt
  );

  // Adding same product + same note increments quantity rather than duplicating row
  bag = addProductToBag(bag, candle, { giftNote: 'Warm wishes' });
  assert.equal(bag.length, 1);
  assert.equal(bag[0].quantity, 2);

  const totalsFree = computeBagTotals(bag);
  assert.equal(totalsFree.qualifiesForFreeDelivery, true);
  assert.equal(totalsFree.deliveryFeeBdt, 0);

  // Add a custom box
  bag = addCustomBoxToBag(bag, {
    finishId: GIFT_BOX_FINISHES[1].id,
    selectedProductIds: ['gp-marina-pearls', 'gp-solstice-duo'],
    recipientName: 'Farhana',
    noteMessage: 'For your milestone',
  });
  assert.equal(bag.length, 2);
  assert.equal(bag[1].kind, 'custom-box');
  assert.equal(bag[1].includedItems?.length, 2);

  // Decrementing quantity to 0 removes the line item cleanly
  bag = updateBagQuantity(bag, bag[0].entryId, -2);
  assert.equal(bag.length, 1);
  bag = removeBagEntry(bag, bag[0].entryId);
  assert.equal(bag.length, 0);
});

test('Order validation rejects incomplete fields and receipt generator produces accurate order summary', () => {
  const pendant = GIFT_PACIFIC_CATALOG[0];
  const bag = addProductToBag([], pendant, { personalization: 'R.I.' });

  assert.ok(
    validateGiftOrderForm(
      { customerName: '', phone: '01700000000', deliveryAddress: 'Banani Road 11', city: 'Dhaka', paymentMethod: 'cod' },
      bag
    )
  );
  assert.ok(
    validateGiftOrderForm(
      { customerName: 'Rahat', phone: '123', deliveryAddress: 'Banani Road 11', city: 'Dhaka', paymentMethod: 'cod' },
      bag
    )
  );
  assert.equal(
    validateGiftOrderForm(
      { customerName: 'Rahat Iqbal', phone: '+8801711000000', deliveryAddress: 'House 14, Road 11, Banani', city: 'Dhaka', paymentMethod: 'cod' },
      bag
    ),
    null
  );

  const receipt = createGiftOrderReceipt(
    {
      customerName: 'Rahat Iqbal',
      phone: '+8801711000000',
      deliveryAddress: 'House 14, Road 11, Banani',
      city: 'Dhaka',
      paymentMethod: 'cod',
    },
    bag,
    new Date('2026-12-09T12:00:00.000Z')
  );
  assert.match(receipt.orderNumber, /^GP-\d{4}$/);
  assert.equal(receipt.itemCount, 1);
  assert.equal(receipt.totalBdt, pendant.priceBdt + STANDARD_DELIVERY_FEE_BDT);
  assert.equal(formatBdtPrice(4850), '৳4,850');
});
