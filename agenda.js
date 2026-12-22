(() => {
  const section = document.querySelector('#program');
  const list = section.querySelector('.agenda-list');
  const buttons = [...section.querySelectorAll('[data-agenda-type]')];
  const room = section.querySelector('#agenda-room');
  const search = section.querySelector('#agenda-search');
  const result = section.querySelector('.agenda-result');
  const overview = section.querySelector('.agenda-overview');
  const viewButtons = [...section.querySelectorAll('[data-agenda-view]')];
  const dialog = section.querySelector('.agenda-dialog');
  let dialogOpener;
  dialog.addEventListener('close', () => {
    activeSession = null;
    const url = new URL(location.href);
    if (url.searchParams.has('session')) { url.searchParams.delete('session'); history.replaceState(null, '', url); }
    if (dialogOpener?.isConnected) dialogOpener.focus({preventScroll:true});
  });
  let sessions = [], eventFlow = [], type = 'all', view = matchMedia('(max-width:900px)').matches ? 'list' : 'overview';
  let activeSession = null;
  const roomOrder = (a, b) => Number(a.startsWith('普通')) - Number(b.startsWith('普通')) || parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]);
  const typeName = value => ({session:'技術議程',workshop:'工作坊',cloud:'Google Cloud 專場',activity:'大會流程'})[value];
  const typeOrder = {session:0, workshop:1, cloud:2, activity:3};
  const visibleFlow = () => type === 'all' && !search.value.trim() ? eventFlow : [];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function addText(parent, heading, text) {
    if (!text) return;
    parent.append(el('h4', '', heading), el('p', 'agenda-prose', text));
  }
  function hasContent(session) {
    const realText = text => Boolean(text && !/即將公布|將陸續公布|未提供|待確認/.test(text));
    return [session.description, session.outline, session.details].some(realText) ||
      session.speakers.some(speaker => realText(speaker.bio) || realText(speaker.tagline));
  }
  function captureNotice(session) {
    const policy = session.photography;
    return policy?.photo === '禁止' ? '禁止拍照及錄影' : policy?.video === '禁止' ? '禁止錄影' : '';
  }
  function captureIcon(session) {
    const label = captureNotice(session);
    const badge = el('span', 'agenda-capture');
    badge.setAttribute('role', 'img');
    badge.setAttribute('aria-label', label);
    badge.title = label;
    const paths = session.photography?.photo === '禁止'
      ? ['M14.5 4H9.5L8 7H4v13h20V7h-4l-1.5-3z', 'M18 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0']
      : ['M3 6h14v16H3z', 'm17 11 8-4v14l-8-4'];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 28 28');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of [...paths, 'M3 3 25 25']) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d); svg.append(path);
    }
    badge.append(svg);
    return badge;
  }
  function openSourceIcon() {
    const badge = el('span', 'agenda-open-source');
    badge.setAttribute('role', 'img');
    badge.setAttribute('aria-label', '提供開源專案，查看內容取得連結');
    badge.title = '開源專案';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M9 21a9.5 9.5 0 1 1 6 0l-2-6.2a3 3 0 1 0-2 0Z');
    svg.append(path); badge.append(svg); return badge;
  }
  function openSourceDetails(session) {
    const section = el('section', 'agenda-open-source-details');
    const heading = el('h4', 'agenda-open-source-heading');
    heading.append(openSourceIcon(), document.createTextNode('開源專案'));
    section.append(heading, el('p', 'agenda-prose', `授權方式：${session.openSource.license}`));
    const links = el('ul', 'agenda-project-links');
    for (const project of session.openSource.links) {
      const url = new URL(project.url);
      if (url.protocol !== 'https:') continue;
      const item = el('li');
      const link = el('a', '', project.label);
      link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
      item.append(link); links.append(item);
    }
    section.append(links); return section;
  }
  function slidesBadge() {
    const badge = el('span', 'agenda-slides-badge');
    badge.title = '已提供簡報，點選場次查看';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M3 3h18v13H3z M12 16v5 M7 21h10 M7 7h10 M7 11h6');
    svg.append(path); badge.append(svg, document.createTextNode('簡報')); return badge;
  }
  function sessionResources(session) {
    const section = el('section', 'agenda-resources');
    section.append(el('h4', '', '簡報與相關資源'));
    const links = el('div', 'agenda-resource-links');
    for (const resource of session.resources) {
      const url = new URL(resource.url);
      if (url.protocol !== 'https:') continue;
      const link = el('a', 'button', resource.label);
      link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `${resource.label}（另開分頁）`);
      links.append(link);
    }
    section.append(links); return section;
  }
  function sessionBody(session) {
    const body = el('div', 'agenda-card-body');
    if (captureNotice(session)) body.append(captureIcon(session));
    if (session.resources?.length) body.append(sessionResources(session));
    if (session.openSource?.links?.length) body.append(openSourceDetails(session));
    addText(body, session.id === 'opening' ? '開場介紹' : '議程摘要', session.description);
    if (session.outline && session.outline !== session.description) addText(body, '議程大綱', session.outline);
    if (session.details && session.details !== session.description && session.details !== session.outline) {
      const more = el('details', 'agenda-more');
      more.append(el('summary', '', '閱讀完整說明'));
      more.append(el('p', 'agenda-prose', session.details));
      body.append(more);
    }
    if (session.id === 'opening') body.append(el('h3', 'opening-guest-title', '開場嘉賓'));
    for (const speaker of session.speakers) {
      const bio = el('section', 'agenda-speaker');
      bio.append(el('h4', '', speaker.name));
      if (speaker.tagline) bio.append(el('p', 'agenda-tagline', speaker.tagline));
      if (speaker.bio) bio.append(el('p', 'agenda-prose', speaker.bio));
      body.append(bio);
    }
    return body;
  }
  function languageBadge(session) {
    if (!session.language) return null;
    const english = /English|英文|^en$/i.test(session.language);
    const badge = el('span', 'agenda-language-badge', english ? 'EN · 英文' : /中文|Chinese/i.test(session.language) ? '中文' : session.language);
    badge.lang = 'zh-Hant';
    return badge;
  }
  function sessionUrl(session) {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('session', session.id); url.hash = 'program';
    return url.href;
  }
  function calendarFile(session) {
    const escape = value => String(value || '').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
    const stamp = time => new Date(`2026-12-13T${time}:00+08:00`).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GDG Taipei//DevFest 2026//ZH','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:devfest-2026-${session.id}@devfest-taipei.gdg.tw`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`,`DTSTART:${stamp(session.start)}`,`DTEND:${stamp(session.end)}`,`SUMMARY:${escape(session.title)}`,`LOCATION:${escape('國立臺灣大學 ' + session.room)}`,`DESCRIPTION:${escape(session.speakers.map(s=>s.name).join('、')+'\n'+(session.description || '')+'\n'+sessionUrl(session))}`,`URL:${sessionUrl(session)}`,'END:VEVENT','END:VCALENDAR'];
    // RFC 5545 folds lines at 75 UTF-8 octets, without splitting a character.
    const encoder = new TextEncoder();
    return lines.map(line => { let output='', part='', bytes=0; for (const char of line) { const size=encoder.encode(char).length; if (bytes+size>75) { output+=part+'\r\n';part=' ';bytes=1; }part+=char;bytes+=size; }return output+part; }).join('\r\n')+'\r\n';
  }
  function sessionActions(session) {
    const panel=el('div','agenda-session-actions');
    const actions=el('div','session-action-buttons');
    const status=el('p','session-action-status');status.setAttribute('role','status');
    const share=el('button','button session-share','分享場次');share.type='button';
    share.addEventListener('click',async()=>{
      const url=sessionUrl(session);
      try {
        if(navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({title:session.title,url});
        else { await navigator.clipboard.writeText(url);status.textContent='場次連結已複製。'; }
      } catch(error) {
        if(error.name==='AbortError')return;
        status.replaceChildren(document.createTextNode('複製這個場次連結：'));
        const input=el('input','session-share-url');input.type='text';input.readOnly=true;input.value=url;input.setAttribute('aria-label','場次連結');status.append(input);input.focus();input.select();
      }
    });
    const calendar=el('button','button session-calendar','加入行事曆');calendar.type='button';
    calendar.addEventListener('click',()=>{
      const url=URL.createObjectURL(new Blob([calendarFile(session)],{type:'text/calendar;charset=utf-8'}));
      const link=el('a');link.href=url;link.download=`devfest-2026-${session.id}.ics`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
      status.textContent='已下載行事曆檔案，開啟後即可加入。時間為臺北時間。';
    });
    actions.append(share,calendar);panel.append(actions,status);return panel;
  }
  function card(session) {
    const article = el('article', `agenda-card ${session.type}`);
    article.id = `session-${session.id}`;
    const header = el('div', 'agenda-card-header');
    const meta = el('div', 'agenda-card-meta');
    const kind = {session:'Session',workshop:'Workshop',cloud:'Google Cloud 專場',activity:'大會流程'}[session.type];
    meta.append(el('span', 'agenda-kind', kind), el('span', 'agenda-room', session.room));
    const language = languageBadge(session); if (language) meta.append(language);
    meta.append(el('span', 'agenda-duration', `${session.start}–${session.end}`));
    header.append(meta);
    header.append(el('h3', '', session.title));
    if (captureNotice(session)) header.append(captureIcon(session));
    if (session.openSource?.links?.length) header.append(openSourceIcon());
    if (session.resources?.length) header.append(slidesBadge());
    const foot = el('div', 'agenda-card-foot');
    foot.append(el('p', 'agenda-names', session.speakers.map(s => s.name).join('、') || (session.type === 'cloud' ? '講師即將公布' : '')));
    if (hasContent(session)) {
      const button = el('button', 'agenda-open', '查看內容');
      button.type = 'button';
      button.setAttribute('aria-label', `查看內容：${session.title}`);
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', 'agenda-details-dialog');
      button.addEventListener('click', () => showSession(session));
      foot.append(button);
    }
    header.append(foot);article.append(header);
    return article;
  }
  function showSession(session, updateUrl = true) {
    if (!hasContent(session)) return;
    activeSession = session;
    dialogOpener = document.activeElement;
    if (updateUrl) history.replaceState(null, '', sessionUrl(session));
    const close = el('button', 'agenda-dialog-close', '關閉');
    close.type = 'button';
    close.addEventListener('click', () => dialog.close());
    const heading = el('h2', '', session.title);
    heading.id = 'agenda-dialog-title';
    const meta = el('p', 'agenda-dialog-meta', `12 月 13 日 ${session.start}–${session.end} · ${session.room} · ${typeName(session.type)}`);
    const body = sessionBody(session);
    const language = languageBadge(session);
    if (language) meta.append(document.createTextNode(' · '), language);
    dialog.replaceChildren(close, heading, meta, sessionActions(session), body);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  dialog.addEventListener('click', event => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });
  function renderOverview(visible) {
    overview.replaceChildren();
    const base = search.value.trim() ? visible : sessions.filter(s => (type === 'all' || s.type === type) && (!room.value || s.room === room.value));
    const rooms = [...new Set(base.map(s => s.room))].sort(roomOrder);
    const activities = visibleFlow();
    if (!base.length && !activities.length) {
      overview.append(el('p', 'agenda-empty', '沒有符合的場次，試試其他教室或關鍵字。'));
      return;
    }
    const times = [...new Set([...base, ...activities].map(s => s.start))].sort();
    const pending = times.map(start => rooms.map(r => !activities.some(a => a.start === start) &&
      !visible.some(s => s.room === r && s.start <= start && s.end > start)));
    const merged = times.map(() => rooms.map(() => false));
    const table = el('table', 'agenda-table');
    table.style.minWidth = rooms.length > 2 ? `${80 + rooms.length * 128}px` : '0';
    const caption = el('caption', '', '2026 年 12 月 13 日全天議程，時間皆為臺北時間');
    table.append(caption);
    const head = el('thead'), headers = el('tr');
    const timeHeader = el('th', 'agenda-table-time', '時間');
    timeHeader.scope = 'col'; headers.append(timeHeader);
    rooms.forEach(r => { const th = el('th', '', r); th.scope = 'col'; headers.append(th); });
    head.append(headers); table.append(head);
    const body = el('tbody');
    times.forEach((start, index) => {
      const row = el('tr');
      const time = el('th', 'agenda-table-time');
      time.scope = 'row';
      const activity = activities.find(s => s.start === start);
      const end = activity ? activity.end : index === times.length - 1 ? base.map(s => s.end).sort().at(-1) : base.filter(s => s.start === start).map(s => s.end).sort()[0];
      time.append(el('strong', '', start), el('span', '', end));
      row.append(time);
      if (activity) {
        row.className = 'agenda-flow-row';
        const cell = el('td', 'agenda-flow-cell');
        cell.colSpan = Math.max(rooms.length, 1);
        const button = el(hasContent(activity) ? 'button' : 'div', 'agenda-flow-button');
        if (hasContent(activity)) {
          button.type = 'button';
          button.setAttribute('aria-haspopup', 'dialog');
          button.addEventListener('click', () => showSession(activity));
        }
        button.append(el('strong', '', activity.title), el('span', '', activity.room));
        if (hasContent(activity)) button.append(el('span', 'agenda-flow-pending', '查看內容'));
        else if (activity.id === 'panel') button.append(el('span', 'agenda-flow-pending', '詳細內容即將公布'));
        cell.append(button); row.append(cell); body.append(row);
        return;
      }
      rooms.forEach((r, column) => {
        if (merged[index][column]) return;
        if (visible.some(s => s.room === r && s.start < start && s.end > start)) return;
        const cell = el('td');
        const session = visible.find(s => s.room === r && s.start === start);
        if (session) {
          cell.rowSpan = times.filter(t => t >= start && t < session.end).length;
          const interactive = hasContent(session);
          const button = el(interactive ? 'button' : 'div', `agenda-cell ${session.type}`);
          if (interactive) { button.type = 'button'; button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-controls', 'agenda-details-dialog'); }
          button.title = session.title;
          button.setAttribute('aria-label', `${session.start}–${session.end} ${r} ${session.title}，${session.speakers.map(s => s.name).join('、')}`);
          const language = languageBadge(session); if (language) button.append(language);
          if (session.end !== end) button.append(el('span', 'agenda-cell-time', `${session.start}–${session.end}`));
          button.append(el('strong', 'agenda-cell-title', session.title), el('span', 'agenda-cell-speaker', session.speakers.map(s => s.name).join('、') || (session.type === 'cloud' ? '講師即將公布' : '')));
          if (captureNotice(session)) button.querySelector('.agenda-cell-title').after(captureIcon(session));
          if (session.openSource?.links?.length) button.append(openSourceIcon());
          if (session.resources?.length) button.append(slidesBadge());
          if (interactive) button.addEventListener('click', () => showSession(session));
          cell.append(button);
        } else {
          let width = 1, height = 1;
          while (column + width < rooms.length && pending[index][column + width] && !merged[index][column + width]) width++;
          while (index + height < times.length && Array.from({length:width}, (_, i) => column + i).every(c => pending[index + height][c] && !merged[index + height][c])) height++;
          for (let y = index; y < index + height; y++) for (let x = column; x < column + width; x++) merged[y][x] = true;
          cell.colSpan = width; cell.rowSpan = height;
          cell.className = 'agenda-pending-cell';
          cell.setAttribute('aria-label', `${rooms.slice(column, column + width).join('、')} ${start} 起尚無已公布場次`);
        }
        row.append(cell);
      });
      body.append(row);
    });
    table.append(body); overview.append(table);
  }
  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const visible = sessions.filter(s => (type === 'all' || s.type === type) && (!room.value || s.room === room.value) &&
      (!query || [s.title, s.description, s.tags, ...s.speakers.map(p => p.name)].join(' ').toLocaleLowerCase().includes(query)));
    list.replaceChildren();
    const groups = new Map();
    for (const session of [...visible, ...visibleFlow()].sort((a, b) => a.start.localeCompare(b.start) || typeOrder[a.type] - typeOrder[b.type] || roomOrder(a.room, b.room))) {
      if (!groups.has(session.start)) groups.set(session.start, []);
      groups.get(session.start).push(session);
    }
    for (const [start, group] of groups) {
      const block = el('section', 'agenda-slot');
      block.setAttribute('aria-label', `${start} 場次`);
      const time = el('div', 'agenda-time');
      time.append(el('h3', '', start), el('span', '', '12 月 13 日'));
      const cards = el('div', 'agenda-cards');
      group.forEach(s => cards.append(card(s)));
      block.append(time, cards);
      list.append(block);
    }
    const talks = visible.filter(s => s.type !== 'cloud').length;
    const tracks = visible.length - talks;
    result.textContent = type === 'all' ? `全天流程・${talks} 場議程${tracks ? `・${tracks} 個 Google Cloud 專場` : ''}` : `顯示 ${visible.length} ${type === 'cloud' ? '個' : '場'}${typeName(type)}`;
    if (!visible.length) list.append(el('p', 'agenda-empty', '沒有符合的場次，試試其他教室或關鍵字。'));
    viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.agendaView === view)));
    overview.hidden = view !== 'overview';
    list.hidden = view !== 'list';
    section.querySelector('.agenda-scroll-hint').hidden = view !== 'overview';
    if (view === 'overview') renderOverview(visible);
  }
  viewButtons.forEach(button => button.addEventListener('click', () => {
    view = button.dataset.agendaView;
    viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    render();
  }));
  for (const button of buttons) button.addEventListener('click', () => {
    type = button.dataset.agendaType;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    room.value = '';
    render();
  });
  room.addEventListener('change', render);
  let searchFrame = 0;
  search.addEventListener('input', () => { cancelAnimationFrame(searchFrame); searchFrame = requestAnimationFrame(render); });
  Promise.all(['data/agenda.json', 'data/event-flow.json'].map(path => fetch(`${path}?v=slides-resources-v3`).then(response => {
    if (!response.ok) throw new Error('Agenda unavailable');
    return response.json();
  }))).then(([data, flow]) => {
    sessions = data; eventFlow = flow;
    for (const value of [...new Set(sessions.map(s => s.room))].sort(roomOrder)) {
      const option = el('option', '', value); option.value = value; room.append(option);
    }
    render();
    const requested = new URL(location.href).searchParams.get('session');
    const selected = [...sessions,...eventFlow].find(s => s.id === requested);
    if(selected && hasContent(selected)) showSession(selected,false);
  }).catch(() => {
    result.textContent = '';
    list.replaceChildren(el('p', 'agenda-empty', '議程暫時無法載入，請重新整理頁面。'));
  });
})();
