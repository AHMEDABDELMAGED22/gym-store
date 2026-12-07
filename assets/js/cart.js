/* ============================================================
   cart.js — السلة
   السلة بتتخزن في المتصفح نفسه (localStorage) باسم nasaq-cart،
   فبتفضل موجودة لو العميل قفل الصفحة وفتحها تاني.
   كل سطر: { id: "tee-cream", size: "M", qty: 2 }
   ============================================================ */

const Cart = (() => {
  const STORAGE_KEY = 'nasaq-cart';

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!Array.isArray(saved)) return [];
      return saved
        .filter((line) => line && typeof line.id === 'string' && Number(line.qty) > 0)
        .map((line) => ({ id: line.id, size: String(line.size || ''), qty: Number(line.qty) }));
    } catch (error) {
      return [];
    }
  }

  function save(lines) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    document.dispatchEvent(new CustomEvent('cart:changed'));
  }

  function add(id, size, qty = 1) {
    const lines = read();
    const line = lines.find((item) => item.id === id && item.size === size);
    if (line) {
      line.qty = Math.min(line.qty + qty, 99);
    } else {
      lines.push({ id, size, qty: Math.min(qty, 99) });
    }
    save(lines);
  }

  function setQty(id, size, qty) {
    const lines = read();
    const line = lines.find((item) => item.id === id && item.size === size);
    if (!line) return;
    if (qty < 1) {
      remove(id, size);
      return;
    }
    line.qty = Math.min(qty, 99);
    save(lines);
  }

  function remove(id, size) {
    save(read().filter((line) => !(line.id === id && line.size === size)));
  }

  function count() {
    return read().reduce((total, line) => total + line.qty, 0);
  }

  return { read, add, setQty, remove, count };
})();
