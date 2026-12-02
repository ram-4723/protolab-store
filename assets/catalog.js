async function loadCatalog() {
  try {
    const response = await fetch(new URL('../data/components.json', import.meta.url));
    if (!response.ok) throw new Error('Catalog unavailable');
    return await response.json();
  } catch (error) {
    const notice = document.createElement('p');
    notice.setAttribute('role', 'alert');
    notice.textContent = 'The parts catalog could not be loaded. Check your connection and ';
    const retry = document.createElement('a');
    retry.href = location.href;
    retry.textContent = 'try again';
    notice.append(retry);
    document.querySelector('main').prepend(notice);
    throw error;
  }
}
export const products = await loadCatalog();

export function catalogResults(category, query, sort) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = products.filter(part => {
    const text = [part.name, part.category, part.summary, ...(part.goodFor || [])].join(' ').toLowerCase();
    return (category === 'All' || part.category === category) && terms.every(term => text.includes(term));
  });
  if (sort === 'name') matches.sort((a,b) => a.name.localeCompare(b.name));
  if (sort === 'low' || sort === 'high') matches.sort((a,b) => {
    if (a.price == null || b.price == null) return Number(a.price == null) - Number(b.price == null);
    return sort === 'low' ? a.price - b.price : b.price - a.price;
  });
  return matches;
}
