// The comparison uses the same catalog snapshot as the cards and build planner.
export function initCompare(products, money) {
  const picks = document.getElementById('comparisonPicks');
  const differences = document.getElementById('differenceOnly');
  const result = document.getElementById('comparisonResult');
  const note = document.getElementById('comparisonNote');
  const catalog = new Map(products.map(product => [product.slug, product]));
  const ordered = [...products].sort((a, b) => a.name.localeCompare(b.name));
  const selectors = [];

  function cell(row, tag, value, scope) {
    const element = document.createElement(tag);
    if (scope) element.scope = scope;
    element.textContent = value;
    row.append(element);
    return element;
  }

  function rowsFor(parts) {
    const rows = [
      ['Price', parts.map(part => part.price === null ? 'Price pending' : money(part.price))],
      ['Category', parts.map(part => part.category)]
    ];
    const labels = new Map();
    const specs = parts.map(part => {
      const values = new Map();
      for (const { label, value } of part.specs || []) {
        const key = label.trim().replace(/\s+/g, ' ').toLowerCase();
        if (!labels.has(key)) labels.set(key, label.trim());
        values.set(key, String(value).trim());
      }
      return values;
    });
    for (const [key, label] of labels) {
      rows.push([label, specs.map(values => values.get(key) || 'Not listed')]);
    }
    return rows;
  }

  function addToBuild(product) {
    const planner = document.getElementById('buildPlanner');
    planner.open = true;
    document.getElementById('buildPart').value = product.slug;
    document.getElementById('buildPicker').requestSubmit();
    planner.querySelector('summary').focus();
  }

  function render() {
    const chosen = selectors.map(select => select.value).filter(Boolean);
    for (const select of selectors) {
      for (const option of select.options) {
        option.disabled = option.value !== select.value && chosen.includes(option.value);
      }
    }
    result.replaceChildren();
    differences.disabled = chosen.length < 2;
    if (chosen.length < 2) {
      note.textContent = 'Choose at least two components.';
      return;
    }
    const parts = chosen.map(slug => catalog.get(slug));
    const table = document.createElement('table');
    table.setAttribute('aria-label', 'Component comparison');
    const header = table.createTHead().insertRow();
    cell(header, 'th', 'Specification', 'col');
    for (const part of parts) cell(header, 'th', part.name, 'col');

    const body = table.createTBody();
    for (const [label, values] of rowsFor(parts)) {
      if (differences.checked && values.every(value => value === values[0])) continue;
      const row = body.insertRow();
      cell(row, 'th', label, 'row');
      for (const value of values) cell(row, 'td', value);
    }
    note.textContent = body.rows.length ? '' : 'All listed values match.';
    const actions = table.createTFoot().insertRow();
    cell(actions, 'th', 'Build Your Kit', 'row');
    for (const part of parts) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.textContent = 'Add to build';
      button.setAttribute('aria-label', 'Add ' + part.name + ' to build');
      button.onclick = () => addToBuild(part);
      cell(actions, 'td', '').append(button);
    }
    result.append(table);
  }

  for (let index = 1; index <= 3; index++) {
    const label = document.createElement('label');
    label.textContent = 'Component ' + index + (index === 3 ? ' (optional)' : '');
    const select = document.createElement('select');
    select.add(new Option('Choose a component', ''));
    for (const part of ordered) select.add(new Option(part.name, part.slug));
    select.onchange = render;
    selectors.push(select);
    label.append(select);
    picks.append(label);
  }
  differences.onchange = render;
  render();
}
