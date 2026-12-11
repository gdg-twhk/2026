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
  dialog.addEventListener('close', () => opener?.focus({preventScroll:true}));
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  Promise.all(['data/sponsors.json','data/community-partners.json'].map(path => fetch(`${path}?v=20261211-community`).then(response => {
    if (!response.ok) throw new Error('Partner information unavailable');
    return response.json();
  }))).then(groups => {
    const sponsors = groups.flat();
    for (const sponsor of sponsors) {
      const item = section.querySelector(`.sponsor-${sponsor.key}`);
      if (!item) continue;
      const logo = item.querySelector('.sponsor-logo');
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
