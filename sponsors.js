(() => {
  const section = document.querySelector('#sponsors');
  if (!section) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'sponsor-dialog';
  dialog.setAttribute('aria-labelledby', 'sponsor-dialog-title');
  document.body.append(dialog);
  let opener;
  const node = (tag, text, cls) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (cls) element.className = cls;
    return element;
  };
  // Visible artwork bounds exclude outer canvas whitespace without changing source files.
  const logoBounds = {"tenlong.jpg":[1100,1100,0,0,1100,1100],"zonic.png":[1000,1000,208,241,796,722],"metaage.png":[1200,256,73,73,1125,186],"apmic.png":[1600,381,0,0,1600,381],"dell.jpg":[879,255,0,0,879,254],"ocf.png":[3634,1550,358,358,3275,1192],"mongodb.svg":[1102,278,0,0,1102,278],"adecco.png":[1600,391,0,0,1600,391],"google-developers.png":[1600,200,0,18,1598,195],"msi.png":[1600,898,278,277,1323,620],"sitcon.svg":[842,596,29,165,813,387],"wordpress.png":[2000,1080,206,205,1794,875],"coscup.webp":[1529,517,0,0,1529,517],"cntug-golang-1.png":[3496,1288,263,44,3267,1207],"cntug-golang-2.png":[600,400,37,124,556,275],"kotlin.png":[500,500,107,35,389,470]};
  function normalizedArtwork(logo) {
    const artwork = logo.cloneNode(true);
    for (const image of artwork.querySelectorAll('img')) {
      const bounds = logoBounds[image.getAttribute('src').split('/').pop()];
      if (!bounds) continue;
      const [width, height, left, top, right, bottom] = bounds;
      const visibleWidth = right - left, visibleHeight = bottom - top;
      const frame = node('span', '', 'partner-logo-frame');
      frame.style.aspectRatio = `${visibleWidth} / ${visibleHeight}`;
      frame.style.width = `min(100%, calc(var(--partner-logo-height, 100px) * ${visibleWidth / visibleHeight}))`;
      image.style.width = `${100 * width / visibleWidth}%`;
      image.style.left = `${-100 * left / visibleWidth}%`;
      image.style.top = `${-100 * top / visibleHeight}%`;
      image.replaceWith(frame); frame.append(image);
    }
    return artwork;
  }
  dialog.addEventListener('close', () => opener?.focus({preventScroll:true}));
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  Promise.all(['data/sponsors.json','data/community-partners.json'].map(path => fetch(`${path}?v=20261212-partners`).then(response => {
    if (!response.ok) throw new Error('Partner information unavailable');
    return response.json();
  }))).then(groups => {
    const sponsors = groups.flat();
    for (const sponsor of sponsors) {
      const item = section.querySelector(`.sponsor-${sponsor.key}`);
      if (!item) continue;
      const sourceLogo = item.querySelector('.sponsor-logo');
      const logo = normalizedArtwork(sourceLogo);
      sourceLogo.replaceWith(logo);
      const button = node('button', '', 'sponsor-details');
      button.type = 'button';
      button.setAttribute('aria-label', `查看${sponsor.name}介紹`);
      button.setAttribute('aria-haspopup', 'dialog');
      button.append(logo, node('span', '查看介紹', 'sponsor-details-label'));
      item.append(button);
      button.addEventListener('click', () => {
        opener = button;
        dialog.className = `sponsor-dialog sponsor-${sponsor.key}`;
        const close = node('button', '關閉', 'sponsor-dialog-close');
        close.type = 'button';
        close.addEventListener('click', () => dialog.close());
        const title = node('h2', sponsor.name);
        title.id = 'sponsor-dialog-title';
        const artwork = logo.cloneNode(true);
        const link = node('a', '前往官方網站 ↗︎', 'button');
        link.href = sponsor.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const links=node('div','','partner-dialog-links');links.append(link);
        for (const extra of sponsor.links || []) {
          const social=node('a',extra.label,'button');social.href=extra.url;social.target='_blank';social.rel='noopener noreferrer';links.append(social);
        }
        dialog.replaceChildren(close, artwork, title, node('p', sponsor.description, 'sponsor-description'), links);
        dialog.showModal();
        dialog.scrollTop = 0;
      });
    }
  }).catch(() => {
    // Keep the original logos visible if descriptions cannot be loaded.
  });
})();
