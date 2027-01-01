function switchTab(tab){if(isRec||recStarting)stopMyRecord(true);if(typeof cancelMatchTimers==='function')cancelMatchTimers();stopAll();haptic();document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));const targetView=document.getElementById('view-'+tab);if(targetView)targetView.classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if(tab==='planet'){_planetJustActivated=true;renderRegion();renderOrbit();if(typeof window.ssRefreshPool==='function')window.ssRefreshPool({silent:true,force:true});}if(tab==='signals')renderSignals();if(tab==='me')renderMe();}
function setPlanetFilter(f,el){haptic();pFilter=f==='city'?'city':'all';document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f===pFilter));renderRegion();renderOrbit();}
function renderHeader(){const el=document.getElementById('headerMood');if(el)el.textContent=te('mood',state.profile.mood);}
window.renderHeader=renderHeader;
function renderRegion(){document.getElementById('regionLabel').textContent=te('city',state.region);document.getElementById('regionBtn').classList.toggle('locked',pFilter==='city');}
function inviteFriendToYinThan(){
  haptic();
  const shareText=t('orbit.invite_share_text');
  const shareUrl='https://t.me/share/url?url='+encodeURIComponent('https://t.me/YinThanBot')+'&text='+encodeURIComponent(shareText);
  try{
    const w=window.Telegram&&window.Telegram.WebApp;
    if(w&&typeof w.openTelegramLink==='function'){w.openTelegramLink(shareUrl);return;}
  }catch(e){}
  window.open(shareUrl,'_blank','noopener');
}
window.inviteFriendToYinThan=inviteFriendToYinThan;

const SWIPE_MUTE_KEY='yinthan_muted';
window.ssPoolState=window.ssPoolState||{status:'loading',errorCode:''};
let swipeMuted=(()=>{try{return localStorage.getItem(SWIPE_MUTE_KEY)==='1';}catch(e){return false;}})();
let swipeQueue=[];
let swipeSkipped=new Set();
let swipeCurrentId=null;
let swipeRenderedId=null;
let swipeRenderedMode='';
let swipeRenderedLang='';
let swipeFilterKey='';
let _planetJustActivated=false;
let _swipeLikeInFlight=false;
let _swipeCardAvSig='';
let _swipeAutoplaySeq=0;
const _preloadedImgs=new Set();
let _preloadAudio=null;
let _preloadedVoiceUrl='';

function isSwipeMuted(){return !!swipeMuted;}
window.isSwipeMuted=isSwipeMuted;

function getSwipePool(){
  if(!state.setupDone)return [];
  const base=getBasePool();
  const cityList=pFilter==='city'?base.filter(s=>matchCity(s.city,state.region)):[];
  const relaxed=pFilter==='city'&&!cityList.length&&base.length>0;
  return relaxed?base:getPool();
}

function getCurrentSwipeSoul(){
  if(!swipeCurrentId)return null;
  return SOULS.find(s=>s&&s.id===swipeCurrentId)||null;
}
window.ssGetCurrentSwipeSoul=getCurrentSwipeSoul;

function syncPlanetActiveSoul(){
  const pv=document.getElementById('view-planet');
  if(pv&&pv.classList.contains('active')&&!document.body.classList.contains('modal-open')){
    activeSoul=getCurrentSwipeSoul();
  }
}
window.ssSyncPlanetActiveSoul=syncPlanetActiveSoul;

function canAutoplaySwipe(s){
  if(!s||swipeMuted)return false;
  if(!isAgeConfirmed()||!state.setupDone)return false;
  if(document.hidden||document.body.classList.contains('modal-open'))return false;
  if(isRec||recStarting)return false;
  const pv=document.getElementById('view-planet');
  if(!pv||!pv.classList.contains('active'))return false;
  return !!(s.voicePath||s.voiceUrl);
}

function preloadVoiceUrl(url){
  if(!url||url===_preloadedVoiceUrl)return;
  _preloadedVoiceUrl=url;
  try{
    if(!_preloadAudio){
      _preloadAudio=new Audio();
      _preloadAudio.preload='auto';
    }
    _preloadAudio.src=url;
    try{_preloadAudio.load();}catch(e){}
  }catch(e){}
}

function preloadSwipeSoul(s){
  if(!s)return;
  const imgUrl=safeAvatarUrl(s.avatarUrl);
  if(imgUrl&&!_preloadedImgs.has(imgUrl)){
    if(_preloadedImgs.size>=24)_preloadedImgs.clear();
    _preloadedImgs.add(imgUrl);
    try{const im=new Image();im.src=imgUrl;}catch(e){}
  }
  if(s.voiceUrl){
    preloadVoiceUrl(s.voiceUrl);
  }else if(s.voicePath&&typeof window.ssSignVoice==='function'){
    const vp=s.voicePath;
    window.ssSignVoice(vp,{notifyError:false}).then(u=>{
      if(u){
        s.voiceUrl=u;
        const nextId=swipeQueue.length>1?swipeQueue[1]:null;
        if(nextId===s.id)preloadVoiceUrl(u);
      }
    }).catch(()=>{});
  }
}

function playSwipeCardVoice(s,isAutoplay){
  const el=document.getElementById('swipeVP');
  if(!s||!el)return;
  if(typeof window.ssPlaySoulVoice==='function'){
    window.ssPlaySoulVoice(s,el,{isAutoplay:!!isAutoplay,mode:'swipe'});
    return;
  }
  if(!s.voicePath&&!s.voiceUrl){
    if(!isAutoplay)showToast('voice.no_voice');
    return;
  }
  playVoice('s_'+s.id,el,s.sec,null,s.voiceUrl||null,{isAutoplay:!!isAutoplay});
}

function scheduleSwipeAutoplay(s){
  if(!s||!canAutoplaySwipe(s))return;
  const sid=s.id;
  const seq=++_swipeAutoplaySeq;
  const run=()=>{
    if(seq!==_swipeAutoplaySeq)return;
    const cur=getCurrentSwipeSoul();
    if(!cur||cur.id!==sid||!canAutoplaySwipe(cur))return;
    try{playSwipeCardVoice(cur,true);}catch(e){}
  };
  if(typeof requestAnimationFrame==='function'){
    requestAnimationFrame(()=>setTimeout(run,0));
  }else{
    setTimeout(run,0);
  }
}

function toggleSwipeVoice(){
  const cur=getCurrentSwipeSoul();
  if(!cur)return;
  playSwipeCardVoice(cur,false);
}

