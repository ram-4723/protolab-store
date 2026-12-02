const key = 'protolabCart';

export function readCart(products) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!Array.isArray(saved)) return [];
    const lines = [];
    for (const entry of saved) {
      const part = products.find(product => product.id === Number(entry?.id));
      const qty = Number(entry?.qty);
      if (part && part.price != null && Number.isSafeInteger(qty) && qty > 0) lines.push({...part, qty});
    }
    return lines;
  } catch { return []; }
}

export function bindDrawer({getCart, reload, render, stock, money}) {
  const panel = document.getElementById('cartPanel');
  const opener = document.getElementById('cartBtn');
  const close = document.getElementById('cartClose');
  const lines = document.getElementById('cartItems');
  opener.onclick = () => { reload(); panel.showModal(); close.focus(); };
  close.onclick = () => panel.close();
  panel.addEventListener('click', event => {
    if (event.target === panel && event.clientX < panel.getBoundingClientRect().left) panel.close();
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) reload(); });
  lines.onclick = event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const cart = getCart();
    const index = cart.findIndex(line => line.id === Number(button.dataset.id));
    if (index < 0) return;
    const line = cart[index];
    const available = stock(line.id);
    if (button.dataset.action === 'more' && (!available || (available.inStock && (available.quantity == null || line.qty < available.quantity)))) line.qty++;
    if (button.dataset.action === 'less' && line.qty > 1) line.qty--;
    if (button.dataset.action === 'remove') cart.splice(index, 1);
    render();
    const next = lines.querySelector('button[data-id="' + button.dataset.id + '"]:not(:disabled)') || close;
    next.focus();
  };
  return function draw(save = true) {
    const cart = getCart();
    if (save) localStorage.setItem(key, JSON.stringify(cart));
    const count = cart.reduce((sum, line) => sum + line.qty, 0);
    document.getElementById('cartCount').textContent = count;
    document.getElementById('cartHeadCount').textContent = '(' + count + ')';
    document.getElementById('cartTotal').textContent = money(cart.reduce((sum,line) => sum + line.qty * line.price, 0));
    lines.replaceChildren();
    if (!count) lines.textContent = 'Your cart is empty.';
    for (const line of cart) {
      const row = document.createElement('div');
      row.className = 'drawer-line';
      const title = document.createElement('strong');
      title.textContent = line.name;
      const amount = document.createElement('span');
      amount.textContent = line.qty + ' × ' + money(line.price) + ' = ' + money(line.qty * line.price);
      row.append(title, amount);
      const controls = document.createElement('div');
      const available = stock(line.id);
      for (const [action, label] of [['less','−'], ['more','+'], ['remove','Remove']]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.action = action;
        button.dataset.id = line.id;
        button.textContent = label;
        button.setAttribute('aria-label', ({less:'Decrease quantity of ',more:'Increase quantity of ',remove:'Remove '})[action] + line.name);
        button.disabled = (action === 'less' && line.qty <= 1) || (action === 'more' && available && (!available.inStock || (Number.isInteger(available.quantity) && line.qty >= available.quantity)));
        controls.append(button);
      }
      row.append(controls);
      lines.append(row);
    }
  };
}
