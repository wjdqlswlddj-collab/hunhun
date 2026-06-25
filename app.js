(() => {
  const PRICE = 800;
  const INITIAL_MONEY = 50000;
  const STORAGE_KEY = 'kurapika-kuji-state-v1';
  const ranks = ['A','B','C','D','E','F','G','H','I','J'];
  const rankConfig = {
    A:{total:1, name:'심판의 사슬 프리미엄 피규어', type:'fixed', rarity:'최상위 한정상'},
    B:{total:2, name:'붉은 눈 디오라마 스탠드', type:'fixed', rarity:'상위 피규어상'},
    C:{total:2, name:'저지먼트 체인 아트 보드', type:'fixed', rarity:'스페셜 보드상'},
    D:{total:2, name:'쿠르타족 체인 액세서리', type:'fixed', rarity:'컬렉션 소품상'},
    E:{total:2, name:'다우징 체인 키링', type:'fixed', rarity:'캐릭터 굿즈상'},
    F:{total:2, name:'홀리 체인 클리어 포스터', type:'fixed', rarity:'포스터 세트상'},
    G:{total:2, name:'엠퍼러 타임 러버 스트랩', type:'fixed', rarity:'스트랩 컬렉션상'},
    H:{total:15, name:'미니 아크릴 컬렉션', type:'random', rarity:'랜덤 8종'},
    I:{total:21, name:'미니 렌티큘러 카드', type:'random', rarity:'랜덤 10종'},
    J:{total:31, name:'스티커 세트', type:'random', rarity:'랜덤 12종'}
  };
  const randomPrizes = {
    H:['헌터시험 크라피카','붉은 눈 발현','체인 제일','다우징 체인','노스트라드 보디가드','요크신 결의','검은 정장','엠퍼러 타임'],
    I:['곤 동료 카드','키르아 동료 카드','레오리오 동료 카드','히소카 대치 카드','우보긴전 카드','클로로 추적 카드','붉은 눈 카드','사슬 능력 카드','요크신 야경 카드','쿠르타 문양 카드'],
    J:['심판의 사슬 스티커','붉은 눈 스티커','체인 제일 스티커','홀리 체인 스티커','다우징 체인 스티커','엠퍼러 타임 스티커','쿠르타 문양 스티커','헌터 라이선스 스티커','요크신 스티커','정장 크라피카 스티커','동료 실루엣 스티커','사슬 패턴 스티커']
  };
  const rankPower = {A:6,B:5,C:5,D:5,E:4,F:4,G:4,H:2,I:1,J:0};
  let state = loadState();
  let sceneQueue = [];
  let currentReveal = null;
  let drag = null;

  function buildTickets(){
    const tickets = [];
    ranks.forEach(rank => {
      for(let i=1;i<=rankConfig[rank].total;i++){
        tickets.push({ id:`${rank}-${i}`, rank, no:i, drawn:false, revealed:false, exchanged:false, prize:null, variant:null, drawnAt:null });
      }
    });
    return shuffle(tickets);
  }
  function defaultState(){
    return { money: INITIAL_MONEY, tickets: buildTickets(), logs: [], inventory: [], player:{name:'플레이어01', level:25, exp:62}, lastRecentId:null };
  }
  function loadState(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const count = parsed?.tickets?.length || 0;
      if(count !== 80) return defaultState();
      return parsed;
    }catch(e){ return defaultState(); }
  }
  function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  function shuffle(arr){
    const copy = [...arr];
    for(let i=copy.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function money(v){ return Number(v).toLocaleString('ko-KR'); }
  function remain(){ return state.tickets.filter(t=>!t.drawn).length; }
  function drawnTickets(){ return state.tickets.filter(t=>t.drawn); }
  function ownedTickets(){ return state.tickets.filter(t=>t.revealed && !t.exchanged); }
  function rankStats(rank){
    const all = state.tickets.filter(t=>t.rank===rank);
    const drawn = all.filter(t=>t.drawn).length;
    return { total: all.length, drawn, left: all.length-drawn };
  }
  function prizeName(ticket){
    const cfg = rankConfig[ticket.rank];
    return cfg.type === 'fixed' ? cfg.name : `${cfg.name} 교환권`;
  }
  function nowTime(){ return new Date().toLocaleTimeString('ko-KR',{hour12:false}); }
  function app(){ return document.getElementById('app'); }

  function render(){
    app().innerHTML = `
      <div class="kuji-app">
        <div class="topbar">
          <section class="brand">
            <div class="logo-row">
              <div class="emblem"><span>鏈</span></div>
              <div class="title-block">
                <h1>크라피카 쿠지</h1>
                <p>심판의 사슬 · 붉은 눈의 계약</p>
              </div>
            </div>
          </section>
          <section class="wallet">
            <div class="wallet-box"><div class="wallet-label">● 소지 금액</div><div class="wallet-value">${money(state.money)}<small>제니</small></div></div>
            <div class="wallet-box"><div class="wallet-label">● 쿠지 금액</div><div class="wallet-value">1장 ${money(PRICE)}<small>제니</small></div></div>
          </section>
          <section class="quick">
            <button class="quick-card" data-open="inventory"><b>보관함</b><span>획득 상품</span></button>
            <button class="quick-card" data-open="help"><b>규칙</b><span>확률 정보</span></button>
          </section>
        </div>
        <div class="layout">
          ${leftHero()}
          ${board()}
          ${sidePanel()}
        </div>
        <div class="bottom-actions">
          <button class="action-btn" data-draw="1" ${remain()<1 || state.money<PRICE?'disabled':''}>🎟 1번 뽑기<span>${money(PRICE)} 제니</span></button>
          <button class="action-btn" data-draw="10" ${remain()<1 || state.money<PRICE?'disabled':''}><i class="discount">연속 개봉</i>🎟 10번 뽑기<span>${money(PRICE*10)} 제니</span></button>
          <button class="action-btn blue" data-open="exchange">↻ 교환하기<span>등급별 상품 교환</span></button>
        </div>
        <div id="modal" class="modal hidden"></div>
        <div id="scene" class="scene hidden"></div>
        <div id="toast" class="toast" style="display:none"></div>
      </div>
    `;
    bindMain();
  }

  function leftHero(){
    return `
      <aside class="left-hero">
        <div class="hero-art">
          <div class="chain"></div><div class="chain two"></div>
          <div class="hero-caption">사슬은 맹세를 잇고, 붉은 눈은 진실을 꿰뚫는다</div>
          <div class="character" aria-label="크라피카 스타일 실루엣">
            <div class="hair"></div><div class="face"></div><div class="eye l"></div><div class="eye r"></div><div class="collar"></div><div class="body"></div><div class="hand"></div>
          </div>
        </div>
        <div class="kuji-box"><div class="hole"></div><div class="box-title">크라피카 쿠지</div><div class="box-price">1회 ${money(PRICE)} 제니</div></div>
        <div class="left-stats">
          <div class="stat-line"><span>남은 쿠지 수</span><b>${remain()} / 80</b></div>
          <div class="stat-line"><span>보유 교환권</span><b>${ownedTickets().length}장</b></div>
          <div class="stat-line"><span>교환 완료</span><b>${state.inventory.length}개</b></div>
          <div class="warn">반드시 교환권을 가지고 돌아가야 함. 구매 매장이 아닌 곳에서는 상품 교환이 불가하다는 콘셉트로 구성됨</div>
        </div>
      </aside>
    `;
  }
  function board(){
    return `
      <main class="board">
        <div class="board-head"><h2>쿠지 현황판</h2><div class="live-dot">실시간으로 남은 수량 갱신</div></div>
        <div class="prize-list">
          ${ranks.slice(0,7).map(rank => prizeRow(rank)).join('')}
          ${['H','I','J'].map(rank => longPrizeRow(rank)).join('')}
        </div>
      </main>
    `;
  }
  function prizeRow(rank){
    const cfg = rankConfig[rank], s = rankStats(rank);
    return `
      <div class="prize-row">
        <div class="rank-badge rank-${rank}">${rank}<small>상</small></div>
        <div class="image-slot"><div class="silhouette"></div><span>상품 이미지 준비중</span></div>
        <div class="prize-name"><b>${cfg.name}</b><span>${cfg.rarity} · 교환권 개봉 후 상품 교환</span></div>
        <div class="stock"><span>총 <strong>${s.total}</strong>개</span><span>남은 <strong class="${s.left===0?'danger':''}">${s.left}</strong>개</span></div>
      </div>`;
  }
  function longPrizeRow(rank){
    const cfg = rankConfig[rank], s = rankStats(rank);
    const all = state.tickets.filter(t=>t.rank===rank).sort((a,b)=>a.no-b.no);
    return `
      <div class="prize-row long-row">
        <div class="rank-badge rank-${rank}">${rank}<small>상</small></div>
        <div class="prize-name"><b>${cfg.name}</b><span>${cfg.rarity} · 교환 시 하위 상품 랜덤 확정</span></div>
        <div class="ticket-strip">${all.map(t=>`<div class="mini-ticket ${t.drawn?'drawn':''} ${state.lastRecentId===t.id?'recent':''}">${t.drawn?'':rank}</div>`).join('')}</div>
        <div class="stock"><span>총 <strong>${s.total}</strong>개</span><span>남은 <strong class="${s.left===0?'danger':''}">${s.left}</strong>개</span></div>
      </div>`;
  }
  function sidePanel(){
    const logs = state.logs.slice(0,10);
    return `
      <aside class="side">
        <section class="side-card"><div class="side-title">실시간 추첨 기록</div><div class="log-list">
          ${logs.length ? logs.map(log=>`<div class="log-item"><span>${log.time}</span><b>${log.player}</b><span class="chip rank-${log.rank}">${log.rank}상</span></div>`).join('') : `<div class="empty">아직 뽑힌 쿠지가 없음</div>`}
        </div></section>
        <section class="side-card"><div class="side-title">내 쿠지 보관함</div><div class="owned-summary">
          <div class="owned-line"><span>미교환 교환권</span><b>${ownedTickets().length}장</b></div>
          <div class="owned-line"><span>획득 상품</span><b>${state.inventory.length}개</b></div>
          <div class="tool-buttons"><button class="tool-btn" data-open="inventory"><b>상품 목록</b>상세 내용 확인</button><button class="tool-btn" data-reset><b>리셋</b>80장 재입고</button></div>
        </div></section>
      </aside>`;
  }
  function bindMain(){
    document.querySelectorAll('[data-draw]').forEach(btn=>btn.addEventListener('click',()=>startDraw(Number(btn.dataset.draw))));
    document.querySelectorAll('[data-open]').forEach(btn=>btn.addEventListener('click',()=>openModal(btn.dataset.open)));
    const reset = document.querySelector('[data-reset]');
    if(reset) reset.addEventListener('click', resetGame);
  }
  function startDraw(wantCount){
    const available = remain();
    const count = Math.min(wantCount, available);
    if(count<=0) return toast('남은 쿠지가 없음');
    const cost = PRICE * count;
    if(state.money < cost) return toast('소지 금액이 부족함');
    state.money -= cost;
    const remaining = state.tickets.filter(t=>!t.drawn);
    const selected = [];
    for(let i=0;i<count;i++){
      const index = Math.floor(Math.random()*remaining.length);
      selected.push(remaining.splice(index,1)[0]);
    }
    sceneQueue = selected;
    save();
    render();
    runNextDraw();
  }
  function runNextDraw(){
    if(!sceneQueue.length){ closeScene(); render(); return; }
    currentReveal = sceneQueue.shift();
    showBoxScene(currentReveal);
    setTimeout(()=>showRevealScene(currentReveal), 1100);
  }
  function showBoxScene(ticket){
    const scene = document.getElementById('scene');
    scene.className='scene';
    scene.innerHTML = `<div class="draw-stage"><div class="stage-box"><div class="kuji-box"><div class="hole"></div><div class="box-title">쿠지 박스</div><div class="box-price">개봉 대기</div></div><div class="flying-ticket">?</div></div><div class="draw-text">종이 상자에서 쿠지를 뽑는 중<small>${sceneQueue.length+1}장 중 다음 교환권을 준비하고 있음</small></div></div>`;
  }
  function showRevealScene(ticket){
    const scene = document.getElementById('scene');
    const cfg = rankConfig[ticket.rank];
    scene.className='scene';
    scene.innerHTML = `
      <div class="reveal-card">
        <div class="effect-bg effect-${ticket.rank}"></div>
        <div class="reveal-content">
          <div class="reveal-title"><h2>쿠지 개봉</h2><p>종이를 오른쪽으로 드래그해 드드득 개봉하세요</p></div>
          <div id="tearTicket" class="tear-ticket" role="button" aria-label="쿠지 종이 개봉">
            <div class="ticket-back"><div class="result-rank rank-${ticket.rank}">${ticket.rank}</div><div class="result-info"><b>${ticket.rank}상</b><span>${prizeName(ticket)}</span></div></div>
            <div id="ticketCover" class="ticket-cover"><div class="cover-rank">?</div><div class="cover-text">점포용 교환권</div><div id="tearEdge" class="tear-edge"></div></div>
          </div>
          <div class="open-progress"><i id="openBar"></i></div>
          <div class="drag-hint" id="dragHint">마우스 또는 손가락으로 종이를 찢듯이 밀기</div>
          <div class="result-actions" id="resultActions"><button class="next-btn" id="nextReveal">다음 쿠지</button><button class="home-btn" id="goHome">현황판으로</button></div>
        </div>
      </div>`;
    bindReveal(ticket);
  }
  function bindReveal(ticket){
    const node = document.getElementById('tearTicket');
    const cover = document.getElementById('ticketCover');
    const edge = document.getElementById('tearEdge');
    const bar = document.getElementById('openBar');
    const hint = document.getElementById('dragHint');
    let progress = 0;
    const apply = () => {
      const w = Math.max(0, 100-progress);
      cover.style.clipPath = `polygon(${progress}% 0,96% 0,100% 18%,96% 36%,100% 54%,96% 72%,100% 100%,${progress}% 100%,${Math.max(0,progress-4)}% 82%,${progress}% 64%,${Math.max(0,progress-4)}% 46%,${progress}% 28%,${Math.max(0,progress-4)}% 10%)`;
      cover.style.transform = `translateX(${progress*.35}px) rotate(${progress*.025}deg)`;
      edge.style.left = `calc(${progress}% - 9px)`;
      edge.style.display = progress>=96?'none':'block';
      bar.style.width = `${progress}%`;
      if(progress>5) hint.textContent = '드드득… 계속 드래그하면 교환권이 완전히 열림';
      if(progress>=100) finishReveal(ticket);
    };
    const moveTo = clientX => {
      const rect = node.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      progress = Math.max(progress, Math.round((x/rect.width)*108));
      if(progress>100) progress=100;
      apply();
    };
    node.addEventListener('pointerdown', e=>{ drag={id:e.pointerId}; node.setPointerCapture(e.pointerId); moveTo(e.clientX); });
    node.addEventListener('pointermove', e=>{ if(drag && drag.id===e.pointerId) moveTo(e.clientX); });
    node.addEventListener('pointerup', e=>{ drag=null; if(progress<100 && progress>86){progress=100;apply();} });
    node.addEventListener('pointercancel',()=>drag=null);
  }
  function finishReveal(ticket){
    if(ticket.revealed) return;
    ticket.drawn = true;
    ticket.revealed = true;
    ticket.drawnAt = Date.now();
    state.lastRecentId = ticket.id;
    state.logs.unshift({time:nowTime(), player:state.player.name, rank:ticket.rank, prize:prizeName(ticket)});
    if(state.logs.length>60) state.logs.length=60;
    save();
    if(rankPower[ticket.rank]>=4) confetti(rankPower[ticket.rank]);
    document.getElementById('resultActions').classList.add('show');
    document.getElementById('dragHint').textContent = `${ticket.rank}상 당첨 · ${prizeName(ticket)}`;
    const next = document.getElementById('nextReveal');
    next.textContent = sceneQueue.length ? `다음 쿠지 ${sceneQueue.length}장 남음` : '개봉 완료';
    next.onclick = () => sceneQueue.length ? runNextDraw() : closeScene(true);
    document.getElementById('goHome').onclick = () => closeScene(true);
  }
  function closeScene(shouldRender=false){
    const scene = document.getElementById('scene');
    if(scene){ scene.className='scene hidden'; scene.innerHTML=''; }
    sceneQueue=[]; currentReveal=null; drag=null;
    if(shouldRender) render();
  }
  function confetti(power){
    const count = power>=6 ? 90 : power>=5 ? 60 : 36;
    const colors = ['#ffe66d','#ff5d73','#7ee7ff','#ffffff','#b98cff'];
    for(let i=0;i<count;i++){
      const el = document.createElement('i');
      el.className='confetti';
      el.style.left = `${Math.random()*100}vw`;
      el.style.background = colors[Math.floor(Math.random()*colors.length)];
      el.style.animationDelay = `${Math.random()*0.4}s`;
      el.style.animationDuration = `${1.5+Math.random()*1.5}s`;
      document.body.appendChild(el);
      setTimeout(()=>el.remove(),3300);
    }
  }
  function openModal(type){
    if(type==='exchange') return exchangeModal();
    if(type==='inventory') return inventoryModal();
    return helpModal();
  }
  function modalBase(title, body){
    const modal = document.getElementById('modal');
    modal.className='modal';
    modal.innerHTML = `<div class="modal-panel"><div class="modal-head"><h3>${title}</h3><button class="close-btn" data-close>×</button></div><div class="modal-body">${body}</div></div>`;
    modal.querySelector('[data-close]').onclick = closeModal;
    modal.addEventListener('click', e=>{ if(e.target===modal) closeModal(); }, {once:true});
  }
  function closeModal(){ const m=document.getElementById('modal'); if(m){m.className='modal hidden';m.innerHTML='';} }
  function exchangeModal(){
    const owned = ownedTickets().sort((a,b)=>ranks.indexOf(a.rank)-ranks.indexOf(b.rank));
    if(!owned.length) return modalBase('교환하기', `<div class="empty">교환 가능한 쿠지가 없음. 먼저 쿠지를 개봉해야 함</div>`);
    modalBase('교환하기', `<div class="exchange-grid">${owned.map(t=>exchangeCard(t)).join('')}</div>`);
    document.querySelectorAll('[data-exchange]').forEach(btn=>btn.onclick=()=>exchangeTicket(btn.dataset.exchange));
  }
  function exchangeCard(t){
    const cfg = rankConfig[t.rank];
    const desc = cfg.type==='fixed' ? `${cfg.name}으로 바로 교환됨` : `교환 시 ${cfg.rarity} 중 하나가 다시 랜덤 확정됨`;
    return `<div class="exchange-card"><h4><span class="chip rank-${t.rank}" style="display:inline-grid;width:54px;margin-right:8px">${t.rank}상</span>${prizeName(t)}</h4><p>${desc}</p><button data-exchange="${t.id}">상품 교환</button></div>`;
  }
  function exchangeTicket(id){
    const t = state.tickets.find(x=>x.id===id);
    if(!t || !t.revealed || t.exchanged) return;
    const cfg = rankConfig[t.rank];
    let item = cfg.name;
    if(cfg.type==='random'){
      const arr = randomPrizes[t.rank];
      const variant = arr[Math.floor(Math.random()*arr.length)];
      t.variant = variant;
      item = `${cfg.name} - ${variant}`;
    }
    t.exchanged = true;
    t.prize = item;
    state.inventory.unshift({time:nowTime(), rank:t.rank, name:item});
    save();
    toast(`${t.rank}상 상품 교환 완료`);
    exchangeModal();
  }
  function inventoryModal(){
    const list = state.inventory;
    modalBase('획득 상품 보관함', list.length ? `<div class="inventory-list">${list.map(item=>`<div class="inventory-item"><div><b>${item.name}</b><br><span>${item.time} 교환</span></div><span class="chip rank-${item.rank}">${item.rank}상</span></div>`).join('')}</div>` : `<div class="empty">아직 교환 완료된 상품이 없음</div>`);
  }
  function helpModal(){
    const rows = ranks.map(r=>{const s=rankStats(r); return `<tr><td>${r}상</td><td>${rankConfig[r].name}</td><td>${s.total}장</td><td>${s.left}장</td></tr>`;}).join('');
    modalBase('확률 정보', `<div class="inventory-list"><div class="empty" style="text-align:left;line-height:1.7">쿠지는 총 80장 고정 재고이며, 뽑힐 때마다 현황판의 남은 수량이 감소함. A~G상은 고정 상품으로 교환되고, H~J상은 교환 단계에서 세부 상품이 랜덤 확정됨</div><table style="width:100%;border-collapse:collapse;color:#f5e6b8"><tbody>${rows}</tbody></table></div>`);
  }
  function resetGame(){
    if(!confirm('쿠지 80장과 소지금액을 초기 상태로 되돌릴까요?')) return;
    state = defaultState(); save(); render(); toast('쿠지 재입고 완료');
  }
  function toast(msg){
    const t = document.getElementById('toast');
    if(!t) return alert(msg);
    t.textContent = msg;
    t.style.display='block';
    clearTimeout(t._timer);
    t._timer=setTimeout(()=>t.style.display='none',1800);
  }
  render();
})();
