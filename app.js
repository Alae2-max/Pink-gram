/* Pinkgram — single-file SPA logic (Vanilla JS, LocalStorage only) */
(function(){
'use strict';

// ---------- Data layer ----------
const K = {user:'pg_user',posts:'pg_posts',stories:'pg_stories',chats:'pg_chats',notifs:'pg_notifs',settings:'pg_settings',likes:'pg_likes',drafts:'pg_drafts'};
const NAMES=['sara','yasmine','amine','lina','omar','nour','hiba','ilyas','maya','zayd','rania','adam'];
const CAPS=['يوم جميل ✨','قهوة الصباح ☕','لحظات لا تُنسى','#وردي #جمال','رحلة قصيرة','ابتسم للحياة','أجواء اليوم 🌸','#pinkgram','منشور جديد'];
const HASH=['#pink','#style','#travel','#food','#music','#art','#nature','#photo'];
const rand=a=>a[Math.floor(Math.random()*a.length)];
const uid=()=>Math.random().toString(36).slice(2,10);
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));

function seed(){
  if(!localStorage.getItem(K.posts)){
    set(K.posts, Array.from({length:12}).map((_,i)=>({
      id:uid(),user:rand(NAMES),time:Date.now()-i*3600e3*3,
      caption:rand(CAPS)+' '+rand(HASH),
      likes:Math.floor(Math.random()*900)+10,
      comments:[{user:rand(NAMES),text:'رائع 😍'},{user:rand(NAMES),text:'أحببته!'}],
      media:i%4
    })));
  }
  if(!localStorage.getItem(K.stories)) set(K.stories, NAMES.slice(0,8).map(n=>({id:uid(),user:n,seen:false})));
  if(!localStorage.getItem(K.chats)) set(K.chats, NAMES.slice(0,6).map(n=>({
    id:uid(),user:n,messages:[{from:n,text:'أهلاً 👋',t:Date.now()-3600e3},{from:'me',text:'أهلاً بك!',t:Date.now()-3500e3}]
  })));
  if(!localStorage.getItem(K.notifs)){
    const kinds=['like','comment','follow','mention'];
    set(K.notifs, Array.from({length:14}).map((_,i)=>({id:uid(),user:rand(NAMES),kind:rand(kinds),t:Date.now()-i*3600e3*5})));
  }
  if(!localStorage.getItem(K.settings)) set(K.settings,{dark:false,reduce:false,priv:false,status:true});
}
seed();

// ---------- UI helpers ----------
const toast=msg=>{const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>t.classList.remove('show'),1800)};
const modal=html=>{const b=document.createElement('div');b.className='modal-back';b.innerHTML=`<div class="modal glass">${html}</div>`;b.addEventListener('click',e=>{if(e.target===b)b.remove()});document.getElementById('modalRoot').appendChild(b);return b};
const gradientBg=s=>{const h=(s*47)%360;return `linear-gradient(${(s*57)%360}deg,hsl(${h} 90% 82%),hsl(${(h+40)%360} 85% 65%))`};
const avatarBg=n=>{let s=0;for(const c of n)s=(s*31+c.charCodeAt(0))%360;return `linear-gradient(135deg,hsl(${s} 90% 85%),hsl(${(s+30)%360} 85% 65%))`};
const timeAgo=t=>{const m=Math.floor((Date.now()-t)/60000);if(m<60)return m+'د';const h=Math.floor(m/60);if(h<24)return h+'س';return Math.floor(h/24)+'ي'};

// Apply theme
const s=get(K.settings,{});
if(s.dark)document.documentElement.setAttribute('data-theme','dark');

// ---------- Router ----------
const routes={feed:renderFeed,explore:renderExplore,reels:renderReels,messages:renderMessages,notifications:renderNotifications,profile:renderProfile,create:renderCreate,settings:renderSettings};

