// Catalog products, inventory and cart come from the components page.
export function initKit({products, money, renderCart, getCart, getStock}) {
  const storageKey = 'protolab.build.v1';
  const catalog = new Map(products.map(product => [product.slug, product]));
  const byId = id => document.getElementById(id);
  const name = byId('buildName');
  const budget = byId('buildBudget');
  const picker = byId('buildPart');
  const list = byId('buildItems');
  const status = byId('buildStatus');
  const transfer = byId('buildTransfer');
  const items = new Map();
  const validQuantity = value => Number.isInteger(value) && value >= 1 && value <= 999;

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!saved) return;
      if (typeof saved.name === 'string') name.value = saved.name.slice(0, 100);
      if (Number.isSafeInteger(saved.budget) && saved.budget >= 0) budget.value = saved.budget;
      for (const item of saved.items || []) {
        if (item && catalog.has(item.slug) && validQuantity(item.qty)) {
          items.set(item.slug, { slug: item.slug, qty: item.qty, owned: item.owned === true });
        }
      }
    } catch {
      status.textContent = 'Your previous build could not be loaded.';
    }
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        name: name.value,
        budget: budget.validity.valid && budget.value !== '' ? budget.valueAsNumber : null,
        items: [...items.values()]
      }));
    } catch {
      status.textContent = 'Your browser could not save this build.';
    }
  }

  function updateTotal() {
    let total = 0;
    let unpriced = false;
    let canTransfer = false;
    for (const item of items.values()) {
      if (item.owned) continue;
      const product = catalog.get(item.slug);
      if (product.price === null) unpriced = true;
      else {
        total += product.price * item.qty;
        canTransfer = true;
      }
    }
    byId('buildCost').textContent = (unpriced ? 'Known parts cost ' : 'Parts to buy ') + money(total);
    const balance = byId('buildBalance');
    const remaining = budget.valueAsNumber - total;
    balance.dataset.over = String(remaining < 0);
    const notes = [];
    if (unpriced) notes.push('Some parts are awaiting prices.');
    if (!budget.validity.valid) notes.push('Enter a budget in whole rupees, zero or above.');
    else if (Number.isFinite(remaining)) {
      notes.push(money(Math.abs(remaining)) + (remaining < 0 ? ' over budget' : ' remaining'));
    }
    balance.textContent = notes.join(' ');
    transfer.disabled = !canTransfer;
  }

  function makeRow(item) {
    const product = catalog.get(item.slug);
    const row = document.createElement('li');
    row.className = 'planner-row';
    row.innerHTML = '<strong></strong><label>Qty<input type="number" min="1" max="999" required></label>' +
      '<label><input type="checkbox">Already own</label><button class="planner-remove" type="button">Remove</button>';
    row.querySelector('strong').textContent = product.name;
    const quantity = row.querySelector('[type=number]');
    quantity.value = item.qty;
    quantity.setAttribute('aria-label', 'Planned quantity for ' + product.name);
    quantity.onchange = () => {
      if (!validQuantity(quantity.valueAsNumber)) {
        quantity.value = item.qty;
        status.textContent = 'Choose a quantity from 1 to 999.';
        return;
      }
      item.qty = quantity.valueAsNumber;
      changed();
    };
    const owned = row.querySelector('[type=checkbox]');
    owned.checked = item.owned;
    owned.setAttribute('aria-label', 'Already own all planned units of ' + product.name);
    owned.onchange = () => {
      item.owned = owned.checked;
      changed();
    };
    row.querySelector('button').onclick = () => {
      items.delete(item.slug);
      row.remove();
      picker.focus();
      changed(product.name + ' removed.');
    };
    return row;
  }

  function changed(message = '') {
    status.textContent = message;
    updateTotal();
    save();
  }

  function transferMissing() {
    const cart = getCart();
    const stockByProduct = getStock();
    let added = 0;
    const skipped = [];
    for (const item of items.values()) {
      if (item.owned) continue;
      const product = catalog.get(item.slug);
      const existing = cart.find(line => line.id === product.id);
      const inCart = existing?.qty || 0;
      const needed = Math.max(0, item.qty - inCart);
      if (!needed) continue;
      const stock = stockByProduct.get(Number(product.id));
      let available = needed;
      if (product.price === null || (stock && !stock.inStock)) available = 0;
      else if (Number.isInteger(stock?.quantity)) available = Math.max(0, stock.quantity - inCart);
      const quantity = Math.min(needed, available);
      if (quantity < needed) skipped.push(product.name);
      if (!quantity) continue;
      if (existing) existing.qty += quantity;
      else cart.push({ ...product, qty: quantity });
      added += quantity;
    }
    if (added) renderCart();
    status.textContent = added ? 'Added ' + added + (added === 1 ? ' unit' : ' units') + ' to your cart.' :
      (skipped.length ? 'No units added.' : 'Your cart already covers these parts.');
    if (skipped.length) status.textContent += ' Unavailable quantities or prices for ' + skipped.join(', ') + '.';
  }

  for (const product of [...products].sort((a, b) => a.name.localeCompare(b.name))) {
    picker.add(new Option(product.name, product.slug));
  }
  const starters = [
    ['Room climate monitor', ['esp32', 'dht11', '0-96-inch-oled', 'jumper-wires']],
    ['Desk distance sensor', ['arduino-uno', 'hc-sr04', 'breadboard', 'jumper-wires']],
    ['Joystick servo demo', ['arduino-uno', 'joystick-module', 'sg90-servo', 'jumper-wires']]
  ];
  for (const [title, slugs] of starters) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.onclick = () => {
      for (const slug of slugs) {
        if (!items.has(slug) && catalog.has(slug)) items.set(slug, {slug, qty: 1, owned: false});
      }
      if (!name.value.trim()) name.value = title;
      list.replaceChildren(...[...items.values()].map(makeRow));
      changed(title + ' parts included. Adjust quantities or mark the parts you own.');
    };
    byId('kitRecipes').append(button);
  }
  restore();
  for (const item of items.values()) list.append(makeRow(item));
  updateTotal();
  name.oninput = () => changed();
  budget.oninput = () => changed();
  transfer.onclick = transferMissing;
  byId('buildPicker').onsubmit = event => {
    event.preventDefault();
    const slug = picker.value;
    const item = items.get(slug) || { slug, qty: 0, owned: false };
    if (item.qty >= 999) {
      status.textContent = 'The maximum planned quantity is 999.';
      return;
    }
    item.qty++;
    items.set(slug, item);
    list.replaceChildren(...[...items.values()].map(makeRow));
    changed(catalog.get(slug).name + ' added to build.');
  };
}