const MUTE_ICO_ON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg><span class="sr-only" aria-hidden="true">🔊</span>';
const MUTE_ICO_OFF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg><span class="sr-only" aria-hidden="true">🔇</span>';
const PIN_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>';
const SWIPE_PHOTO_DECOR='<svg class="swipe-photo-decor" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="spHalo" cx="50%" cy="54%" r="44%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/><stop offset="48%" stop-color="#5eead4" stop-opacity="0.14"/><stop offset="100%" stop-color="#a78bfa" stop-opacity="0"/></radialGradient><linearGradient id="spRing" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#99f6e4" stop-opacity="0.58"/><stop offset="50%" stop-color="#ffffff" stop-opacity="0.22"/><stop offset="100%" stop-color="#c4b5fd" stop-opacity="0.55"/></linearGradient></defs><circle cx="160" cy="130" r="88" fill="url(#spHalo)"/><circle cx="160" cy="130" r="68" fill="none" stroke="url(#spRing)" stroke-width="1.2" stroke-dasharray="3 5" opacity="0.65"/><ellipse cx="160" cy="134" rx="98" ry="26" transform="rotate(-14 160 134)" fill="none" stroke="url(#spRing)" stroke-width="1.35" opacity="0.5"/><path d="M84 74 L86 80 L92 82 L86 84 L84 90 L82 84 L76 82 L82 80 Z" fill="#fef08a" opacity="0.72"/><path d="M242 88 L243.8 93 L249 94.8 L243.8 96.6 L242 101.6 L240.2 96.6 L235 94.8 L240.2 93 Z" fill="#99f6e4" opacity="0.78"/><path d="M226 176 L227.3 179.6 L231 181 L227.3 182.4 L226 186 L224.7 182.4 L221 181 L224.7 179.6 Z" fill="#e9d5ff" opacity="0.68"/><circle cx="96" cy="170" r="2.2" fill="#ffffff" opacity="0.55"/><circle cx="250" cy="146" r="1.8" fill="#fef08a" opacity="0.6"/><circle cx="68" cy="126" r="1.6" fill="#a5f3fc" opacity="0.5"/></svg>';
const EMPTY_ICO_PLANET='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-22 12 12)"/></svg>';
const EMPTY_ICO_DONE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/></svg>';
const EMPTY_ICO_HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 5.6a5.2 5.2 0 0 0-7.4 0L12 6.6l-1-1a5.2 5.2 0 0 0-7.4 7.4l1 1L12 21l7.4-7 1-1a5.2 5.2 0 0 0 0-7.4z"/></svg>';
const EMPTY_ICO_SENT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>';
const EMPTY_ICO_CHAT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z"/></svg>';
const EMPTY_ICO_WAVE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16"/><path d="M8 8v8"/><path d="M16 8v8"/><path d="M4 11v2"/><path d="M20 11v2"/></svg>';
const EMPTY_ICO_RETRY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';
const SWIPE_ICO_NEXT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 6.5L6.5 17.5"/><path d="M6.5 6.5l11 11"/></svg>';
const SWIPE_ICO_HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6l-1.35-1.24C5.4 14.66 2 11.56 2 7.82 2 4.78 4.42 2.4 7.5 2.4c1.74 0 3.41.81 4.5 2.09A5.98 5.98 0 0 1 16.5 2.4C19.58 2.4 22 4.78 22 7.82c0 3.74-3.4 6.84-8.65 11.54L12 20.6z"/></svg>';
const SWIPE_ICO_SENT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.2l-1.2-1.1C5.9 14.7 2.8 11.9 2.8 8.4 2.8 5.7 5 3.6 7.7 3.6c1.55 0 3.04.72 4 1.86.96-1.14 2.45-1.86 4-1.86 2.7 0 4.9 2.1 4.9 4.8 0 3.5-3.1 6.3-8 10.7L12 20.2z"/><polyline points="9.2 11.4 11.2 13.4 15.2 9.4"/></svg>';
const SWIPE_ICO_EXCHANGED='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.1 7.5L3 21l1.9-5.6A8.4 8.4 0 1 1 21 11.5z"/><path d="M12 14.5l-.6-.55C9.4 12.1 8.1 10.95 8.1 9.5a2.1 2.1 0 0 1 2.1-2.1c.7 0 1.38.33 1.8.86.42-.53 1.1-.86 1.8-.86a2.1 2.1 0 0 1 2.1 2.1c0 1.45-1.3 2.6-3.3 4.45l-.6.55z"/></svg>';
const SWIPE_ICO_QUOTA_HEART='<svg class="sq-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6l-1.35-1.24C5.4 14.66 2 11.56 2 7.82 2 4.78 4.42 2.4 7.5 2.4c1.74 0 3.41.81 4.5 2.09A5.98 5.98 0 0 1 16.5 2.4C19.58 2.4 22 4.78 22 7.82c0 3.74-3.4 6.84-8.65 11.54L12 20.6z"/></svg>';

function renderSwipeSkeletonHtml(){
  return `<div class="swipe-skeleton" id="swipeSkeleton" aria-busy="true" aria-label="${esc(t('swipe.loading_label'))}"><div class="sk-photo sk-shimmer"><div class="sk-photo-ring"></div></div><div class="sk-body"><div class="sk-line sk-name sk-shimmer"></div><div class="sk-chips"><span class="sk-chip sk-shimmer"></span><span class="sk-chip sk-chip-sm sk-shimmer"></span></div><div class="sk-line sk-bio sk-shimmer"></div><div class="sk-voice sk-shimmer"><span class="sk-play"></span><span class="sk-wave"></span></div><div class="sk-label">${esc(t('swipe.loading_label'))}</div></div></div>`;
}

function renderSwipeErrorHtml(code){
  return `<div class="orbit-empty orbit-empty-card swipe-error-card" id="swipeErrorCard"><div class="empty-ico" aria-hidden="true">${EMPTY_ICO_RETRY}</div><div class="oe-title">${esc(t('swipe.load_fail_title'))}</div><div class="oe-desc">${esc(t('swipe.load_fail_desc'))}</div><div class="swipe-err-code" id="swipeErrCode">${esc(t('swipe.load_fail_code',{code:code||'timeout'}))}</div><button type="button" class="oe-btn oe-btn-primary swipe-retry-btn" id="swipeRetryBtn" onclick="retrySwipePool()">${esc(t('swipe.retry_btn'))}</button></div>`;
}

function retrySwipePool(){
  haptic('light');
  if(typeof window.ssRetryPoolLoad==='function'){
    window.ssRetryPoolLoad();
  }else{
    window.ssPoolState={status:'loading',errorCode:''};
    renderOrbit(true);
  }
}
window.retrySwipePool=retrySwipePool;

