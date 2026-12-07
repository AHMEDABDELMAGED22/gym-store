/* ============================================================
   shared.js — أدوات مشتركة بين كل الصفحات
   (بناء العناصر، الهيدر والفوتر، كارت المنتج، رسالة قصيرة)
   ============================================================ */

const Shared = (() => {
  /** ينشئ عنصر HTML بخصائصه وأولاده */
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
      if (value === null || value === undefined || value === false) return;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2), value);
      } else node.setAttribute(key, value);
    });
    [].concat(children).forEach((child) => {
      if (child === null || child === undefined || child === false) return;
      node.append(child);
    });
    return node;
  }

  /** يملأ اسم البراند والفوتر وعدد السلة من data/site.json */
  function renderChrome(site) {
    document.title = site.brand.name + ' — ' + site.brand.tagline;

    document.querySelectorAll('[data-brand-name]').forEach((node) => {
      node.textContent = site.brand.name;
    });
    document.querySelectorAll('[data-brand-tagline]').forEach((node) => {
      node.textContent = site.brand.tagline;
    });
    document.querySelectorAll('[data-brand-intro]').forEach((node) => {
      node.textContent = site.brand.intro || '';
    });
    document.querySelectorAll('[data-year]').forEach((node) => {
      node.textContent = new Date().getFullYear();
    });

    const helloLink = 'https://wa.me/' + site.whatsapp + '?text=' +
      encodeURIComponent('السلام عليكم، عايز أستفسر عن ' + site.brand.name + '.');
    document.querySelectorAll('[data-wa-link]').forEach((node) => {
      node.href = helloLink;
    });

    updateCartCount();
    document.addEventListener('cart:changed', updateCartCount);
    markCurrentPage(site);
  }

  function updateCartCount() {
    const total = Cart.count();
    document.querySelectorAll('[data-cart-count]').forEach((node) => {
      node.textContent = total;
      node.hidden = total === 0;
    });
  }

  /** يعلّم لينك القسم الحالي في القائمة */
  function markCurrentPage(site) {
    const params = new URLSearchParams(window.location.search);
    const currentCategory = params.get('cat');
    document.querySelectorAll('[data-category-link]').forEach((node) => {
      const isCurrent = node.dataset.categoryLink === currentCategory;
      if (isCurrent) node.setAttribute('aria-current', 'page');
    });
  }

  /**
   * جملة مقاس الموديل اللي في الهيرو.
   * kind = 'tops' أو 'trousers' في صفحة المنتج، ومن غير kind (الرئيسية) بنقول الاتنين.
   */
  function modelNote(model, kind) {
    if (!model) return '';
    const parts = [];

    if (kind === 'trousers' && model.trousersSize) {
      parts.push('لابس مقاس ' + model.trousersSize);
    } else if (kind !== 'trousers' && model.size) {
      parts.push('لابس مقاس ' + model.size);
    } else if (!kind && model.size && model.trousersSize) {
      parts.push('لابس مقاس ' + model.size + ' فوق و' + model.trousersSize + ' تحت');
    }

    if (model.heightCm) parts.push('طوله ' + model.heightCm + ' سم');
    if (model.weightKg) parts.push('وزنه ' + model.weightKg + ' كجم');
    return parts.length ? 'الموديل ' + parts.join('، ') + '.' : '';
  }

  /** أول شريحة في الجدول قيمتها أكبر من أو تساوي الرقم */
  function bandSize(bands, kind, value) {
    if (!bands || !bands.length) return null;
    for (const band of bands) {
      if (value <= Number(band.max)) return band[kind] || null;
    }
    return bands[bands.length - 1][kind] || null;
  }

  /**
   * يقترح مقاس من الطول والوزن حسب sizeGuide في products.json.
   * بيرجّع { size, disagree } — disagree معناها إن شريحة الطول وشريحة الوزن
   * أدّوا مقاسين مختلفين، وساعتها بناخد الأكبر.
   */
  function suggestSize(guide, kind, sizes, height, weight) {
    if (!guide || !sizes || !sizes.length) return null;

    const fromHeight = bandSize(guide.height, kind, height);
    const fromWeight = bandSize(guide.weight, kind, weight);
    if (!fromHeight || !fromWeight) return null;

    /* ترتيب المقاسات من الجدول نفسه، عشان نعرف أنهي مقاس أكبر */
    const order = [];
    (guide.height || []).concat(guide.weight || []).forEach((band) => {
      const size = band[kind];
      if (size && order.indexOf(size) === -1) order.push(size);
    });
    const rank = (size) => order.indexOf(size);

    const bigger = rank(fromHeight) >= rank(fromWeight) ? fromHeight : fromWeight;

    /* لو المقاس مش موجود في القطعة، بناخد أقرب مقاس متاح أكبر منه */
    const available = sizes.slice().sort((a, b) => rank(a) - rank(b));
    const size = available.find((item) => rank(item) >= rank(bigger)) || available[available.length - 1];

    return { size, disagree: fromHeight !== fromWeight };
  }

  /** كارت منتج في الشبكة */
  function productCard(product) {
    const link = el('a', { href: 'product.html?id=' + encodeURIComponent(product.id) }, [
      el('img', {
        src: product.image,
        alt: product.alt,
        width: '800',
        height: '1000',
        loading: 'lazy',
        decoding: 'async'
      }),
      el('div', { class: 'product-card-body' }, [
        el('span', { class: 'product-card-name', text: product.name }),
        el('span', { class: 'price', text: Site.price(product.price) }),
        product.fit ? el('span', { class: 'product-card-fit', text: product.fit }) : null,
        product.available === false ? el('span', { class: 'badge', text: 'غير متوفر حالياً' }) : null
      ])
    ]);

    return el('li', { class: 'product-card' }, [link]);
  }

  /** شبكة منتجات كاملة */
  function productGrid(products) {
    return el('ul', { class: 'product-grid' }, products.map(productCard));
  }

  /** رسالة قصيرة تحت الشاشة */
  let toastTimer = null;
  function toast(message) {
    let node = document.querySelector('.toast');
    if (!node) {
      node = el('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
      document.body.append(node);
    }
    node.textContent = message;
    node.dataset.visible = 'true';
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      node.dataset.visible = 'false';
    }, 2600);
  }

  /** لو ملفات البيانات مش موجودة أو فيها غلط */
  function fail(error) {
    console.error(error);
    const main = document.querySelector('main');
    if (!main) return;
    main.innerHTML = '';
    main.append(
      el('div', { class: 'wrap empty-state' }, [
        el('h1', { text: 'الصفحة مش راضية تحمّل' }),
        el('p', { text: 'اتأكد إن ملفات data/site.json و data/products.json موجودة وصيغتها صحيحة.' })
      ])
    );
  }

  return { el, renderChrome, modelNote, suggestSize, productCard, productGrid, toast, fail };
})();
