/* ============================================================
   data.js — تحميل بيانات الموقع من ملفات JSON
   كل حاجة بتتعدل من data/site.json و data/products.json
   ============================================================ */

const Site = (() => {
  let data = null;

  /** يحمّل الملفين مرة واحدة ويخزنهم في الذاكرة */
  async function load() {
    if (data) return data;

    const [site, catalogue] = await Promise.all([
      getJSON('data/site.json'),
      getJSON('data/products.json')
    ]);

    data = {
      ...site,
      categories: catalogue.categories || [],
      products: catalogue.products || [],
      sizeGuide: catalogue.sizeGuide || null
    };
    data.byId = new Map(data.products.map((product) => [product.id, product]));
    return data;
  }

  async function getJSON(path) {
    const response = await fetch(path, { cache: 'no-cache' });
    if (!response.ok) throw new Error('تعذّر تحميل ' + path);
    return response.json();
  }

  function product(id) {
    return (data && data.byId.get(id)) || null;
  }

  function inCategory(categoryId) {
    return data ? data.products.filter((product) => product.category === categoryId) : [];
  }

  function category(categoryId) {
    return data ? data.categories.find((item) => item.id === categoryId) || null : null;
  }

  /** السعر بالشكل اللي يظهر في الموقع: 450 ج.م */
  function price(value) {
    return Number(value).toLocaleString('en-US') + ' ' + (data ? data.currency : '');
  }

  return { load, product, inCategory, category, price };
})();