function router(){
  const user=get(K.user);
  const authView=document.getElementById('view-auth');
  const app=document.getElementById('app');
  if(!user){authView.classList.add('active');app.classList.add('hidden');return}
  authView.classList.remove('active');app.classList.remove('hidden');

  let hash=(location.hash||'#/feed').replace('#/','');
  if(!routes[hash])hash='feed';
  document.querySelectorAll('.bottombar a').forEach(a=>a.classList.toggle('active',a.dataset.nav===hash));
  const tpl=document.getElementById('tpl-'+hash);
  const root=document.getElementById('viewRoot');
  root.innerHTML='';
  root.appendChild(tpl.content.cloneNode(true));
  routes[hash]();
}
window.addEventListener('hashchange',router);

// ---------- Auth ----------
function signIn(u){set(K.user,u);toast('مرحبًا '+u.name+' 👋');location.hash='#/feed';setTimeout(router,50)}
document.getElementById('googleBtn').addEventListener('click',()=>{
  const m=modal(`<h3 style="margin-bottom:8px">اختيار حساب Google</h3>
    <p style="color:var(--muted);font-size:13px;margin-bottom:14px">محاكاة محلية</p>
    <div style="display:grid;gap:8px;text-align:right">
      <button class="btn-ghost g-pick" data-n="Sara Bennani" data-e="sara.b@gmail.com">Sara Bennani — sara.b@gmail.com</button>
      <button class="btn-ghost g-pick" data-n="Amine Ait" data-e="amine.ait@gmail.com">Amine Ait — amine.ait@gmail.com</button>
      <button class="btn-ghost g-pick" data-n="Lina R." data-e="lina.r@gmail.com">Lina R. — lina.r@gmail.com</button>
    </div>`);
  m.querySelectorAll('.g-pick').forEach(b=>b.addEventListener('click',()=>{
    signIn({username:b.dataset.n.split(' ')[0].toLowerCase(),name:b.dataset.n,email:b.dataset.e,bio:'مستخدم Pinkgram ✨',provider:'google'});
  }));
});
document.getElementById('localForm').addEventListener('submit',e=>{
  e.preventDefault();const fd=new FormData(e.target);
  const u=(fd.get('username')||'').trim(),m=(fd.get('email')||'').trim();
  if(u.length<2||!/^\S+@\S+\.\S+$/.test(m)){toast('تحقق من البيانات');return}
  signIn({username:u,name:u,email:m,bio:'مستخدم Pinkgram ✨',provider:'local'});
});

// ---------- Views ----------
function renderFeed(){
  const stories=get(K.stories,[]);
  const sc=document.getElementById('stories');
  sc.innerHTML=`<div class="story"><div class="story-ring"><div style="background:${avatarBg('me')}"></div></div><span>قصتك</span></div>`+
    stories.map(s=>`<div class="story"><div class="story-ring"><div style="background:${avatarBg(s.user)}"></div></div><span>${s.user}</span></div>`).join('');

  const posts=get(K.posts,[]);
  const likes=get(K.likes,{});
  const wrap=document.getElementById('posts');
  wrap.innerHTML=posts.map(p=>{
    const liked=!!likes[p.id];
    const media=p.dataUrl?`<div class="post-media" style="background:#000 center/cover"><img src="${p.dataUrl}" style="width:100%;height:100%;object-fit:cover"/></div>`:`<div class="post-media" style="background:${gradientBg(p.media+p.user.length)}"></div>`;
    return `<article class="post glass" data-id="${p.id}">
      <div class="post-head"><div class="avatar" style="background:${avatarBg(p.user)}"></div><div class="u"><b>${p.user}</b><small>${timeAgo(p.time)}</small></div><button>⋯</button></div>
      ${media}
      <div class="post-actions">
        <button class="like ${liked?'liked':''}">♥</button>
        <button>💬</button><button>➤</button><div class="spacer"></div><button class="save">🔖</button>
      </div>
      <div class="post-meta">
        <div class="likes">${p.likes+(liked?1:0)} إعجاب</div>
        <div class="cap"><b>${p.user}</b> ${p.caption.replace(/(#\w+)/g,'<span class="hash">$1</span>')}</div>
        <div class="cmt-count">عرض جميع التعليقات (${p.comments.length})</div>
      </div>
    </article>`;
  }).join('');
  wrap.querySelectorAll('.post').forEach(el=>{
    const id=el.dataset.id;
    el.querySelector('.like').addEventListener('click',e=>{
      const L=get(K.likes,{});L[id]=!L[id];set(K.likes,L);
      e.currentTarget.classList.toggle('liked',L[id]);
      const likesEl=el.querySelector('.likes');
      const p=get(K.posts,[]).find(x=>x.id===id);
      likesEl.textContent=(p.likes+(L[id]?1:0))+' إعجاب';
      if(L[id]){const b=document.createElement('div');b.className='heart-burst';b.textContent='♥';el.querySelector('.post-media').appendChild(b);setTimeout(()=>b.remove(),700)}
    });
    el.querySelector('.post-media').addEventListener('dblclick',()=>el.querySelector('.like').click());
  });
}

