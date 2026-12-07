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
  /* البناطيل = القسم اللي id بتاعه trousers، وأي قسم تاني بيتعامل كتيشيرت */
  const kind = product.category === 'trousers' ? 'trousers' : 'tops';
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

  /* ملاحظة القصة — من حقل fit في products.json */
  const fitNote = document.querySelector('[data-product-fit]');
  if (fitNote && product.fit) {
    fitNote.textContent = product.fit;
    fitNote.hidden = false;
  }

  /* مقاس الموديل — نفس البيانات اللي تحت صورة الهيرو */
  const modelLine = document.querySelector('[data-model-note]');
  if (modelLine) {
    const note = Shared.modelNote(site.hero && site.hero.model, kind);
    if (note) {
      modelLine.textContent = note;
      modelLine.hidden = false;
    }
  }

  /* اقتراح المقاس من الطول والوزن — من sizeGuide في products.json */
  const suggestForm = document.querySelector('[data-size-suggest]');
  const suggestResult = document.querySelector('[data-size-suggest-result]');
  const guide = site.sizeGuide;
  if (suggestForm && suggestResult && guide) {
    const heightInput = document.querySelector('#height-input');
    const weightInput = document.querySelector('#weight-input');

    const showSuggestion = (text) => {
      suggestResult.textContent = text;
      suggestResult.hidden = false;
    };

    suggestForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const height = Number(heightInput.value);
      const weight = Number(weightInput.value);

      if (!height || !weight) {
        showSuggestion('اكتب الطول والوزن الأول.');
        return;
      }
      if (height < 120 || height > 220 || weight < 30 || weight > 200) {
        showSuggestion('راجع الأرقام: الطول بالسنتيمتر والوزن بالكيلو.');
        return;
      }

      const suggestion = Shared.suggestSize(guide, kind, product.sizes || [], height, weight);
      if (!suggestion) {
        showSuggestion('مفيش اقتراح للرقم ده، شوف جدول المقاسات.');
        return;
      }

      let message = 'المقاس المقترح: ' + suggestion.size + '.';
      if (suggestion.disagree) message += ' ' + (guide.biggerNote || '');
      message += ' ' + (guide.note || '');
      showSuggestion(message.trim());
    });
  }

  /* جدول مقاسات القسم — من sizeChart في products.json */
  const chart = category && category.sizeChart;
  const chartBox = document.querySelector('[data-size-chart]');
  const chartBody = document.querySelector('[data-size-chart-body]');
  if (chartBox && chartBody && chart && chart.columns && chart.rows) {
    const head = Shared.el('tr', {}, chart.columns.map((column) => (
      Shared.el('th', { scope: 'col', text: column })
    )));
    const rows = chart.rows.map((row) => Shared.el('tr', {}, row.map((cell, index) => (
      index === 0
        ? Shared.el('th', { scope: 'row', text: cell })
        : Shared.el('td', { text: cell })
    ))));

    chartBody.append(
      Shared.el('table', {}, [
        Shared.el('caption', { class: 'visually-hidden', text: 'جدول مقاسات ' + category.name }),
        Shared.el('thead', {}, [head]),
        Shared.el('tbody', {}, rows)
      ])
    );
    (chart.howTo || []).forEach((line) => {
      chartBody.append(Shared.el('p', { class: 'size-chart-how', text: line }));
    });
    chartBox.hidden = false;
  }

  /* زرار الواتساب اللي بيفتح رسالة فيها اسم المنتج */
  const helpLink = document.querySelector('[data-size-help]');
  if (helpLink) {
    const message = 'السلام عليكم، مش عارف مقاس ' + product.name +
      ' يناسبني إيه. ممكن تساعدوني؟';
    helpLink.href = 'https://wa.me/' + site.whatsapp + '?text=' + encodeURIComponent(message);
    helpLink.hidden = false;
  }

  /* سياسة الاستبدال — مفيش نص دلوقتي في site.json، فمش بتظهر */
  const policy = document.querySelector('[data-exchange-policy]');
  const policyData = site.exchangePolicy;
  if (policy && policyData && policyData.text && policyData.text.trim()) {
    if (policyData.title) policy.append(Shared.el('strong', { text: policyData.title + ': ' }));
    policy.append(document.createTextNode(policyData.text));
    policy.hidden = false;
  }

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