function swipePhotoMediaHtml(s){
  const url=safeAvatarUrl(s&&s.avatarUrl);
  const img=url?`<img class="av-img" src="${esc(url)}" alt="" loading="lazy" onload="this.closest('.swipe-photo')&&this.closest('.swipe-photo').classList.add('has-photo')" onerror="this.closest('.swipe-photo')&&this.closest('.swipe-photo').classList.remove('has-photo');this.remove()" />`:'';
  return `${img}<span class="swipe-emoji" aria-hidden="true">${safeAvatar(s&&s.avatar)}</span>`;
}
function renderSwipeSubHtml(s){
  const city=te('city',s&&s.city);
  const mood=te('mood',s&&s.planet);
  return `<span class="swipe-chip swipe-chip-city">${PIN_ICO}<span>${esc(city)}</span></span><span class="swipe-chip swipe-chip-mood"><span class="swipe-chip-dot"></span><span>${esc(mood)}</span></span>`;
}
function updateSwipeMuteBtn(){
  const btn=document.getElementById('swipeMuteBtn');
  if(!btn)return;
  const key=swipeMuted?'swipe.unmute_label':'swipe.mute_label';
  const lbl=t(key);
  btn.innerHTML=swipeMuted?MUTE_ICO_OFF:MUTE_ICO_ON;
  btn.classList.toggle('muted',swipeMuted);
  btn.setAttribute('aria-label',lbl);
  btn.setAttribute('title',lbl);
}

function toggleSwipeMute(){
  haptic('light');
  swipeMuted=!swipeMuted;
  try{localStorage.setItem(SWIPE_MUTE_KEY,swipeMuted?'1':'0');}catch(e){}
  updateSwipeMuteBtn();
  if(swipeMuted){
    stopAll();
    showToast('swipe.muted_toast');
  }else{
    showToast('swipe.unmuted_toast');
    const cur=getCurrentSwipeSoul();
    if(cur&&(cur.voicePath||cur.voiceUrl)&&!document.body.classList.contains('modal-open')){
      playSwipeCardVoice(cur,false);
    }
  }
}

function swipeActWrapHtml(btnHtml,label,wrapCls){
  return `<div class="swipe-act-wrap ${wrapCls}">${btnHtml}<span class="s-lbl">${esc(label)}</span></div>`;
}
function renderSwipeHeartBtn(s){
  const gs=getGreetStateForPeer(s&&s.tgId);
  const dis=_swipeLikeInFlight?' disabled':'';
  if(gs.status==='exchanged'){const lbl=t('greet.exchanged');return swipeActWrapHtml(`<button type="button" class="swipe-act-btn swipe-btn-like exchanged" id="swipeHeartBtn" onclick="onSwipeExchangedClick()" aria-label="${esc(lbl)}"><span class="s-ico s-ico-exchanged" aria-hidden="true">${SWIPE_ICO_EXCHANGED}</span></button>`,lbl,'wrap-like');}
  if(gs.status==='sent'){const lbl=t('greet.sent');return swipeActWrapHtml(`<button type="button" class="swipe-act-btn swipe-btn-like sent" id="swipeHeartBtn" disabled aria-label="${esc(lbl)}"><span class="s-ico s-ico-sent" aria-hidden="true">${SWIPE_ICO_SENT}</span></button>`,lbl,'wrap-like');}
  if(gs.status==='received'){const lbl=t('greet.accept_heart');return swipeActWrapHtml(`<button type="button" class="swipe-act-btn swipe-btn-like received" id="swipeHeartBtn"${dis} onclick="onSwipeAcceptGreet(${Number(gs.item.id)})" aria-label="${esc(lbl)}"><span class="s-ico s-ico-heart" aria-hidden="true">${SWIPE_ICO_HEART}</span></button>`,lbl,'wrap-like');}
  const lbl=t('swipe.like_btn');
  return swipeActWrapHtml(`<button type="button" class="swipe-act-btn swipe-btn-like" id="swipeHeartBtn"${dis} onclick="onSwipeLike(false)" aria-label="${esc(lbl)}"><span class="s-ico s-ico-heart" aria-hidden="true">${SWIPE_ICO_HEART}</span></button>`,lbl,'wrap-like');
}

function renderSwipeControlsHtml(s){
  const quota=typeof window.formatGreetQuotaText==='function'?window.formatGreetQuotaText():'';
  const quotaHtml=quota?`<div class="swipe-quota-tip" id="swipeQuotaTip">${SWIPE_ICO_QUOTA_HEART}<span class="sq-txt">${esc(quota)}</span></div>`:`<div class="swipe-quota-tip" id="swipeQuotaTip" style="display:none"></div>`;
  const nextLbl=t('swipe.next_btn');
  const nextHtml=swipeActWrapHtml(`<button type="button" class="swipe-act-btn swipe-btn-next" id="swipeNextBtn" onclick="onSwipeNext(false)" aria-label="${esc(nextLbl)}"><span class="s-ico s-ico-next" aria-hidden="true">${SWIPE_ICO_NEXT}</span></button>`,nextLbl,'wrap-next');
  return `<div class="swipe-btn-row">${nextHtml}${renderSwipeHeartBtn(s)}</div>${quotaHtml}`;
}

function formatSwipeBio(s){
  const rawBio=s&&typeof s.bio==='string'?s.bio.trim():'';
  if(rawBio)return {text:rawBio,isUser:true};
  return {text:t('card.default_quote'),isUser:false};
}

