(() => {
  const groups = ['總召組', '議程組 - Session', '議程組 - Workshop', '場務組', '行銷組', '公關組', '紀錄組'];
  const colors = [ ['#d3e3fd','#4285f4'], ['#ccf6c5','#34a853'], ['#ffe7a5','#b57700'], ['#fbe4e2','#d8493c'], ['#d3e3fd','#4285f4'], ['#ccf6c5','#34a853'], ['#ffe7a5','#b57700'] ];
  const output = document.querySelector('#staff-results');
  const status = document.querySelector('#staff-status');
  const dialog = document.querySelector('.staff-dialog');
  let members = [], opener;
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  function tint(node, group) {
    const color = colors[groups.indexOf(group)] || colors[0];
    node.style.setProperty('--group-paper', color[0]);
    node.style.setProperty('--group-accent', color[1]);
  }
  function portrait(member) {
    const box = el('div', 'staff-portrait');
    box.setAttribute('aria-hidden', 'true');
    tint(box, member.group);
    const name = member.name.replace(/\s/g, '');
    const initials = /^[A-Za-z]/.test(name) ? name.slice(0,2).toUpperCase() : [...name].slice(0,2).join('');
    box.append(el('span', 'staff-initials', initials));
    if (member.avatar) {
      const img = document.createElement('img');
      img.src = member.avatar; img.alt = ''; img.width = 480; img.height = 480;
      img.loading = 'lazy'; img.decoding = 'async';
      img.addEventListener('error', () => img.remove(), {once:true});
      box.append(img);
    }
    return box;
  }
  function showMember(member, button) {
    opener = button;
    const close = el('button', 'staff-dialog-close', '關閉');
    close.type = 'button'; close.addEventListener('click', () => dialog.close());
    const title = el('h2', '', member.name); title.id = 'staff-dialog-title';
    dialog.replaceChildren(close, portrait(member), title, el('p','staff-dialog-group',[member.group,member.role,member.groupRole].filter(Boolean).join(' · ')),el('p','staff-dialog-bio',member.bio));
    dialog.showModal(); dialog.scrollTop = 0;
  }
  function card(member) {
    const article = el('article','staff-card');
    const seed = [...member.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    article.dataset.sticker = String(seed % 4);
    article.style.setProperty('--sticker-angle', `${[-2, 1.5, -1, 2][seed % 4]}deg`);
    article.append(portrait(member));
    const mark = document.createElement('img');
    mark.className = 'staff-brand-sticker';
    mark.src = `../assets/${['braces','hash','starcross','slashes'][seed % 4]}.png`;
    mark.alt = ''; mark.width = 48; mark.height = 48;
    mark.loading = 'lazy'; mark.setAttribute('aria-hidden','true');
    article.append(mark);
    if (member.role || member.groupRole) article.append(el('span','staff-role',[member.role,member.groupRole].filter(Boolean).join(' · ')));
    article.append(el('h3','',member.name));
    if (member.bio) {
      article.classList.add('staff-card-interactive');
      const button = el('button','staff-profile-trigger');
      button.type='button';
      button.setAttribute('aria-label',`查看${member.name}的介紹`);
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls','staff-dialog');
      button.addEventListener('click',()=>showMember(member,button));
      while(article.firstChild) button.append(article.firstChild);
      article.append(button);
    }
    return article;
  }
  function render() {
    const fragment=document.createDocumentFragment();
    const balanceColor = item => item;
    for (const group of groups) {
      const rows=members.filter(m=>m.group===group);if(!rows.length)continue;
      const section=el('section','staff-section');tint(section,group);
      const heading=el('h2','staff-section-title',group);heading.append(el('span','',`${rows.length} 位`));section.append(heading);
      const grid=el('div','staff-grid');
      if(group==='總召組')grid.classList.add('staff-organizing-grid');
      const workshopFirst=['Paul','Gobby','ANYA','Joyce'];
      const priority=m=>{
        if(group==='議程組 - Workshop'){
          const index=workshopFirst.indexOf(m.name);
          if(index!==-1)return index;
          return m.groupRole?4:5;
        }
        return m.name==='Fngi'?0:m.name==='Cloudia'?1:m.name==='Kevin'?2:m.groupRole?3:4;
      };
      rows.sort((a,b)=>priority(a)-priority(b)).forEach(member=>{
        const item=card(member);
        if(member.role){item.classList.add('staff-leader');if(member.role==='總召')item.classList.add('staff-director');}
        grid.append(balanceColor(item));
      });
      section.append(grid);
      fragment.append(section);
    }
    output.replaceChildren(fragment);
    let paletteRound = 0;
    function mixPalette() {
      const patterns = [[0,2,1,3],[2,3,0,1],[1,0,3,2],[3,1,2,0],[1,3,0,2],[0,1,2,3]];
      let rowIndex = 0;
      let lastColor = -1;
      const counts = [0,0,0,0];
      output.querySelectorAll('.staff-lead-grid,.staff-grid').forEach(grid => {
        const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        const cards = [...grid.children];
        for (let start = 0; start < cards.length; start += columns) {
          const pattern = [...patterns[(rowIndex++ + paletteRound) % patterns.length]];
          if (pattern[0] === lastColor) pattern.reverse();
          cards.slice(start,start + columns).forEach((item,index) => {
            const preference = pattern.map(value => (value + paletteRound) % 4);
            const candidates = preference.filter(color => color !== lastColor);
            const color = candidates.reduce((best,value) => counts[value] < counts[best] ? value : best, candidates[0]);
            counts[color]++;
            item.dataset.sticker = String(color);
            lastColor = color;
            item.style.setProperty('--sticker-angle', `${[-2,1.5,-1,2][(start + index + paletteRound) % 4]}deg`);
          });
        }
      });
    }
    mixPalette();
    for (const query of ['(max-width:650px)','(max-width:768px)','(max-width:1100px)','(min-width:1600px)']) {
      matchMedia(query).addEventListener('change',mixPalette);
    }
    if (!document.querySelector('.staff-remix')) {
      const remix = el('button','staff-remix','換個心情');
      remix.type = 'button';
      remix.setAttribute('aria-label','更換籌備團隊貼紙的配色與角度');
      remix.addEventListener('click', () => { paletteRound++; mixPalette(); });
      status.before(remix);
    }
    status.textContent=`${members.length} 位夥伴，一起讓活動發生。`;
  }
  dialog.addEventListener('close',()=>opener?.isConnected&&opener.focus({preventScroll:true}));
  dialog.addEventListener('click',event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();});
  fetch('../data/staff.json?v=20261211-recording-team').then(response=>{if(!response.ok)throw new Error('Staff unavailable');return response.json();}).then(data=>{
    members=data;
    document.querySelector('#staff-total').textContent=members.length;
    document.querySelector('#staff-group-total').textContent=groups.filter(g=>members.some(m=>m.group===g)).length;
    render();
  }).catch(()=>{status.textContent='籌備團隊資料暫時無法載入，請重新整理頁面。';});
  const menu=document.querySelector('.menu'),nav=document.querySelector('header nav');
  function setMenu(open,focus=false){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'關閉選單':'開啟選單');menu.textContent=open?'×':'☰';if(focus)menu.focus({preventScroll:true});}
  menu.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
  nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
  document.addEventListener('click',e=>{if(!e.target.closest('header'))setMenu(false);});
  document.addEventListener('keydown',e=>{if(!nav.classList.contains('open'))return;if(e.key==='Escape'){setMenu(false,true);return;}if(e.key!=='Tab')return;const links=[...nav.querySelectorAll('a')].filter(a=>a.getClientRects().length);if(document.activeElement===menu){e.preventDefault();(e.shiftKey?links.at(-1):links[0]).focus();}else if(e.shiftKey&&document.activeElement===links[0]||!e.shiftKey&&document.activeElement===links.at(-1)){e.preventDefault();menu.focus();}});
  matchMedia('(max-width:900px)').addEventListener('change',()=>setMenu(false));
})();
