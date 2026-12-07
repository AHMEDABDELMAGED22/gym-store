/* ============================================================
   home.js — الصفحة الرئيسية
   الصورة الكبيرة + النقط اللي تفتح كارت المنتج + الأقسام
   ============================================================ */

(async function initHome() {
  const site = await Site.load();
  Shared.renderChrome(site);
  buildHero(site);
  buildCategories(site);
  buildLatest(site);
})().catch(Shared.fail);

/* ---------- الهيرو ---------- */

function buildHero(site) {
  const media = document.querySelector('[data-hero-media]');
  if (!media) return;

  const image = media.querySelector('img');
  image.src = site.hero.image;
  image.alt = site.hero.alt || '';

  /* مقاس الموديل اللي لابس القطع في الصورة — بيتغيّر مع الصورة من site.json */
  const modelLine = document.querySelector('[data-hero-model]');
  if (modelLine) {
    const note = Shared.modelNote(site.hero.model);
    if (note) {
      modelLine.textContent = note;
      modelLine.hidden = false;
    }
  }

  /* نسبة الصورة بتتظبط من الصورة نفسها، عشان النقط تفضل في مكانها
     مهما كانت أبعاد الصورة اللي تتحط بعدين */
  image.addEventListener('load', () => {
    if (image.naturalWidth && image.naturalHeight) {
      media.style.aspectRatio = image.naturalWidth + ' / ' + image.naturalHeight;
    }
  }, { once: true });

  const card = buildSpotCard();
  media.append(card.node);

  const buttons = [];

  (site.hero.hotspots || []).forEach((hotspot, index) => {
    const product = Site.product(hotspot.product);
    if (!product) return; // منتج مش موجود في products.json

    const button = Shared.el('button', {
      class: 'hotspot',
      type: 'button',
      style: 'left:' + Number(hotspot.x) + '%;top:' + Number(hotspot.y) + '%',
      'aria-label': (hotspot.label || 'شوف المنتج') + ' — ' + product.name,
      'aria-expanded': 'false',
      'aria-controls': 'spot-card',
      'data-spot-index': String(index)
    }, [Shared.el('span', { class: 'hotspot-dot' })]);

    button.addEventListener('click', (event) => {
      event.stopPropagation();
      if (button.getAttribute('aria-expanded') === 'true') {
        closeCard();
        return;
      }
      openCard(button, product);
    });

    media.append(button);
    buttons.push(button);
  });

  let lastButton = null;

  function openCard(button, product) {
    card.fill(product);
    card.node.hidden = false;
    buttons.forEach((item) => item.setAttribute('aria-expanded', String(item === button)));
    placeCard(card.node, media, button);
    lastButton = button;
    card.node.focus({ preventScroll: true });
  }

  function closeCard() {
    card.node.hidden = true;
    buttons.forEach((item) => item.setAttribute('aria-expanded', 'false'));
    if (lastButton) lastButton.focus({ preventScroll: true });
    lastButton = null;
  }

  card.close.addEventListener('click', closeCard);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !card.node.hidden) closeCard();
  });

  document.addEventListener('click', (event) => {
    if (card.node.hidden) return;
    if (card.node.contains(event.target)) return;
    closeCard();
  });

  window.addEventListener('resize', () => {
    if (!card.node.hidden && lastButton) placeCard(card.node, media, lastButton);
  });
}

/** يقرّب الكارت من النقطة على الشاشات الكبيرة، وعلى الموبايل بيبقى شيت تحت */
function placeCard(card, media, button) {
  if (!window.matchMedia('(min-width: 900px)').matches) {
    card.style.left = '';
    card.style.top = '';
    return;
  }

  const mediaRect = media.getBoundingClientRect();
  const dotRect = button.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const gap = 16;

  let left = dotRect.left - mediaRect.left - cardRect.width - gap;
  if (left < 8) left = dotRect.left - mediaRect.left + gap;
  left = Math.min(Math.max(8, left), Math.max(8, mediaRect.width - cardRect.width - 8));

  /* الكارت بيتظبط رأسياً على النقطة، وبيفضل بعيد عن أعلى الصورة
     عشان ميتغطّاش وش الموديل */
  const minTop = mediaRect.height * 0.16;
  let top = dotRect.top - mediaRect.top - cardRect.height / 2;
  top = Math.min(Math.max(minTop, top), Math.max(minTop, mediaRect.height - cardRect.height - 12));

  card.style.left = left + 'px';
  card.style.top = top + 'px';
}

/** كارت المنتج الصغير اللي يفتح من النقطة */
function buildSpotCard() {
  const image = Shared.el('img', { alt: '', width: '124', height: '156' });
  const name = Shared.el('h3', {});
  const price = Shared.el('p', { class: 'price' });
  const fit = Shared.el('p', { class: 'spot-card-fit', hidden: 'hidden' });
  const select = Shared.el('select', { 'aria-label': 'المقاس' });
  const addButton = Shared.el('button', { class: 'btn', type: 'button', text: 'أضف للسلة' });
  const more = Shared.el('a', { class: 'spot-card-more', text: 'شوف تفاصيل المنتج' });
  const close = Shared.el('button', { class: 'spot-card-close', type: 'button', 'aria-label': 'اقفل' }, ['×']);

  let current = null;

  const node = Shared.el('div', {
    class: 'spot-card',
    id: 'spot-card',
    role: 'dialog',
    'aria-label': 'تفاصيل سريعة',
    tabindex: '-1',
    hidden: 'hidden'
  }, [
    close,
    Shared.el('div', { class: 'spot-card-head' }, [
      image,
      Shared.el('div', {}, [name, price, fit])
    ]),
    Shared.el('div', { class: 'spot-card-actions' }, [select, addButton]),
    more
  ]);

  function fill(product) {
    current = product;
    image.src = product.image;
    image.alt = product.alt || '';
    name.textContent = product.name;
    price.textContent = Site.price(product.price);
    fit.textContent = product.fit || '';
    fit.hidden = !product.fit;
    more.href = 'product.html?id=' + encodeURIComponent(product.id);

    select.innerHTML = '';
    const sizes = product.sizes || [];
    sizes.forEach((size) => select.append(Shared.el('option', { value: size, text: size })));
    /* أول مقاس بيكون مختار، عشان الإضافة تبقى بضغطة واحدة */
    addButton.disabled = sizes.length === 0;
  }

  select.addEventListener('change', () => {
    addButton.disabled = !select.value;
  });

  addButton.addEventListener('click', () => {
    if (!current) return;
    if (select.value) {
      Cart.add(current.id, select.value, 1);
      Shared.toast('اتضاف للسلة: ' + current.name + ' — مقاس ' + select.value);
    }
  });

  return { node, fill, close };
}

/* ---------- الأقسام ---------- */

function buildCategories(site) {
  const list = document.querySelector('[data-category-list]');
  if (!list) return;

  site.categories.forEach((category) => {
    const products = Site.inCategory(category.id);
    const cover = products[0];

    list.append(
      Shared.el('a', {
        class: 'category-tile',
        href: 'category.html?cat=' + encodeURIComponent(category.id)
      }, [
        cover ? Shared.el('img', {
          src: cover.image,
          alt: '',
          width: '800',
          height: '1000',
          loading: 'lazy',
          decoding: 'async'
        }) : null,
        Shared.el('span', { text: category.name })
      ])
    );
  });
}

/* ---------- أحدث المنتجات ---------- */

function buildLatest(site) {
  const holder = document.querySelector('[data-latest-products]');
  if (!holder) return;
  holder.append(Shared.productGrid(site.products.slice(0, 6)));
}
