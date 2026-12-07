/* ============================================================
   cart-page.js — صفحة السلة والطلب
   الطلب بيتبعت رسالة واتساب فيها المنتجات وبيانات العميل.
   ============================================================ */

(async function initCartPage() {
  const site = await Site.load();
  Shared.renderChrome(site);

  const listHolder = document.querySelector('[data-cart-list]');
  const summary = document.querySelector('[data-cart-summary]');
  const emptyState = document.querySelector('[data-cart-empty]');
  const form = document.querySelector('[data-order-form]');

  render();

  document.addEventListener('cart:changed', render);

  function currentLines() {
    return Cart.read()
      .map((line) => ({ ...line, product: Site.product(line.id) }))
      .filter((line) => line.product); // لو منتج اتشال من products.json
  }

  function render() {
    const lines = currentLines();
    listHolder.innerHTML = '';

    const isEmpty = lines.length === 0;
    emptyState.hidden = !isEmpty;
    summary.hidden = isEmpty;

    if (isEmpty) return;

    lines.forEach((line) => {
      listHolder.append(
        Shared.el('li', { class: 'cart-item' }, [
          Shared.el('img', {
            src: line.product.image,
            alt: line.product.alt || '',
            width: '152',
            height: '190',
            loading: 'lazy'
          }),
          Shared.el('div', {}, [
            Shared.el('a', {
              class: 'cart-item-name',
              href: 'product.html?id=' + encodeURIComponent(line.product.id),
              text: line.product.name
            }),
            Shared.el('p', {
              class: 'cart-item-meta',
              text: (line.size ? 'مقاس ' + line.size + ' · ' : '') + Site.price(line.product.price)
            }),
            Shared.el('div', { class: 'qty' }, [
              Shared.el('button', {
                type: 'button',
                'aria-label': 'قلّل الكمية',
                text: '−',
                onclick: () => Cart.setQty(line.id, line.size, line.qty - 1)
              }),
              Shared.el('span', { text: line.qty, 'aria-label': 'الكمية' }),
              Shared.el('button', {
                type: 'button',
                'aria-label': 'زوّد الكمية',
                text: '+',
                onclick: () => Cart.setQty(line.id, line.size, line.qty + 1)
              })
            ])
          ]),
          Shared.el('div', { class: 'cart-item-end' }, [
            Shared.el('span', { class: 'price', text: Site.price(line.product.price * line.qty) }),
            Shared.el('button', {
              class: 'remove-btn',
              type: 'button',
              text: 'اشيله',
              onclick: () => Cart.remove(line.id, line.size)
            })
          ])
        ])
      );
    });

    document.querySelector('[data-cart-total]').textContent = Site.price(total(lines));
    document.querySelector('[data-shipping-note]').textContent = site.shippingNote || '';
  }

  function total(lines) {
    return lines.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  }

  /* ---------- إرسال الطلب على واتساب ---------- */

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const lines = currentLines();
    if (lines.length === 0) return;

    const customer = {
      name: form.elements.name.value.trim(),
      phone: form.elements.phone.value.trim(),
      address: form.elements.address.value.trim(),
      notes: form.elements.notes.value.trim()
    };

    if (!validate(form, customer)) return;

    const message = buildMessage(site, lines, customer, total(lines));
    window.location.href = 'https://wa.me/' + site.whatsapp + '?text=' + encodeURIComponent(message);
    Shared.toast('بنفتح واتساب عشان تبعت الطلب');
  });

  function validate(formNode, customer) {
    let valid = true;

    const rules = [
      { field: 'name', ok: customer.name.length >= 3, message: 'اكتب اسمك بالكامل.' },
      { field: 'phone', ok: isEgyptianMobile(customer.phone), message: 'اكتب رقم موبايل صحيح يبدأ بـ 01.' },
      { field: 'address', ok: customer.address.length >= 10, message: 'اكتب العنوان بالتفصيل (المحافظة والشارع).' }
    ];

    rules.forEach((rule) => {
      const input = formNode.elements[rule.field];
      const error = formNode.querySelector('[data-error-for="' + rule.field + '"]');
      input.setAttribute('aria-invalid', String(!rule.ok));
      error.textContent = rule.ok ? '' : rule.message;
      if (!rule.ok) valid = false;
    });

    if (!valid) {
      const firstInvalid = formNode.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
    }
    return valid;
  }

  function isEgyptianMobile(value) {
    const digits = value.replace(/\D/g, '');
    return /^(20)?01[0-9]{9}$/.test(digits);
  }

  function buildMessage(site, lines, customer, sum) {
    const rows = lines.map((line) => {
      const parts = ['• ' + line.product.name];
      if (line.size) parts.push('مقاس ' + line.size);
      parts.push('الكمية ' + line.qty);
      parts.push(Site.price(line.product.price * line.qty));
      return parts.join(' — ');
    });

    const message = [
      'طلب جديد من موقع ' + site.brand.name,
      '',
      ...rows,
      '',
      'الإجمالي: ' + Site.price(sum),
      site.shippingNote || '',
      '',
      'الاسم: ' + customer.name,
      'الموبايل: ' + customer.phone,
      'العنوان: ' + customer.address
    ];

    if (customer.notes) message.push('ملاحظات: ' + customer.notes);
    return message.filter((line) => line !== '').join('\n');
  }
})().catch(Shared.fail);
