export function showGallery(container, product) {
  if (!product.illustration) return;
  const track = document.createElement('div');
  track.className = 'photo-track';
  track.tabIndex = 0;
  track.setAttribute('aria-label', product.name + ' image gallery');
  const photo = container.querySelector('img');
  const illustration = document.createElement('img');
  illustration.src = product.illustration;
  illustration.alt = product.name + ' illustration';
  track.append(photo, illustration);
  const controls = document.createElement('div');
  controls.className = 'photo-controls';
  const buttons = ['Photo', 'Illustration'].map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(index === 0));
    button.onclick = () => track.scrollTo({left: index * track.clientWidth});
    controls.append(button);
    return button;
  });
  track.onscroll = () => {
    const current = Math.round(track.scrollLeft / track.clientWidth);
    buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === current)));
  };
  container.classList.add('has-gallery');
  container.replaceChildren(track, controls);
}
