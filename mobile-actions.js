(() => {
  const staffPage = document.body.classList.contains('staff-page');
  const root = staffPage ? '../' : './';
  const registration = document.querySelector('a[href*="gdg.community.dev/events/details/"]')?.href;
  if (!registration) return;
  const bar = document.createElement('nav');
  bar.className = 'mobile-actions'; bar.setAttribute('aria-label','活動快捷入口');
  const primary = document.createElement('a'), secondary = document.createElement('a');
  primary.className = 'button mobile-action-primary'; secondary.className = 'button';
  const update = () => {
    const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    if (today >= '2026-12-13') {
      primary.href = `${root}#program`; primary.textContent = '看議程'; primary.removeAttribute('target');primary.removeAttribute('rel');
      secondary.href = `${root}#visit`; secondary.textContent = '交通與場地';
    } else {
      primary.href = registration; primary.textContent = '立即報名'; primary.target = '_blank';primary.rel='noopener noreferrer';
      secondary.href = `${root}#program`; secondary.textContent = '看議程';
    }
  };
  update();document.addEventListener('visibilitychange',update);
  bar.append(primary,secondary);document.body.append(bar);
})();