function bindSwipeGesture(card){
  if(!card||card._swipeBound)return;
  card._swipeBound=true;
  let active=false,pid=null,sx=0,sy=0,dx=0,dy=0,locked=null;
  const stampLike=()=>document.getElementById('swipeStampLike');
  const stampNext=()=>document.getElementById('swipeStampNext');
  const resetCard=()=>{
    card.classList.remove('dragging');
    card.style.transform='';
    const sl=stampLike(),sn=stampNext();
    if(sl)sl.style.opacity='0';
    if(sn)sn.style.opacity='0';
  };
  card.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(e.target&&e.target.closest&&e.target.closest('button,.voice-player,a,input,textarea'))return;
    active=true;pid=e.pointerId;sx=e.clientX;sy=e.clientY;dx=0;dy=0;locked=null;
  });
  card.addEventListener('pointermove',e=>{
    if(!active||e.pointerId!==pid)return;
    dx=e.clientX-sx;dy=e.clientY-sy;
    if(!locked){
      if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
      if(Math.abs(dx)>Math.abs(dy)*1.15){
        locked='x';
        card.classList.add('dragging');
        try{card.setPointerCapture(pid);}catch(_){}
      }else{
        locked='y';
        return;
      }
    }
    if(locked!=='x')return;
    if(e.cancelable)e.preventDefault();
    const rot=(dx*0.042).toFixed(2);
    const ty=Math.min(14,Math.abs(dx)*0.05).toFixed(1);
    card.style.transform=`translate3d(${dx}px,${ty}px,0) rotate(${rot}deg)`;
    const sl=stampLike(),sn=stampNext();
    if(sl)sl.style.opacity=dx>20?String(Math.min(1,(dx-20)/70)):'0';
    if(sn)sn.style.opacity=dx<-20?String(Math.min(1,(-dx-20)/70)):'0';
  });
  const finish=e=>{
    if(!active||(pid!==null&&e.pointerId!==pid))return;
    const wasLocked=locked,finalDx=dx;
    active=false;pid=null;locked=null;
    if(wasLocked!=='x')return;
    const threshold=Math.min(96,Math.max(68,(card.offsetWidth||300)*0.24));
    if(finalDx<=-threshold){
      resetCard();
      onSwipeNext(true);
    }else if(finalDx>=threshold){
      resetCard();
      const cur=getCurrentSwipeSoul();
      const gs=cur?getGreetStateForPeer(cur.tgId):{status:'none'};
      if(gs.status==='none'){
        onSwipeLike(true);
      }else if(gs.status==='received'&&gs.item){
        onSwipeAcceptGreet(Number(gs.item.id));
      }else if(gs.status==='sent'){
        showToast('err.code_already_greeted');
      }else if(gs.status==='exchanged'){
        onSwipeExchangedClick();
      }
    }else{
      resetCard();
    }
  };
  card.addEventListener('pointerup',finish);
  card.addEventListener('pointercancel',finish);
}

function mountSwipeCard(s,shouldAutoplay){
  const deck=document.getElementById('swipeDeck'),ctrls=document.getElementById('swipeControls');
  if(!deck||!ctrls)return;
  const bars=WH.map((h,i)=>`<span class="w-bar" style="height:${h}px;animation-delay:${(i%5)*.08}s"></span>`).join('');
  const bioInfo=formatSwipeBio(s);
  const hasVoice=!!(s&&(s.voicePath||s.voiceUrl));
  const hasPhoto=!!safeAvatarUrl(s&&s.avatarUrl);
  const voiceSecDisp=hasVoice?fmt(s.sec):t('card.no_voice');
  const muteKey=swipeMuted?'swipe.unmute_label':'swipe.mute_label';
  _swipeCardAvSig=(s.avatar||'')+'|'+(s.avatarUrl||'')+'|'+(s.bg||'');
  deck.innerHTML=`<article class="swipe-card" id="swipeCard" data-sid="${esc(s.id)}"><div class="swipe-photo${hasPhoto?' has-photo':''}" id="swipePhoto" style="background:${safeBg(s.bg)}">${SWIPE_PHOTO_DECOR}<div class="swipe-photo-media" id="swipeMedia">${swipePhotoMediaHtml(s)}</div><div class="swipe-photo-scrim"></div><div class="swipe-photo-tools"><div class="swipe-corner-left"><button type="button" class="swipe-tool-btn" id="swipeReportBtn" onclick="openSwipeReport()">${esc(t('report.btn'))}</button><button type="button" class="swipe-tool-btn" id="swipeBlockBtn" onclick="confirmSwipeBlock()">${esc(t('block.btn'))}</button></div><button type="button" class="swipe-mute-btn${swipeMuted?' muted':''}" id="swipeMuteBtn" onclick="toggleSwipeMute()" aria-label="${esc(t(muteKey))}" title="${esc(t(muteKey))}">${swipeMuted?MUTE_ICO_OFF:MUTE_ICO_ON}</button></div><div class="swipe-stamp swipe-stamp-like" id="swipeStampLike">${esc(t('swipe.badge_like'))}</div><div class="swipe-stamp swipe-stamp-next" id="swipeStampNext">${esc(t('swipe.badge_next'))}</div></div><div class="swipe-body"><div class="swipe-head"><div class="swipe-name" id="swipeName"><span class="swipe-name-txt m-user-name" data-i18n-user="1">${esc(te('name',s.name))}</span>${gTag(s.gender)}</div><div class="swipe-sub" id="swipeSub">${renderSwipeSubHtml(s)}</div></div><div class="swipe-bio" id="swipeBio"${bioInfo.isUser?' data-i18n-user="1"':''}>${esc(bioInfo.text)}</div><div class="voice-player swipe-voice" id="swipeVP" data-sec="${hasVoice?esc(s.sec):0}" onclick="toggleSwipeVoice()"><div class="play-btn">${PLAY}</div><div class="wave-track">${bars}</div><span class="voice-time">${esc(voiceSecDisp)}</span></div></div></article>`;
  ctrls.innerHTML=renderSwipeControlsHtml(s);
  ctrls.style.display='';
  const card=document.getElementById('swipeCard');
  bindSwipeGesture(card);
  syncPlanetActiveSoul();
  if(shouldAutoplay&&canAutoplaySwipe(s)){
    scheduleSwipeAutoplay(s);
  }
}

