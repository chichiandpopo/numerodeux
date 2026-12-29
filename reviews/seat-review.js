/* 좌석 시야 후기 (익명) — Supabase REST
   설정: window.SEAT_REVIEW={url,key,show,grid:'#mapGrid',label:key=>표시이름}
   좌석 요소: grid 안의 .seat (id="S-<key>") */
(function(){
  var C=window.SEAT_REVIEW; if(!C||C.enabled===false) return;
  var TAGS=C.tags||['무대 잘 보임','단차 좋음','가림 있음','배우 가까움','측면 시야'];
  var H={'apikey':C.key,'Content-Type':'application/json'};
  var API=C.url.replace(/\/$/,'')+'/rest/v1/reviews';
  var cache={}; // seat -> [reviews]
  function cid(){try{var v=localStorage.getItem('srv_cid');if(!v){v=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('srv_cid',v);}return v;}catch(e){return 'x'+Math.random();}}
  function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function label(k){return C.label?C.label(k):k;}
  function ago(t){var d=(Date.now()-new Date(t))/1000;if(d<3600)return Math.max(1,Math.round(d/60))+'분 전';if(d<86400)return Math.round(d/3600)+'시간 전';if(d<86400*30)return Math.round(d/86400)+'일 전';var x=new Date(t);return (x.getMonth()+1)+'/'+x.getDate();}

  var css=document.createElement('style');
  css.textContent=
  'body .seat.srv{background:transparent!important;border:1px solid rgba(29,23,18,.28)!important;color:rgba(29,23,18,.55)!important}'+
  'body .seat.srv.hold{background:#f6f6f6!important;color:#bbb!important;border:1px dashed #ccc!important}'+
  'body .seat.srv[data-rv="1"]{background:#ff3b30!important;border-color:#d92a20!important;color:#fff!important;box-shadow:0 0 0 1px rgba(255,255,255,.5)}'+
  'body .seat.srv[data-rv="2"]{background:#ff8a3d!important;border-color:#e86f1f!important;color:#fff!important;box-shadow:0 0 0 1px rgba(255,255,255,.5)}'+
  'body .seat.srv[data-rv="3"]{background:#ffd23f!important;border-color:#e6b50f!important;color:#3a2a00!important;box-shadow:0 0 0 1px rgba(255,255,255,.5)}'+
  'body .seat.srv[data-rv="4"]{background:#5cc9b5!important;border-color:#3aae99!important;color:#fff!important;box-shadow:0 0 0 1px rgba(255,255,255,.5)}'+
  'body .seat.srv[data-rv="5"]{background:#3d7bff!important;border-color:#2a5fd8!important;color:#fff!important;box-shadow:0 0 0 1px rgba(255,255,255,.5)}'+
  'body .seat.srv[data-rv="0"]{position:relative}body .seat.srv[data-rv="0"]::after{content:"";position:absolute;right:-1px;top:-1px;width:4px;height:4px;border-radius:50%;background:#555}'+
  '.srv-legend{display:flex;justify-content:center;align-items:center;gap:3px;margin:2px 0 12px;font-size:11px;font-weight:700;color:var(--srv-ink,#1d1712)}.srv-legend i{display:inline-block;width:22px;height:9px}.srv-legend i:first-of-type{border-radius:5px 0 0 5px}.srv-legend i:last-of-type{border-radius:0 5px 5px 0}.srv-legend span{margin:0 6px;letter-spacing:.5px}.srv-total{text-align:center;font-size:12px;margin:-4px 0 10px;color:var(--srv-ink,#1d1712);opacity:.85}.srv-total b{font-weight:800}.srv-legend i.grad{width:150px;height:10px;border-radius:5px!important;background:linear-gradient(90deg,#ff3b30,#ff8a3d,#ffd23f,#5cc9b5,#3d7bff)}'+
  '#'+'srvOv{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}'+
  '#srvOv .sv{width:100%;max-width:480px;max-height:86vh;overflow:auto;background:var(--srv-bg,#f7e6b5);color:var(--srv-ink,#1d1712);border-radius:16px 16px 0 0;padding:16px 16px 22px;box-shadow:0 -8px 30px rgba(0,0,0,.35);font-size:13px}'+
  '@media(min-width:520px){#srvOv{align-items:center}#srvOv .sv{border-radius:16px}}'+
  '#srvOv .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}#srvOv .hd b{font-size:16px}'+
  '#srvOv .x{border:none;background:none;font-size:20px;color:inherit;cursor:pointer;padding:0 4px}'+
  '#srvOv .sum{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 10px}#srvOv .avg{font-weight:800;font-size:15px}'+
  '#srvOv .chip{display:inline-block;padding:3px 8px;border-radius:999px;border:1px solid currentColor;font-size:11px;opacity:.85;margin:0 2px 2px 0}'+
  '#srvOv .list{border-top:1px solid rgba(0,0,0,.15);margin-top:6px}#srvOv .it{padding:9px 0;border-bottom:1px solid rgba(0,0,0,.1)}'+
  '#srvOv .it .m{font-size:11px;opacity:.7;margin-bottom:3px}#srvOv .it .b{white-space:pre-wrap;word-break:break-all;line-height:1.45}'+
  '#srvOv .empty{padding:12px 0;opacity:.7;text-align:center}'+
  '#srvOv form{margin-top:12px;padding-top:12px;border-top:2px solid rgba(0,0,0,.15)}#srvOv .fl{font-weight:700;margin-bottom:6px}'+
  '#srvOv .stars button{border:none;background:none;font-size:24px;cursor:pointer;padding:0 2px;color:#c9bfa6}#srvOv .stars button.on{color:var(--srv-star,#e0a400)}'+
  '#srvOv .tg{margin:6px 0}#srvOv .tg button{padding:5px 10px;margin:0 4px 5px 0;border-radius:999px;border:1px solid rgba(0,0,0,.35);background:transparent;color:inherit;font-size:12px;cursor:pointer}'+
  '#srvOv .tg button.on{background:var(--srv-ink,#1d1712);color:var(--srv-bg,#f7e6b5);border-color:transparent}'+
  '#srvOv textarea{width:100%;box-sizing:border-box;height:64px;padding:8px;border-radius:8px;border:1px solid rgba(0,0,0,.3);background:rgba(255,255,255,.7);color:inherit;font:inherit;font-size:16px;resize:none}'+
  '#srvOv .cnt{text-align:right;font-size:11px;opacity:.6}#srvOv .sub{width:100%;margin-top:6px;padding:10px;border:none;border-radius:10px;background:var(--srv-ink,#1d1712);color:var(--srv-accent,#f2c230);font-weight:800;font-size:14px;cursor:pointer}'+
  '.srv-cats{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;margin:0 0 10px}.srv-cats button{display:inline-flex;align-items:center;gap:3px;padding:2px 7px 2px 2px;border-radius:999px;border:1px solid var(--srv-ink,#1d1712);background:rgba(255,255,255,.55);color:var(--srv-ink,#1d1712);font:inherit;font-size:10px;font-weight:500;cursor:pointer;white-space:nowrap}.srv-cats button i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;min-width:15px;height:15px;padding:0 3px;box-sizing:border-box;border-radius:999px;font-weight:700;background:var(--srv-ink,#1d1712);color:var(--srv-accent,#f2c230);font-size:9px}.srv-cats button.nb{padding-left:7px}.srv-cats button small{font-weight:600;opacity:.6;font-size:10.5px}'+
  '#srvOv .srt{display:flex;gap:4px;margin:0 0 4px}#srvOv .srt button{padding:3px 9px;border-radius:999px;border:1px solid rgba(0,0,0,.3);background:transparent;color:inherit;font:inherit;font-size:11px;cursor:pointer}#srvOv .srt button.on{background:var(--srv-ink,#1d1712);color:var(--srv-bg,#f7e6b5);border-color:transparent}'+
  '#srvOv .sk{display:inline-block;padding:1px 7px;margin-right:6px;border-radius:6px;background:var(--srv-ink,#1d1712);color:var(--srv-accent,#f2c230);font-weight:800;font-size:11px;cursor:pointer;opacity:1}'+
  '#srvOv .sub:disabled{opacity:.5}#srvOv .msg{font-size:12px;margin-top:6px;text-align:center}#srvOv .note{font-size:10.5px;opacity:.6;margin-top:6px;text-align:center}';
  document.head.appendChild(css);

  var STOPS=[[255,59,48],[255,138,61],[255,210,63],[92,201,181],[61,123,255]];
  function mix(v){v=Math.min(5,Math.max(1,v))-1;var i=Math.min(3,Math.floor(v)),t=v-i,a=STOPS[i],b=STOPS[i+1];return a.map(function(x,k){return Math.round(x+(b[k]-x)*t);});}
  function paint(el,avg){var c=mix(avg),d=c.map(function(x){return Math.round(x*.85);});var lum=(c[0]*.299+c[1]*.587+c[2]*.114);
    el.style.setProperty('background','rgb('+c+')','important');el.style.setProperty('border-color','rgb('+d+')','important');el.style.setProperty('color',lum>170?'#3a2a00':'#fff','important');el.title=label(el.id.replace(/^S-/,''))+' · 평균 ★'+avg.toFixed(1);}
  function unpaint(el){['background','border-color','color'].forEach(function(p){el.style.removeProperty(p);});}
  function loadAll(){
    return fetch(API+'?select=seat,rating&show=eq.'+encodeURIComponent(C.show),{headers:H}).then(function(r){return r.ok?r.json():[];}).then(function(rows){
      var sum={},n={},has={};rows.forEach(function(r){has[r.seat]=1;if(r.rating){sum[r.seat]=(sum[r.seat]||0)+r.rating;n[r.seat]=(n[r.seat]||0)+1;}});
      var tc=document.getElementById('srvTotal');if(tc)tc.innerHTML='후기 <b>'+rows.length+'</b>개 · <b>'+Object.keys(has).length+'</b>석';
      document.querySelectorAll(C.grid+' .seat').forEach(function(el){var k=el.id.replace(/^S-/,'');el.classList.add('srv');
        if(has[k]){el.dataset.rv=n[k]?Math.min(5,Math.max(1,Math.round(sum[k]/n[k]))):0;if(n[k])paint(el,sum[k]/n[k]);else unpaint(el);}else{delete el.dataset.rv;unpaint(el);}});
    }).catch(function(){});
  }
  function loadSeat(k){
    return fetch(API+'?select=rating,tags,body,created_at&show=eq.'+encodeURIComponent(C.show)+'&seat=eq.'+encodeURIComponent(k)+'&order=created_at.desc&limit=100',{headers:H})
      .then(function(r){if(!r.ok)throw 0;return r.json();});
  }
  function render(k,list){
    var ov=document.getElementById('srvOv');if(!ov)return;var body=ov.querySelector('.body');
    if(list===null){body.innerHTML='<div class="empty">불러오는 중…</div>';return;}
    if(list===false){body.innerHTML='<div class="empty">후기를 불러오지 못했어요. 잠시 후 다시 시도해주세요.</div>';return;}
    var h='';
    if(list.length){
      var rs=list.filter(function(x){return x.rating;}),avg=rs.length?(rs.reduce(function(a,x){return a+x.rating;},0)/rs.length):0;
      var tc={};list.forEach(function(x){(x.tags||[]).forEach(function(t){tc[t]=(tc[t]||0)+1;});});
      h+='<div class="sum">'+(rs.length?'<span class="avg">★ '+avg.toFixed(1)+'</span>':'')+'<span>후기 '+list.length+'개</span></div>';
      var tk=Object.keys(tc).sort(function(a,b){return tc[b]-tc[a];});
      if(tk.length)h+='<div>'+tk.map(function(t){return '<span class="chip">'+esc(t)+' '+tc[t]+'</span>';}).join('')+'</div>';
      h+='<div class="list">'+list.map(function(x){return '<div class="it"><div class="m">'+(x.rating?'★'.repeat(x.rating)+' · ':'')+ago(x.created_at)+((x.tags||[]).length?' · '+x.tags.map(esc).join(', '):'')+'</div>'+(x.body?'<div class="b">'+esc(x.body)+'</div>':'')+'</div>';}).join('')+'</div>';
    }else h+='<div class="empty">아직 후기가 없어요. 첫 후기를 남겨주세요!</div>';
    body.innerHTML=h;
  }
  function open(k){
    var old=document.getElementById('srvOv');if(old)old.remove();
    var ov=document.createElement('div');ov.id='srvOv';
    ov.innerHTML='<div class="sv" role="dialog" aria-label="좌석 후기"><div class="hd"><b>'+esc(label(k))+' 시야 후기</b><button class="x" aria-label="닫기">✕</button></div><div class="body"></div>'+
      '<form><div class="fl">후기 남기기 (익명) · 별점 필수</div><div class="stars">'+[1,2,3,4,5].map(function(i){return '<button type="button" data-v="'+i+'">★</button>';}).join('')+'</div>'+
      '<div class="tg">'+TAGS.map(function(t){return '<button type="button">'+esc(t)+'</button>';}).join('')+'</div>'+
      '<textarea maxlength="100" placeholder="시야·단차·가림 등 짧게 (100자)"></textarea><div class="cnt">0/100</div>'+
      '<button class="sub" type="submit">등록</button><div class="msg"></div><div class="note">익명으로 등록돼요 · 1분에 한 번 작성 가능</div></form></div>';
    document.body.appendChild(ov);
    var rating=0,tags=[];
    ov.onclick=function(e){if(e.target===ov)ov.remove();};
    ov.querySelector('.x').onclick=function(){ov.remove();};
    var st=ov.querySelectorAll('.stars button');
    st.forEach(function(b){b.onclick=function(){rating=+b.dataset.v;st.forEach(function(x){x.classList.toggle('on',+x.dataset.v<=rating);});};});
    ov.querySelectorAll('.tg button').forEach(function(b){b.onclick=function(){var t=b.textContent;var i=tags.indexOf(t);if(i>-1)tags.splice(i,1);else tags.push(t);b.classList.toggle('on',i<0);};});
    var ta=ov.querySelector('textarea'),cnt=ov.querySelector('.cnt'),msg=ov.querySelector('.msg'),sub=ov.querySelector('.sub');
    ta.oninput=function(){cnt.textContent=ta.value.length+'/100';};
    ov.querySelector('form').onsubmit=function(e){
      e.preventDefault();var body=ta.value.trim();
      if(!rating){msg.textContent='시야 별점(★)을 선택해주세요';return;}
      sub.disabled=true;msg.textContent='등록 중…';
      fetch(API,{method:'POST',headers:Object.assign({'Prefer':'return=minimal'},H),body:JSON.stringify({show:C.show,seat:k,rating:rating||null,tags:tags,body:body||null,client_id:cid()})})
        .then(function(r){if(r.ok)return;return r.text().then(function(t){throw t;});})
        .then(function(){msg.textContent='등록됐어요! 고마워요 🙏';ta.value='';cnt.textContent='0/100';rating=0;tags=[];st.forEach(function(x){x.classList.remove('on');});ov.querySelectorAll('.tg button').forEach(function(x){x.classList.remove('on');});
          loadAll();return loadSeat(k).then(function(l){render(k,l);});})
        .catch(function(t){msg.textContent=/too fast/.test(String(t))?'1분 뒤에 다시 남길 수 있어요':'등록에 실패했어요. 잠시 후 다시 시도해주세요';})
        .then(function(){sub.disabled=false;});
    };
    render(k,null);loadSeat(k).then(function(l){render(k,l);}).catch(function(){render(k,false);});
  }
  var CATS=C.cats||[];
  function catOf(k){for(var i=0;i<CATS.length;i++){if(CATS[i].pre.some(function(p){return k.indexOf(p)===0;}))return CATS[i];}return null;}
  function catLabel(k){var c=catOf(k);return (c&&c.prefix?c.prefix:'')+label(k);}
  function openCat(c){
    var old=document.getElementById('srvOv');if(old)old.remove();
    var ov=document.createElement('div');ov.id='srvOv';
    ov.innerHTML='<div class="sv" role="dialog" aria-label="구역별 후기"><div class="hd"><b>'+esc(c.name)+' 후기 모아보기</b><button class="x" aria-label="닫기">✕</button></div><div class="body"><div class="empty">불러오는 중…</div></div></div>';
    document.body.appendChild(ov);
    ov.onclick=function(e){if(e.target===ov)ov.remove();};ov.querySelector('.x').onclick=function(){ov.remove();};
    var body=ov.querySelector('.body'),sort='new',list=[];
    function draw(){
      if(!list.length){body.innerHTML='<div class="empty">아직 이 구역 후기가 없어요.</div>';return;}
      var rs=list.filter(function(x){return x.rating;}),avg=rs.length?rs.reduce(function(a,x){return a+x.rating;},0)/rs.length:0,seats={},tc={};
      list.forEach(function(x){seats[x.seat]=1;(x.tags||[]).forEach(function(t){tc[t]=(tc[t]||0)+1;});});
      var L=list.slice();if(sort==='hi')L.sort(function(a,b){return (b.rating||0)-(a.rating||0)||new Date(b.created_at)-new Date(a.created_at);});else if(sort==='lo')L.sort(function(a,b){return (a.rating||9)-(b.rating||9)||new Date(b.created_at)-new Date(a.created_at);});
      var tk=Object.keys(tc).sort(function(a,b){return tc[b]-tc[a];});
      body.innerHTML='<div class="sum">'+(rs.length?'<span class="avg">★ '+avg.toFixed(1)+'</span>':'')+'<span>후기 '+list.length+'개 · '+Object.keys(seats).length+'석</span></div>'+
        (tk.length?'<div>'+tk.map(function(t){return '<span class="chip">'+esc(t)+' '+tc[t]+'</span>';}).join('')+'</div>':'')+
        '<div class="srt" style="margin-top:8px">'+[['new','최신순'],['hi','별점 높은순'],['lo','별점 낮은순']].map(function(o){return '<button type="button" data-s="'+o[0]+'"'+(sort===o[0]?' class="on"':'')+'>'+o[1]+'</button>';}).join('')+'</div>'+
        '<div class="list">'+L.map(function(x){return '<div class="it"><div class="m"><span class="sk" data-k="'+esc(x.seat)+'">'+esc(catLabel(x.seat))+'</span>'+(x.rating?'★'.repeat(x.rating)+' · ':'')+ago(x.created_at)+((x.tags||[]).length?' · '+x.tags.map(esc).join(', '):'')+'</div>'+(x.body?'<div class="b">'+esc(x.body)+'</div>':'')+'</div>';}).join('')+'</div>';
      body.querySelectorAll('.srt button').forEach(function(b){b.onclick=function(){sort=b.dataset.s;draw();};});
      body.querySelectorAll('.sk').forEach(function(b){b.onclick=function(){open(b.dataset.k);};});
    }
    fetch(API+'?select=seat,rating,tags,body,created_at&show=eq.'+encodeURIComponent(C.show)+'&order=created_at.desc&limit=3000',{headers:H})
      .then(function(r){if(!r.ok)throw 0;return r.json();})
      .then(function(rows){list=rows.filter(function(x){return catOf(x.seat)===c;});draw();})
      .catch(function(){body.innerHTML='<div class="empty">후기를 불러오지 못했어요. 잠시 후 다시 시도해주세요.</div>';});
  }
  document.addEventListener('click',function(e){
    var el=e.target.closest&&e.target.closest(C.grid+' .seat');
    if(!el||el.classList.contains('hold'))return;
    open(el.id.replace(/^S-/,''));
  });
  var lg=document.querySelector(C.legend||'.srv-hint');if(lg)lg.insertAdjacentHTML('beforebegin','<div class="srv-legend"><span>시야 ★1</span><i style="background:#ff3b30"></i><i style="background:#ff8a3d"></i><i style="background:#ffd23f"></i><i style="background:#5cc9b5"></i><i style="background:#3d7bff"></i><span>★5</span></div><div id="srvTotal" class="srv-total"></div>'+(CATS.length?'<div class="srv-cats">'+CATS.map(function(c,i){return '<button type="button" data-c="'+i+'"'+(c.badge?'':' class="nb"')+'>'+(c.badge?'<i>'+esc(c.badge)+'</i>':'')+esc(c.name)+'</button>';}).join('')+'</div>':''));
  document.querySelectorAll('.srv-cats button').forEach(function(b){b.onclick=function(){openCat(CATS[+b.dataset.c]);};});
  var tries=0;(function wait(){if(document.querySelector(C.grid+' .seat'))loadAll();else if(tries++<40)setTimeout(wait,250);})();
  window.SEAT_REVIEW.refresh=loadAll;
})();
