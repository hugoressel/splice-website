/* SPLICE · immersion commune à toutes les pages
   1. Musique d'ambiance qui continue d'une page à l'autre (position et état gardés le temps de la visite).
   2. Défilement fluide (Lenis) sur ordinateur, désactivé en mouvement réduit et au tactile.
   3. Préchargement des pages internes au survol pour des changements de page quasi instantanés. */
(function(){
  'use strict';
  var L=(document.documentElement.lang||'fr').slice(0,2);
  var T={fr:['Activer la musique d’ambiance','Couper la musique d’ambiance'],en:['Turn on ambient music','Turn off ambient music'],lb:['Hannergrondmusek uschalten','Hannergrondmusek ausschalten'],de:['Hintergrundmusik einschalten','Hintergrundmusik ausschalten'],nl:['Achtergrondmuziek aanzetten','Achtergrondmuziek uitzetten'],pt:['Ligar a música ambiente','Desligar a música ambiente'],es:['Activar la música ambiental','Desactivar la música ambiental'],it:['Attiva la musica di sottofondo','Disattiva la musica di sottofondo']}[L]||['Activer la musique d’ambiance','Couper la musique d’ambiance'];
  var PREF='splice-musique', STATE='splice-musique-etat', VOL=.35;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Musique ---------- */
  var a=document.getElementById('musAudio'), b=document.getElementById('musBtn');
  if(!a){a=document.createElement('audio');a.id='musAudio';a.loop=true;a.preload='auto';a.src='/assets/musique-ambiance.mp3';document.body.appendChild(a);}
  else{a.preload='auto';}
  if(!b){
    b=document.createElement('button');b.type='button';b.className='mus-btn';b.id='musBtn';
    b.innerHTML='<svg class="on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4 4 0 010 6"/><path d="M18 6.5a7.5 7.5 0 010 11"/></svg><svg class="off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
    document.body.appendChild(b);
  }
  var fade=null, wanted=false, armed=false;
  function get(k,s){try{return (s?sessionStorage:localStorage).getItem(k);}catch(e){return null;}}
  function set(k,v,s){try{(s?sessionStorage:localStorage).setItem(k,v);}catch(e){}}
  function ui(on){b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',on?T[1]:T[0]);b.classList.toggle('playing',on);}
  function ramp(to,ms,done){
    clearInterval(fade); var from=a.volume, t0=performance.now();
    fade=setInterval(function(){var k=Math.min(1,(performance.now()-t0)/ms);a.volume=Math.max(0,Math.min(1,from+(to-from)*k));if(k>=1){clearInterval(fade);if(done)done();}},30);
  }
  function save(){
    if(isNaN(a.duration)&&!a.currentTime){set(STATE,JSON.stringify({on:wanted,t:0,at:Date.now()}),1);return;}
    set(STATE,JSON.stringify({on:wanted&&!a.paused,t:a.currentTime||0,at:Date.now()}),1);
  }
  function arm(){ /* lecture refusée par le navigateur : on reprend au premier geste du visiteur */
    if(armed)return; armed=true;
    var go=function(){disarm(); if(wanted)start(true);};
    var disarm=function(){armed=false;['pointerdown','keydown','touchstart'].forEach(function(e){removeEventListener(e,go,true);});};
    ['pointerdown','keydown','touchstart'].forEach(function(e){addEventListener(e,go,true);});
  }
  function start(soft){
    wanted=true; a.volume=0;
    var p=a.play();
    var ok=function(){ui(true);ramp(VOL,soft?900:600);save();};
    if(p&&p.then)p.then(ok).catch(function(){ui(false);arm();}); else ok();
  }
  function stop(){wanted=false;ui(false);ramp(0,350,function(){a.pause();save();});}
  b.addEventListener('click',function(e){
    e.stopPropagation();
    if(a.paused||!wanted){set(PREF,'on');start();} else {set(PREF,'off');stop();}
  });
  window.SPLICE_MUSIC={start:function(){if(get(PREF)!=='off')start();},stop:stop,isOn:function(){return wanted&&!a.paused;}};
  /* reprise après un changement de page : même morceau, au même endroit, avec un fondu */
  var st=null; try{st=JSON.parse(get(STATE,1)||'null');}catch(e){}
  ui(false);
  if(st&&st.on&&get(PREF)!=='off'){
    var resume=function(){
      var d=a.duration, t=(st.t||0)+Math.max(0,(Date.now()-st.at)/1000);
      if(d&&isFinite(d))t=t%d;
      try{a.currentTime=t;}catch(e){}
      start(true);
    };
    wanted=true;
    if(a.readyState>=1)resume(); else a.addEventListener('loadedmetadata',resume,{once:true});
    a.load&&a.readyState===0&&a.load();
  }
  setInterval(function(){if(!a.paused)save();},1000);
  addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){if(!a.paused){save();a.pause();a.dataset.hid='1';}}
    else if(a.dataset.hid==='1'){delete a.dataset.hid;if(wanted)start(true);}
  });
  /* on baisse le son juste avant de quitter la page : la coupure devient un fondu */
  document.addEventListener('click',function(e){
    var l=e.target.closest&&e.target.closest('a[href]'); if(!l||a.paused)return;
    if(l.target==='_blank'||e.metaKey||e.ctrlKey||e.shiftKey)return;
    var u=new URL(l.href,location.href); if(u.origin!==location.origin)return;
    if(u.pathname===location.pathname&&u.hash)return;
    save(); ramp(VOL*.4,180);
  },true);

  /* ---------- 2. Défilement fluide ---------- */
  var fine=matchMedia('(pointer:fine)').matches;
  if(!reduce&&fine&&window.Lenis){
    try{
      var lenis=new Lenis({lerp:.085,wheelMultiplier:1,smoothWheel:true,anchors:{offset:-(function(){var cs=getComputedStyle(document.documentElement),n=parseInt(cs.getPropertyValue('--nav-h'))||70,sub=document.querySelector('.subnav')?(parseInt(cs.getPropertyValue('--sub-h'))||56):0,lb=document.querySelector('.lang-bar')?36:0;return n+sub+lb+10;})()}});
      window.SPLICE_LENIS=lenis;
      (function raf(t){lenis.raf(t);requestAnimationFrame(raf);})(performance.now());
      /* les zones qui défilent elles-mêmes (menus, sous-navigation) gardent leur défilement natif */
      document.querySelectorAll('.subnav,.nav-mobile,textarea,select').forEach(function(n){n.setAttribute('data-lenis-prevent','');});
    }catch(e){}
  }

  /* ---------- 3. Préchargement au survol ---------- */
  if(HTMLScriptElement.supports&&HTMLScriptElement.supports('speculationrules')){
    var s=document.createElement('script');s.type='speculationrules';
    s.textContent=JSON.stringify({prefetch:[{where:{and:[{href_matches:'/*'},{not:{href_matches:'/assets/*'}}]},eagerness:'moderate'}]});
    document.head.appendChild(s);
  }
})();