function syncSwipeCardInPlace(s){
  const cur=s||getCurrentSwipeSoul();
  if(!cur||swipeRenderedMode!=='card'||swipeRenderedId!==cur.id)return;
  const avSig=(cur.avatar||'')+'|'+(cur.avatarUrl||'')+'|'+(cur.bg||'');
  if(avSig!==_swipeCardAvSig){
    _swipeCardAvSig=avSig;
    const ph=document.getElementById('swipePhoto');
    if(ph){ph.style.background=safeBg(cur.bg);ph.classList.toggle('has-photo',!!safeAvatarUrl(cur.avatarUrl));}
    const md=document.getElementById('swipeMedia');
    if(md)md.innerHTML=swipePhotoMediaHtml(cur);
  }
  const nm=document.getElementById('swipeName');
  if(nm)nm.innerHTML=`<span class="swipe-name-txt m-user-name" data-i18n-user="1">${esc(te('name',cur.name))}</span>${gTag(cur.gender)}`;
  const sub=document.getElementById('swipeSub');
  if(sub)sub.innerHTML=renderSwipeSubHtml(cur);
  const bioEl=document.getElementById('swipeBio');
  if(bioEl){
    const bioInfo=formatSwipeBio(cur);
    bioEl.textContent=bioInfo.text;
    if(bioInfo.isUser)bioEl.setAttribute('data-i18n-user','1');
    else bioEl.removeAttribute('data-i18n-user');
  }
  const vp=document.getElementById('swipeVP');
  if(vp&&!vp.classList.contains('playing')){
    const hasVoice=!!(cur.voicePath||cur.voiceUrl);
    vp.dataset.sec=hasVoice?String(cur.sec||0):'0';
    const vt=vp.querySelector('.voice-time');
    if(vt)vt.textContent=hasVoice?fmt(cur.sec):t('card.no_voice');
  }
  const rb=document.getElementById('swipeReportBtn');if(rb)rb.textContent=t('report.btn');
  const bb=document.getElementById('swipeBlockBtn');if(bb)bb.textContent=t('block.btn');
  const sl=document.getElementById('swipeStampLike');if(sl)sl.textContent=t('swipe.badge_like');
  const sn=document.getElementById('swipeStampNext');if(sn)sn.textContent=t('swipe.badge_next');
  updateSwipeMuteBtn();
  const ctrls=document.getElementById('swipeControls');
  if(ctrls){
    ctrls.innerHTML=renderSwipeControlsHtml(cur);
    ctrls.style.display='';
  }
  syncPlanetActiveSoul();
}
window.ssSyncSwipeCard=syncSwipeCardInPlace;

function renderOrbit(force){
  const deck=document.getElementById('swipeDeck'),ctrls=document.getElementById('swipeControls');
  if(!deck||!ctrls)return;
  if(!state.setupDone||!isAgeConfirmed()){
    if(swipeRenderedMode==='card')stopAll();
    swipeCurrentId=null;swipeRenderedId=null;swipeRenderedMode='setup';
    deck.innerHTML='';ctrls.innerHTML='';ctrls.style.display='none';
    return;
  }
  const nextFilterKey=pFilter+'|'+state.region+'|'+(state.profile.targetGender||'');
  if(nextFilterKey!==swipeFilterKey){
    swipeFilterKey=nextFilterKey;
    swipeSkipped.clear();
  }
  const pool=getSwipePool();
  const poolById=new Map();
  pool.forEach(s=>{if(s&&s.id)poolById.set(s.id,s);});

  // 移除已下线/拉黑/已跳过的人，保持原有顺序并把新来的人追加到队尾
  swipeQueue=swipeQueue.filter(id=>poolById.has(id)&&!swipeSkipped.has(id));
  const inQueue=new Set(swipeQueue);
  pool.forEach(s=>{
    if(s&&s.id&&!inQueue.has(s.id)&&!swipeSkipped.has(s.id)){
      swipeQueue.push(s.id);
      inQueue.add(s.id);
    }
  });

  if(swipeCurrentId&&inQueue.has(swipeCurrentId)){
    // 保持当前卡在队首，不因池刷新跳走
    const idx=swipeQueue.indexOf(swipeCurrentId);
    if(idx>0){swipeQueue.splice(idx,1);swipeQueue.unshift(swipeCurrentId);}
  }else{
    swipeCurrentId=swipeQueue[0]||null;
  }

  const lang=ssGetLang();
  const poolState=window.ssPoolState||{status:'ready',errorCode:''};
  if(!swipeCurrentId){
    if(swipeRenderedMode==='card')stopAll();
    swipeRenderedId=null;
    const pv=document.getElementById('view-planet');
    if(pv&&pv.classList.contains('active')&&!document.body.classList.contains('modal-open'))activeSoul=null;
    ctrls.innerHTML='';ctrls.style.display='none';
    if(!pool.length&&poolState.status==='loading'){
      const mode='loading';
      if(force||swipeRenderedMode!==mode||swipeRenderedLang!==lang){
        swipeRenderedMode=mode;swipeRenderedLang=lang;
        deck.innerHTML=renderSwipeSkeletonHtml();
      }
      return;
    }
    if(!pool.length&&poolState.status==='error'){
      const errCode=poolState.errorCode||'timeout';
      const mode='error:'+errCode;
      if(force||swipeRenderedMode!==mode||swipeRenderedLang!==lang){
        swipeRenderedMode=mode;swipeRenderedLang=lang;
        deck.innerHTML=renderSwipeErrorHtml(errCode);
      }
      return;
    }
    const isDone=pool.length>0;
    const mode=isDone?'done':'empty';
    if(force||swipeRenderedMode!==mode||swipeRenderedLang!==lang){
      swipeRenderedMode=mode;swipeRenderedLang=lang;
      if(isDone){
        deck.innerHTML=`<div class="orbit-empty orbit-empty-card swipe-done-card"><div class="empty-ico" aria-hidden="true">${EMPTY_ICO_DONE}</div><div class="oe-title">${esc(t('swipe.done_title'))}</div><div class="oe-desc">${esc(t('swipe.done_desc'))}</div><button type="button" class="oe-btn oe-btn-primary swipe-replay-btn" id="swipeReplayBtn" onclick="resetSwipeDeck()">${esc(t('swipe.replay_btn'))}</button><div class="oe-actions"><button type="button" class="oe-btn oe-btn-secondary" onclick="switchTab('me')">${esc(t('orbit.empty_record_btn'))}</button><button type="button" class="oe-btn oe-btn-secondary" onclick="inviteFriendToYinThan()">${esc(t('orbit.empty_invite_btn'))}</button></div><div class="oe-later">${esc(t('orbit.empty_later'))}</div></div>`;
      }else{
        deck.innerHTML=`<div class="orbit-empty orbit-empty-card"><div class="empty-ico" aria-hidden="true">${EMPTY_ICO_PLANET}</div><div class="oe-title">${esc(t('orbit.empty_title'))}</div><div class="oe-desc">${esc(t('orbit.empty_desc'))}</div><div class="oe-actions"><button type="button" class="oe-btn oe-btn-primary" onclick="switchTab('me')">${esc(t('orbit.empty_record_btn'))}</button><button type="button" class="oe-btn oe-btn-secondary" onclick="inviteFriendToYinThan()">${esc(t('orbit.empty_invite_btn'))}</button></div><div class="oe-later">${esc(t('orbit.empty_later'))}</div></div>`;
      }
    }
    return;
  }

  const cur=poolById.get(swipeCurrentId);
  const cardChanged=swipeRenderedMode!=='card'||swipeRenderedId!==cur.id;
  const justActivated=_planetJustActivated;
  _planetJustActivated=false;
  swipeRenderedLang=lang;

  if(cardChanged){
    stopAll();
    swipeRenderedMode='card';
    swipeRenderedId=cur.id;
    mountSwipeCard(cur,true);
  }else{
    syncSwipeCardInPlace(cur);
    if(justActivated&&!vKey&&canAutoplaySwipe(cur)){
      scheduleSwipeAutoplay(cur);
    }
  }

  const nextSoul=swipeQueue.length>1?poolById.get(swipeQueue[1]):null;
  if(nextSoul)preloadSwipeSoul(nextSoul);
}