function renderExplore(){
  const tags=['الكل','#pink','#style','#travel','#food','#music','#art','#nature'];
  document.getElementById('chips').innerHTML=tags.map((t,i)=>`<div class="chip ${i===0?'active':''}">${t}</div>`).join('');
  document.querySelectorAll('#chips .chip').forEach(c=>c.addEventListener('click',()=>{document.querySelectorAll('#chips .chip').forEach(x=>x.classList.remove('active'));c.classList.add('active')}));
  const shapes=['a','b','c','d'];
  document.getElementById('masonry').innerHTML=Array.from({length:24}).map((_,i)=>`<div class="cell"><div class="m ${shapes[i%4]}" style="background:${gradientBg(i+3)}"></div></div>`).join('');
}

function renderReels(){
  const r=document.getElementById('reels');
  r.innerHTML=Array.from({length:6}).map((_,i)=>`<div class="reel">
    <div class="info"><b>${rand(NAMES)}</b><p>${rand(CAPS)} ${rand(HASH)}</p><div class="music">🎵 صوت أصلي</div></div>
    <div class="side"><button>♥</button><span>${100+i*23}</span><button>💬</button><span>${10+i*3}</span><button>➤</button></div>
  </div>`).join('');
}

function renderMessages(){
  const chats=get(K.chats,[]);
  const list=document.getElementById('chatList');
  list.innerHTML=chats.map((c,i)=>`<div class="row ${i===0?'active':''}" data-id="${c.id}">
    <div class="avatar" style="background:${avatarBg(c.user)}"></div>
    <div><b>${c.user}</b><small>${c.messages[c.messages.length-1].text.slice(0,30)}</small></div>
  </div>`).join('');
  let active=chats[0];
  function open(c){active=c;document.getElementById('chatHead').textContent=c.user;
    document.getElementById('chatBody').innerHTML=c.messages.map(m=>`<div class="msg ${m.from==='me'?'me':'them'}">${m.text}</div>`).join('');
    document.getElementById('chatBody').scrollTop=1e9;
  }
  if(active)open(active);
  list.querySelectorAll('.row').forEach(r=>r.addEventListener('click',()=>{list.querySelectorAll('.row').forEach(x=>x.classList.remove('active'));r.classList.add('active');open(chats.find(x=>x.id===r.dataset.id))}));
  document.getElementById('chatForm').addEventListener('submit',e=>{
    e.preventDefault();const inp=document.getElementById('chatInput');const t=inp.value.trim();if(!t||!active)return;
    active.messages.push({from:'me',text:t,t:Date.now()});set(K.chats,chats);inp.value='';open(active);
    setTimeout(()=>{active.messages.push({from:active.user,text:'👍 '+rand(['تمام','واو','فهمت','رائع'])+' !',t:Date.now()});set(K.chats,chats);open(active)},900);
  });
}

