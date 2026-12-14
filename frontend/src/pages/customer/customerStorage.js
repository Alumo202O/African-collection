const CART_KEY = 'cart';
const WISHLIST_KEY = 'wishlist';

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch (error) {
    console.error(`Could not read ${key} from local storage:`, error);
    return [];
  }
}

export function readCart() {
  const items = readArray(CART_KEY);
  return items.reduce((cart, item) => {
    const id = item?._id || item?.id;
    if (!id) return cart;

    const quantity = Math.max(1, Number(item.quantity) || 1);
    const existing = cart.find((entry) => (entry._id || entry.id) === id);
    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.push({ ...item, quantity });
    }
    return cart;
  }, []);
}

export function writeCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export function addToCart(product) {
  const id = product?._id || product?.id;
  if (!id) return readCart();

  const cart = readCart();
  const existing = cart.find((item) => (item._id || item.id) === id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }
  writeCart(cart);
  return cart;
}

export function readWishlist() {
  return readArray(WISHLIST_KEY).filter((id) => typeof id === 'string');
}

export function writeWishlist(wishlist) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
}