function onSwipeNext(){
  const cur=getCurrentSwipeSoul();
  if(!cur)return;
  haptic('light');
  stopAll();
  swipeSkipped.add(cur.id);
  swipeQueue=swipeQueue.filter(id=>id!==cur.id);
  swipeCurrentId=swipeQueue[0]||null;
  renderOrbit();
}

function resetSwipeDeck(){
  haptic('light');
  stopAll();
  swipeSkipped.clear();
  swipeQueue=[];
  swipeCurrentId=null;
  renderOrbit(true);
}

async function onSwipeLike(){
  const target=getCurrentSwipeSoul();
  if(!target)return false;
  activeSoul=target;
  if(state.profile&&state.profile.isVisible===false){
    showToast('greet.paused_self_tip');
    return false;
  }
  const gs=getGreetStateForPeer(target.tgId);
  if(gs.status==='sent')return false;
  if(gs.status==='exchanged'){onCardExchangedClick();return false;}
  if(gs.status==='received'&&gs.item)return onSwipeAcceptGreet(Number(gs.item.id));
  if(_swipeLikeInFlight)return false;
  _swipeLikeInFlight=true;
  const btn=document.getElementById('swipeHeartBtn');
  if(btn)btn.disabled=true;
  let ok=false;
  try{
    if(typeof window.ssSendGreet==='function'){
      ok=await window.ssSendGreet(target);
    }else{
      showToast('tg.open_in_tg');
    }
  }finally{
    _swipeLikeInFlight=false;
  }
  if(ok){
    swipeSkipped.add(target.id);
    swipeQueue=swipeQueue.filter(id=>id!==target.id);
    if(swipeCurrentId===target.id){
      stopAll();
      swipeCurrentId=swipeQueue[0]||null;
      renderOrbit();
    }else if(typeof window.ssUpdateCardQuota==='function'){
      window.ssUpdateCardQuota();
    }
    return true;
  }
  if(swipeCurrentId===target.id)syncSwipeCardInPlace(target);
  return false;
}

async function onSwipeAcceptGreet(greetId){
  const target=getCurrentSwipeSoul();
  if(!target)return false;
  activeSoul=target;
  if(_swipeLikeInFlight)return false;
  _swipeLikeInFlight=true;
  const btn=document.getElementById('swipeHeartBtn');
  if(btn)btn.disabled=true;
  let ok=false;
  try{
    ok=await onRespondGreet(greetId,'accept');
  }finally{
    _swipeLikeInFlight=false;
  }
  if(swipeCurrentId===target.id)syncSwipeCardInPlace(target);
  return ok;
}

function onSwipeExchangedClick(){
  const cur=getCurrentSwipeSoul();
  if(!cur)return;
  activeSoul=cur;
  onCardExchangedClick();
}

function openSwipeReport(){
  const cur=getCurrentSwipeSoul();
  if(!cur)return;
  activeSoul=cur;
  openReportSheet();
}

