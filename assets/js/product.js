/* ============================================================
   product.js — صفحة المنتج
   بتقرأ المنتج من اللينك: product.html?id=tee-cream
   ============================================================ */

(async function initProduct() {
  const site = await Site.load();
  Shared.renderChrome(site);

  const params = new URLSearchParams(window.location.search);
  const product = Site.product(params.get('id'));
  const holder = document.querySelector('[data-product]');

  if (!product) {
    holder.hidden = true;
    document.querySelector('[data-product-error]').append(
      Shared.el('div', { class: 'empty-state' }, [
        Shared.el('h1', { text: 'المنتج مش موجود' }),
        Shared.el('p', { text: 'يمكن اللينك قديم أو المنتج اتشال من الموقع.' }),
        Shared.el('a', { class: 'btn', href: 'category.html', text: 'شوف كل المنتجات' })
      ])
    );
    return;
  }

  const category = Site.category(product.category);
  document.title = product.name + ' — ' + site.brand.name;

  document.querySelector('[data-breadcrumb-category]').textContent = category ? category.name : '';
  document.querySelector('[data-breadcrumb-category]').href =
    'category.html?cat=' + encodeURIComponent(product.category);
  document.querySelector('[data-breadcrumb-name]').textContent = product.name;

  const image = document.querySelector('[data-product-image]');
  image.src = product.image;
  image.alt = product.alt || '';

  document.querySelector('[data-product-name]').textContent = product.name;
  document.querySelector('[data-product-price]').textContent = Site.price(product.price);
  document.querySelector('[data-product-description]').textContent = product.description || '';
  document.querySelector('[data-shipping-note]').textContent = site.shippingNote || '';

  const sizesHolder = document.querySelector('[data-product-sizes]');
  const addButton = document.querySelector('[data-add-to-cart]');
  const sizes = product.sizes || [];
  let chosenSize = sizes.length === 1 ? sizes[0] : null;

  if (sizes.length > 0) {
    sizes.forEach((size) => {
      const button = Shared.el('button', {
        class: 'size-option',
        type: 'button',
        text: size,
        'aria-pressed': String(chosenSize === size)
      });
      button.addEventListener('click', () => {
        chosenSize = size;
        sizesHolder.querySelectorAll('.size-option').forEach((item) => {
          item.setAttribute('aria-pressed', String(item === button));
        });
        addButton.disabled = false;
      });
      sizesHolder.append(button);
    });
  }

  const unavailable = product.available === false;
  addButton.disabled = unavailable || (sizes.length > 0 && !chosenSize);
  if (unavailable) {
    addButton.textContent = 'غير متوفر حالياً';
  }

  addButton.addEventListener('click', () => {
    if (unavailable || !chosenSize) return;
    Cart.add(product.id, chosenSize, 1);
    Shared.toast('اتضاف للسلة: ' + product.name + ' — مقاس ' + chosenSize);
  });
})().catch(Shared.fail);
