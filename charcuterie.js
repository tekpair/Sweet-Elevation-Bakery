(() => {
  const strip = document.querySelector('#photos');
  const photos = [...strip.querySelectorAll('img')];
  const viewer = document.querySelector('#viewer');
  const enlarged = document.querySelector('#enlarged');
  let current = 0;

  function slide(direction) {
    const last = strip.scrollWidth - strip.clientWidth;
    if (last < 1) return;
    const step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
    if (direction > 0 && strip.scrollLeft >= last - 1) strip.scrollLeft = 0;
    else if (direction < 0 && strip.scrollLeft <= 1) strip.scrollLeft = last;
    else strip.scrollBy({ left: step * direction });
  }
  document.querySelector('.carousel .previous').onclick = () => slide(-1);
  document.querySelector('.carousel .next').onclick = () => slide(1);

  function show(index) {
    current = (index + photos.length) % photos.length;
    const picture = photos[current];
    enlarged.src = picture.src;
    enlarged.alt = picture.alt || 'Gouda Giggles gallery illustration';
    viewer.querySelector('span').textContent = (current + 1) + ' of ' + photos.length;
  }
  photos.forEach((picture, index) => {
    picture.closest('button').onclick = () => {
      show(index);
      viewer.showModal();
    };
  });
  viewer.querySelector('.previous').onclick = () => show(current - 1);
  viewer.querySelector('.next').onclick = () => show(current + 1);
  viewer.querySelector('.close').onclick = () => viewer.close();
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  };
  viewer.onclick = event => {
    if (event.target !== viewer) return;
    const { left, right, top, bottom } = viewer.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) viewer.close();
  };
})();