function confirmSwipeBlock(){
  const cur=getCurrentSwipeSoul();
  if(!cur)return;
  activeSoul=cur;
  confirmBlockActiveSoul();
}
function openRegionSheet(draftCustom){
  if(draftCustom===undefined)haptic();
  const initialVal=typeof draftCustom==='string'?draftCustom:te('city',state.region);
  const renderedTranslatedRegion=te('city',state.region);
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">${esc(t('region.title'))}</div><button class="gps-btn" id="gpsBtn" onclick="locateMyCity()">${esc(t('region.gps_btn'))}</button><div class="field"><label>${esc(t('region.hot_label'))}</label><div class="chip-wrap">${CITIES_GEO.map(([c],i)=>`<button class="chip ${state.region===c?'on':''}" onclick="applyRegion(CITIES_GEO[${i}][0])">${esc(te('city',c))}</button>`).join('')}</div></div><div class="field"><label>${esc(t('region.custom_label'))}</label><div class="chat-input-row" style="margin:0"><input class="input" id="customRegion" value="${esc(initialVal)}" maxlength="14" placeholder="${esc(t('region.custom_placeholder'))}" /><button class="btn-primary" style="width:auto;min-width:88px;padding:0 16px;flex-shrink:0" onclick="applyCustomRegion()">${esc(t('region.lock_btn'))}</button></div></div>`,false,()=>{
    const inp=document.getElementById('customRegion');
    const cur=inp?inp.value:'';
    const nextDraft=(cur&&cur!==renderedTranslatedRegion)?cur:te('city',state.region);
    openRegionSheet(nextDraft);
  });
}
function locateMyCity(){
  haptic();const btn=document.getElementById('gpsBtn');
  if(!navigator.geolocation)return showToast('region.gps_unsupported');
  if(btn)btn.textContent=t('region.gps_locating');
  navigator.geolocation.getCurrentPosition(pos=>{
    const la=pos.coords.latitude,lo=pos.coords.longitude;let best=null,minD=999;
    CITIES_GEO.forEach(c=>{const d=Math.hypot(la-c[1],lo-c[2]);if(d<minD){minD=d;best=c;}});
    if(best&&minD<2.6)applyRegion(best[0]);
    else{if(btn)btn.textContent=t('region.gps_btn');showToast('region.gps_manual_hint');}
  },()=>{if(btn)btn.textContent=t('region.gps_btn');showToast('region.gps_denied');},{timeout:6000});
}
function applyCustomRegion(){
  const raw=(document.getElementById('customRegion').value||'').trim();
  if(!raw)return showToast('region.input_required');
  const canonical=typeof window.ssNormalizeCity==='function'?window.ssNormalizeCity(raw):raw;
  applyRegion(canonical);
}
function applyRegion(city){
  haptic('success');state.region=city;state.profile.city=city;pFilter='city';save();
  document.querySelectorAll('#planetTabs .tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.f===pFilter));
  renderRegion();renderOrbit();renderMe();closeModal();showToast('region.locked_toast',{city:te('city',city)});
}
function fmtGreetTime(iso){
  if(!iso)return '';
  const d=new Date(iso);
  if(isNaN(d.getTime()))return '';
  return d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
}
let sigTab='received';
function setSignalTab(tab){
  haptic();
  sigTab=(tab==='sent'||tab==='exchanged')?tab:'received';
  renderSignals();
}
function openSignalsTab(tab){
  sigTab=(tab==='sent'||tab==='exchanged')?tab:'received';
  switchTab('signals');
}
function formatGreetQuotaText(){
  const g=state.greets||{};
  const limit=Number.isFinite(Number(g.dailyLimit))&&Number(g.dailyLimit)>0?Number(g.dailyLimit):10;
  const used=Number.isFinite(Number(g.dailyUsed))&&Number(g.dailyUsed)>=0?Number(g.dailyUsed):0;
  const left=Math.max(0,limit-used);
  return t('greet.quota_remaining',{left,limit});
}
window.formatGreetQuotaText=formatGreetQuotaText;
function renderSignals(){
  const greets=state.greets||{received:[],sent:[],exchanged:[]};
  const received=Array.isArray(greets.received)?greets.received:[];
  const sent=Array.isArray(greets.sent)?greets.sent:[];
  const exchanged=Array.isArray(greets.exchanged)?greets.exchanged:[];
  const navDot=document.getElementById('navDot');
  if(navDot)navDot.classList.toggle('show',received.length>0);
  document.querySelectorAll('#sigTabs .sig-tab').forEach(b=>b.classList.toggle('active',b.dataset.st===sigTab));
  const badge=document.getElementById('sigRecBadge');
  if(badge){
    badge.textContent=received.length>99?'99+':(received.length>0?String(received.length):'');
    badge.classList.toggle('show',received.length>0);
  }

  const quotaBanner=`<div class="greet-quota-tip" id="sigQuotaTip">❤️ ${esc(formatGreetQuotaText())}</div>`;
  const noUserBanner=(!tgUsername)?`<div class="no-username-tip">${esc(t('common.no_username_tip'))}</div>`:'';
  let bodyHtml='';

  if(sigTab==='received'){
    const busySet=window._ssRespondInFlight;
    bodyHtml=received.length?received.map(g=>{
      const p=g.peer||{},pid=Number(p.tg_id)||0,gid=Number(g.id)||0;
      const busy=!!(busySet&&busySet.has(gid));
      const dis=busy?' disabled':'';
      const cityTxt=p.city?esc(te('city',p.city))+' · ':'';
      return `<div class="greet-row" onclick="openGreetPeerCard(${pid})"><div class="greet-top"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="signal-name-wrap"><span class="m-user-name" data-i18n-user="1">${esc(te('name',p.name||'神秘灵魂'))}</span>${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.created_at))}</span></div><div class="signal-preview">${cityTxt}<span>${esc(t('signals.sent_you_heart'))}</span></div></div></div><div class="greet-foot"><div class="greet-actions"><button class="greet-btn-reject"${dis} onclick="event.stopPropagation();onRespondGreet(${gid},'reject',this)">${esc(t('greet.reject'))}</button><button class="greet-btn-accept"${dis} onclick="event.stopPropagation();onRespondGreet(${gid},'accept',this)">${esc(t('greet.accept'))}</button></div></div></div>`;
    }).join(''):`<div class="empty-hint greet-empty"><div class="empty-ico" aria-hidden="true">${EMPTY_ICO_HEART}</div><div class="empty-msg">${esc(t('signals.received_empty'))}</div><button type="button" class="oe-btn oe-btn-primary empty-cta" onclick="switchTab('planet')">${esc(t('planet.core_sub'))}</button></div>`;
  }else if(sigTab==='sent'){
    bodyHtml=sent.length?sent.map(g=>{
      const p=g.peer||{},pid=Number(p.tg_id)||0,isRej=g.status==='rejected';
      return `<div class="greet-row" onclick="openGreetPeerCard(${pid})"><div class="greet-top"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="signal-name-wrap"><span class="m-user-name" data-i18n-user="1">${esc(te('name',p.name||'神秘灵魂'))}</span>${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.created_at))}</span></div><div class="signal-preview-row"><div class="signal-preview">${esc(te('city',p.city||''))}</div><span class="greet-status-tag ${isRej?'rejected':''}">${esc(isRej?t('greet.declined'):t('greet.pending'))}</span></div></div></div></div>`;
    }).join(''):`<div class="empty-hint greet-empty"><div class="empty-ico" aria-hidden="true">${EMPTY_ICO_SENT}</div><div class="empty-msg">${esc(t('signals.sent_empty'))}</div><button type="button" class="oe-btn oe-btn-primary empty-cta" onclick="switchTab('planet')">${esc(t('planet.core_sub'))}</button></div>`;
  }else{
    const exListHtml=exchanged.length?exchanged.map(g=>{
      const p=g.peer||{},pid=Number(p.tg_id)||0;
      const rawU=(typeof g.tg_username==='string'&&g.tg_username.trim())?g.tg_username:((p&&typeof p.tg_username==='string'&&p.tg_username.trim())?p.tg_username:'');
      const uname=sanitizeTgUname(rawU);
      const rowAttrs=uname?` data-uname="${esc(uname)}" onclick="openTelegramUser(this.dataset.uname)"`:` onclick="showToast('greet.peer_no_username')"`;
      const handleHtml=uname?`<div class="greet-handle" data-i18n-user="1">@${esc(uname)}</div>`:`<div class="greet-no-handle">${esc(t('greet.peer_no_username'))}</div>`;
      const actionHtml=uname?`<button class="greet-tg-btn" data-uname="${esc(uname)}" onclick="event.stopPropagation();openTelegramUser(this.dataset.uname)">${esc(t('greet.chat_tg'))}</button>`:`<button class="greet-tg-btn disabled" disabled>${esc(t('greet.no_username'))}</button>`;
      return `<div class="greet-row"${rowAttrs}><div class="greet-top"><div class="avatar" style="background:${safeBg(p.bg)}">${avatarInner(p.avatar,p.avatar_url)}</div><div class="signal-main"><div class="signal-top"><span class="signal-name-wrap"><span class="m-user-name" data-i18n-user="1">${esc(te('name',p.name||'神秘灵魂'))}</span>${gTag(p.gender)}</span><span class="signal-time">${esc(fmtGreetTime(g.responded_at||g.created_at))}</span></div>${handleHtml}</div></div><div class="greet-foot"><div class="greet-ex-actions">${actionHtml}<button class="chat-block-btn" onclick="event.stopPropagation();blockGreetPeer(${pid})">${esc(t('block.btn'))}</button></div></div></div>`;
    }).join(''):`<div class="empty-hint greet-empty"><div class="empty-ico" aria-hidden="true">${EMPTY_ICO_CHAT}</div><div class="empty-msg">${esc(t('signals.exchanged_empty'))}</div><button type="button" class="oe-btn oe-btn-primary empty-cta" onclick="switchTab('planet')">${esc(t('planet.core_sub'))}</button></div>`;
    bodyHtml=`<div class="scam-tip">${esc(t('signals.scam_tip'))}</div>${exListHtml}`;
  }

  document.getElementById('signalsFeed').innerHTML=`${quotaBanner}${noUserBanner}${bodyHtml}`;
}
function blockGreetPeer(tgId){
  const tid=Number(tgId);
  if(!Number.isFinite(tid)||tid<=0)return;
  const greets=state.greets||{};
  const all=[...(greets.exchanged||[]),...(greets.received||[]),...(greets.sent||[])];
  const hit=all.find(g=>g&&g.peer&&Number(g.peer.tg_id)===tid);
  const name=(hit&&hit.peer&&hit.peer.name)||'对方';
  confirmBlockUser('tg_'+tid,tid,name);
}
const DAILY_PROMPT_COUNT=7;
function renderDailyPrompt(){
  const el=document.getElementById('dailyPrompt');if(!el)return;
  const d=new Date(),idx=(d.getFullYear()+(d.getMonth()+1)+d.getDate())%DAILY_PROMPT_COUNT;
  el.textContent=t('daily.prefix',{prompt:t('daily.q'+idx)});
}
window.renderDailyPrompt=renderDailyPrompt;
function renderMe(){
  const p=state.profile;
  const showOwnPhoto=(p.avatarStatus==='pending'||p.avatarStatus==='approved')?p.avatarUrl:'';
  document.getElementById('meAvatar').innerHTML=avatarInner(p.avatar,showOwnPhoto);
  const avStEl=document.getElementById('meAvatarStatus');
  if(avStEl){
    if(p.avatarStatus==='pending'){avStEl.textContent=t('avatar.status_pending');avStEl.className='me-av-status pending';avStEl.style.display='inline-block';}
    else if(p.avatarStatus==='rejected'){avStEl.textContent=t('avatar.status_rejected');avStEl.className='me-av-status rejected';avStEl.style.display='inline-block';}
    else{avStEl.style.display='none';}
  }
  document.getElementById('meName').innerHTML=esc(te('name',p.name))+gTag(p.gender);
  document.getElementById('meMeta').innerHTML=`<span>${esc(te('city',p.city))}</span> · ${esc(te('target_only',p.targetGender||''))}`;
  const bioEl=document.getElementById('meBio');
  if(bioEl){bioEl.textContent=p.bio||'';bioEl.style.display=p.bio?'':'none';}
  const greets=state.greets||{received:[],sent:[],exchanged:[]};
  document.getElementById('statHeard').textContent=state.heardBy.length;
  document.getElementById('statResonance').textContent=(greets.received||[]).length;
  document.getElementById('statSignals').textContent=(greets.exchanged||[]).length;
  const bgEl=document.getElementById('blurGroup');
  if(bgEl)bgEl.innerHTML=state.heardBy.length?state.heardBy.slice(0,3).map(u=>`<div class="blur-av" style="background:${safeBg(u.bg)}">${avatarInner(u.avatar,u.avatarUrl)}</div>`).join(''):'<div class="blur-av" style="background:rgba(148,163,184,.18);color:var(--text-2);margin-left:0">?</div>';
  const tipEl=document.getElementById('meUsernameTip');
  if(tipEl)tipEl.style.display=tgUsername?'none':'block';
  renderDailyPrompt();
  const recBtn=document.getElementById('recBtn');
  if(!isRec){
    document.getElementById('myVoiceIcon').innerHTML=PLAY;
    document.getElementById('myWaveTrack').innerHTML=WH.map(h=>`<span class="w-bar" style="height:${h}px"></span>`).join('');
    document.getElementById('myVoiceTime').textContent=myDur?fmt(myDur):t('me.not_recorded');
    if(recBtn)recBtn.textContent=myDur?t('me.rec_rerecord'):t('me.rec_start');
  }else if(recBtn){
    recBtn.textContent=t('me.rec_stop');
  }
  const vStEl=document.getElementById('meVoiceStatus');
  if(vStEl){
    if(p.voiceStatus==='pending'){vStEl.textContent=t('voice.status_pending');vStEl.className='me-voice-status pending';vStEl.style.display='inline-block';}
    else if(p.voiceStatus==='rejected'){vStEl.textContent=t('voice.status_rejected');vStEl.className='me-voice-status rejected';vStEl.style.display='inline-block';}
    else{vStEl.style.display='none';}
  }
  const visToggle=document.getElementById('meVisToggle');
  const visRow=document.getElementById('meVisRow');
  const isVis=p.isVisible!==false;
  if(visToggle)visToggle.checked=isVis;
  if(visRow)visRow.classList.toggle('paused',!isVis);
}
function onToggleVisibility(inputEl){
  const nextVisible=!!(inputEl&&inputEl.checked);
  haptic('light');
  if(typeof window.ssSetVisibility==='function'){
    window.ssSetVisibility(nextVisible,inputEl);
  }else{
    state.profile.isVisible=nextVisible;
    save();renderMe();
    showToast(nextVisible?'me.matching_resumed_toast':'me.matching_paused_toast');
  }
}
function openHeardList(){
  haptic();
  const body=state.heardBy.length?state.heardBy.map(u=>`<div class="signal-row" style="cursor:default"><div class="avatar" style="background:${safeBg(u.bg)}">${avatarInner(u.avatar,u.avatarUrl)}</div><div class="signal-main"><div class="signal-top"><span class="signal-name-wrap"><span class="m-user-name" data-i18n-user="1">${esc(te('name',u.name))}</span></span><span class="signal-time">${esc(u.time)}</span></div><div class="signal-preview">${esc(t('heard.row_desc'))}</div></div></div>`).join(''):`<div class="empty-hint"><div class="empty-ico" aria-hidden="true">${EMPTY_ICO_WAVE}</div><div class="empty-msg">${esc(t('heard.empty'))}</div><button type="button" class="oe-btn oe-btn-primary empty-cta" onclick="closeModal();switchTab('me')">${esc(t('orbit.empty_record_btn'))}</button></div>`;
  openModal(`<div class="handle"></div><button class="sheet-close" onclick="closeModal()">✕</button><div class="sheet-title">${esc(t('heard.title',{count:state.heardBy.length}))}</div>${body}`,false,()=>openHeardList());
}
const APP2_OK=1;