function renderNotifications(){
  const items=get(K.notifs,[]);
  const label=k=>({like:'أعجب بمنشورك',comment:'علّق على منشورك',follow:'بدأ بمتابعتك',mention:'أشار إليك'})[k];
  const render=arr=>arr.map(n=>`<li><div class="avatar" style="background:${avatarBg(n.user)}"></div><p><b>${n.user}</b> ${label(n.kind)}</p><small>${timeAgo(n.t)}</small><div class="thumb"></div></li>`).join('');
  const day=24*3600e3;
  document.getElementById('notifToday').innerHTML=render(items.filter(n=>Date.now()-n.t<day));
  document.getElementById('notifWeek').innerHTML=render(items.filter(n=>Date.now()-n.t>=day));
}

function renderProfile(){
  const u=get(K.user);
  document.getElementById('pAvatar').style.background=avatarBg(u.username);
  document.getElementById('pName').textContent=u.name;
  document.getElementById('pBio').textContent=u.bio||'';
  const mine=get(K.posts,[]).filter(p=>p.user===u.username);
  document.getElementById('pPosts').textContent=mine.length;
  document.getElementById('highlights').innerHTML=['رحلات','طعام','فن','عائلة','مفضلة'].map(h=>`<div class="h"><div class="ring"></div><span>${h}</span></div>`).join('');
  const all=get(K.posts,[]);
  document.getElementById('pGrid').innerHTML=all.slice(0,18).map((p,i)=>`<div class="c" style="background:${p.dataUrl?`#000 url(${p.dataUrl}) center/cover`:gradientBg(i+7)}"></div>`).join('');
  document.getElementById('logoutBtn').addEventListener('click',()=>{localStorage.removeItem(K.user);router()});
  document.getElementById('editBtn').addEventListener('click',()=>toast('التعديل قريبًا'));
}

function renderCreate(){
  let dataUrl=null;
  const drop=document.getElementById('drop'),file=document.getElementById('file'),inner=document.getElementById('dropInner'),cap=document.getElementById('caption');
  drop.addEventListener('click',()=>file.click());
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.style.borderColor='var(--pink-500)'});
  drop.addEventListener('dragleave',()=>drop.style.borderColor='');
  drop.addEventListener('drop',e=>{e.preventDefault();drop.style.borderColor='';if(e.dataTransfer.files[0])read(e.dataTransfer.files[0])});
  file.addEventListener('change',()=>{if(file.files[0])read(file.files[0])});
  function read(f){if(!f.type.startsWith('image/')){toast('صورة فقط');return}const r=new FileReader();r.onload=()=>{dataUrl=r.result;inner.innerHTML=`<img src="${dataUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:14px"/>`};r.readAsDataURL(f)}
  document.getElementById('draftBtn').addEventListener('click',()=>{const d=get(K.drafts,[]);d.push({id:uid(),caption:cap.value,dataUrl,t:Date.now()});set(K.drafts,d);toast('حُفظت كمسودة')});
  document.getElementById('publishBtn').addEventListener('click',()=>{
    if(!dataUrl&&!cap.value.trim()){toast('أضف صورة أو نصًا');return}
    const me=get(K.user);const posts=get(K.posts,[]);
    posts.unshift({id:uid(),user:me.username,time:Date.now(),caption:cap.value||'منشور جديد',likes:0,comments:[],media:0,dataUrl});
    set(K.posts,posts);toast('تم النشر ✨');location.hash='#/feed';
  });
}

function renderSettings(){
  const st=get(K.settings,{});
  ['dark','reduce','priv','status'].forEach(k=>{
    const el=document.getElementById('set'+k[0].toUpperCase()+k.slice(1));
    el.checked=!!st[k];
    el.addEventListener('change',()=>{st[k]=el.checked;set(K.settings,st);
      if(k==='dark')document.documentElement.setAttribute('data-theme',el.checked?'dark':'');
      toast('حُفظ');
    });
  });
  document.getElementById('clearBtn').addEventListener('click',()=>{if(confirm('مسح كل البيانات المحلية؟')){localStorage.clear();location.reload()}});
  document.getElementById('logoutBtn2').addEventListener('click',()=>{localStorage.removeItem(K.user);router()});
}

// Init
if(!location.hash)location.hash='#/feed';
router();
})();
