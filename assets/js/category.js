/* ============================================================
   category.js — صفحة القسم
   بتقرأ القسم من اللينك: category.html?cat=half-sleeve
   ولو مفيش قسم في اللينك بتعرض كل المنتجات.
   ============================================================ */

(async function initCategory() {
  const site = await Site.load();
  Shared.renderChrome(site);

  const params = new URLSearchParams(window.location.search);
  const categoryId = params.get('cat');
  const category = categoryId ? Site.category(categoryId) : null;

  const heading = document.querySelector('[data-category-title]');
  const counter = document.querySelector('[data-category-count]');
  const holder = document.querySelector('[data-category-products]');
  const breadcrumb = document.querySelector('[data-breadcrumb-category]');

  if (categoryId && !category) {
    heading.textContent = 'القسم مش موجود';
    counter.textContent = '';
    holder.append(
      Shared.el('div', { class: 'empty-state' }, [
        Shared.el('p', { text: 'يمكن اللينك قديم أو القسم اتشال.' }),
        Shared.el('a', { class: 'btn', href: 'category.html', text: 'شوف كل المنتجات' })
      ])
    );
    return;
  }

  const title = category ? category.name : 'كل المنتجات';
  const products = category ? Site.inCategory(category.id) : site.products;

  document.title = title + ' — ' + site.brand.name;
  heading.textContent = title;
  breadcrumb.textContent = title;
  counter.textContent = products.length + ' منتج';

  if (products.length === 0) {
    holder.append(Shared.el('p', { class: 'empty-state', text: 'لسه مفيش منتجات هنا.' }));
    return;
  }

  holder.append(Shared.productGrid(products));
})().catch(Shared.fail);
