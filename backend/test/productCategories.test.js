const test = require('node:test');
const assert = require('node:assert/strict');
const Product = require('../models/Product');
const { createProduct, listProducts, updateProduct } = require('../controllers/productController');

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('allows watches when creating a product', async () => {
  const originalCreate = Product.create;
  Product.create = async (product) => product;
  const response = createResponse();

  try {
    await createProduct({
      body: { title: 'Everyday Watch', price: 2400, category: 'Watches', stock: 3 },
      user: { role: 'vendor', vendorStatus: 'approved', _id: 'vendor-id' },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.product.category, 'watches');
  } finally {
    Product.create = originalCreate;
  }
});

test('uses watches as a product listing filter', async () => {
  const originalFind = Product.find;
  let receivedFilter;
  const query = {
    sort() { return this; },
    limit() { return this; },
    lean: async () => [],
  };
  Product.find = (filter) => {
    receivedFilter = filter;
    return query;
  };
  const response = createResponse();

  try {
    await listProducts({ query: { category: ' Watch ' } }, response);
    assert.deepEqual(receivedFilter, { status: 'active', category: 'watches' });
    assert.deepEqual(response.body.products, []);
  } finally {
    Product.find = originalFind;
  }
});

test('normalizes watch categories when updating a product', async () => {
  const originalFindById = Product.findById;
  const product = {
    vendor: 'vendor-id',
    stock: 3,
    status: 'active',
    save: async () => {},
  };
  Product.findById = async () => product;
  const response = createResponse();

  try {
    await updateProduct({
      params: { id: 'product-id' },
      body: { category: ' Watch ' },
      user: { role: 'vendor', _id: 'vendor-id' },
    }, response);

    assert.equal(response.body.product.category, 'watches');
  } finally {
    Product.findById = originalFindById;
  }
});

test('rejects unsupported product categories', async () => {
  const originalCreate = Product.create;
  let createCalled = false;
  Product.create = async () => {
    createCalled = true;
  };
  const response = createResponse();

  try {
    await createProduct({
      body: { title: 'Unknown item', price: 100, category: 'unknown', stock: 1 },
      user: { role: 'vendor', vendorStatus: 'approved', _id: 'vendor-id' },
    }, response);

    assert.equal(response.statusCode, 400);
    assert.equal(createCalled, false);
  } finally {
    Product.create = originalCreate;
  }
});
