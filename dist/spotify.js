'use strict';
(() => {
 const get=id=>document.getElementById(id);
 const panel=get('asterSpotifyAccount');
 if (!panel) return;
 const form=get('asterSpotifyAuthForm'), input=get('asterSpotifyClient'), connect=get('asterSpotifyConnect');
 const status=get('asterSpotifyAuthStatus'), session=get('asterSpotifySession'), now=get('asterSpotifyNowPlaying');
 const refresh=get('asterSpotifyRefresh'), disconnect=get('asterSpotifyDisconnect');
 const officialOrigin='https://prism-desk.alluringcairn32.chatgpt.site';
 const redirect=officialOrigin+'/';
 const storageKey='aster.spotify.pkce.v1', marker='aster_spotify_', ttl=10*60*1000;
 const scope='user-read-currently-playing';
 const supports=location.origin===officialOrigin && Boolean(window.crypto?.subtle);
 const validClient=s=>typeof s==='string' && /^[a-f0-9]{32}$/i.test(s);
 const validSegment=s=>typeof s==='string' && /^[A-Za-z0-9_-]{43}$/.test(s);
 let token=null, expires=0, busy=false, request=0, controller=null, expiryTimer=null;
 get('asterSpotifyCallback').textContent=redirect;
 function sync(){connect.disabled=!supports||busy||!validClient(input.value.trim());}
 const setStatus=s=>{status.textContent=s;};
 function encode(bytes){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
 function random(){return encode(crypto.getRandomValues(new Uint8Array(32)));}
 function forget(){try{sessionStorage.removeItem(storageKey);}catch{}}
 function take(){
  let tx=null;
  try {tx=JSON.parse(sessionStorage.getItem(storageKey));}catch{}
  forget();return tx;
 }
 function clearSession(){
  request++;controller?.abort();controller=null;clearTimeout(expiryTimer);expiryTimer=null;
  token=null;expires=0;session.hidden=true;now.hidden=true;now.replaceChildren();form.hidden=false;refresh.disabled=false;
 }
 function loseAccess(message){clearSession();setStatus(message);}
 input.addEventListener('input',sync);
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  const id=input.value.trim();if(!validClient(id)||!supports||busy)return;
  busy=true;sync();setStatus('Opening Spotify to review permissions…');
  try {
   const verifier=random(), state=marker+random();
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
   const authorization=new URL('https://accounts.spotify.com/authorize');
   authorization.search=new URLSearchParams({response_type:'code',client_id:id,redirect_uri:redirect,scope,state,code_challenge_method:'S256',code_challenge:encode(new Uint8Array(digest))});
   sessionStorage.setItem(storageKey,JSON.stringify({id,state,verifier,created:Date.now()}));
   location.assign(authorization.href);
  }catch{
   forget();busy=false;sync();
   setStatus('Couldn’t start sign-in. Check that this browser allows temporary session storage.');
  }
 });
 function reveal(){
  panel.open=true;
  if(typeof show==='function')show('spotify');
  panel.scrollIntoView({block:'nearest'});
 }
 function getStatusMessage(code){
   if(code===403)return 'Spotify refused this request. Check that the account is allowed on the app and the app owner still has Premium.';
   if(code===429)return 'Spotify is rate-limiting requests. Try again later.';
   return 'Spotify did not return a track. Try Refresh track again.';
 }
 async function currentTrack(){
  if(!token||Date.now()>=expires){loseAccess('Your Spotify session expired. Connect again if you want to refresh.');return;}
  const readId=++request;controller?.abort();controller=new AbortController();const active=controller;
  const timeout=setTimeout(()=>active.abort(),8500);
  now.hidden=true;now.replaceChildren();refresh.disabled=true;setStatus('Checking what’s playing…');
  try{
   const res=await fetch('https://api.spotify.com/v1/me/player/currently-playing?additional_types=track%2Cepisode',{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error',signal:active.signal});
   if(readId!==request)return;
   if(res.status===401){loseAccess('Spotify needs you to reconnect.');return;}
   if(res.status===204){setStatus('Connected. Nothing is playing on your Spotify account.');return;}
   if(!res.ok){setStatus(getStatusMessage(res.status));return;}
   const data=await res.json();if(readId!==request)return;
   const item=data.item;
   if(!item||typeof item.name!=='string'){setStatus('Connected. Spotify did not list a current track.');return;}
   const title=document.createElement('strong');title.textContent=item.name.slice(0,180);
   const source=document.createElement('span');source.textContent=(item.artists?.map(a=>a?.name).filter(Boolean).join(', ')||item.show?.name||'').slice(0,180);
   now.append(title);if(source.textContent)now.append(document.createTextNode(' · '),source);
   now.hidden=false;setStatus(data.is_playing?'Now playing on Spotify.':'Paused on Spotify.');
  }catch{if(readId===request)setStatus('Couldn’t reach Spotify. Try Refresh track again.');}
  finally{clearTimeout(timeout);if(readId===request)refresh.disabled=false;}
 }
 async function finish(params){
  const state=params.get('state'), code=params.get('code'), error=params.get('error');
  // Only process/scrub a callback identified as ours, or a code/error while our flow is pending.
  let pending=false;
  try{pending=Boolean(sessionStorage.getItem(storageKey));}catch{}
  if(!(state?.startsWith(marker)||(pending&&(code||error))))return;
  const clean=new URL(location.href);
  for(const key of ['code','state','error','error_description'])clean.searchParams.delete(key);
  history.replaceState(history.state,'',clean.pathname+clean.search+clean.hash);
  reveal();
  const tx=take(), age=Date.now()-Number(tx?.created);
  if(!supports||!tx||state!==tx.state||!validSegment(state?.slice(marker.length))||!validSegment(tx.verifier)||!validClient(tx.id)||!Number.isFinite(age)||age<0||age>ttl){
   setStatus('Spotify sign-in could not be verified or expired. Start again from this tab.');return;
  }
  input.value=tx.id;
  if(error){sync();setStatus(error==='access_denied'?'Spotify access was not granted.':'Spotify could not authorize this app. Check its Client ID and redirect URI.');return;}
  if(!code||code.length>4096){sync();setStatus('Spotify did not return a valid sign-in code.');return;}
  busy=true;sync();setStatus('Finishing Spotify sign-in…');
  try{
   const res=await fetch('https://accounts.spotify.com/api/token',{
    method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:redirect,client_id:tx.id,code_verifier:tx.verifier}),
    signal:AbortSignal.timeout(10000)
   });
   if(!res.ok)throw Error('Spotify authorization failed');
   const reply=await res.json();
   if(typeof reply.access_token!=='string'||!reply.access_token||!Number.isFinite(Number(reply.expires_in))||Number(reply.expires_in)<=0||
      (typeof reply.scope==='string'&&!reply.scope.split(/\s+/).includes(scope)))throw Error('Spotify returned an incomplete session');
   token=reply.access_token;const life=Math.min(Number(reply.expires_in),3600)*1000;expires=Date.now()+life;
   form.hidden=true;session.hidden=false;expiryTimer=setTimeout(()=>loseAccess('Your Spotify session expired. Connect again if you want to refresh.'),life);await currentTrack();
  }catch{loseAccess('Spotify sign-in didn’t finish. Check the Client ID, registered redirect URI, and account access.');}
  finally{busy=false;sync();}
 }
 refresh.addEventListener('click',currentTrack);
 disconnect.addEventListener('click',()=>{
  clearSession();forget();sync();setStatus('Disconnected from Fieldnote. To revoke Spotify access, use Spotify’s Manage apps page.');
 });
 window.addEventListener('pagehide',()=>{if(token)loseAccess('This tab’s Spotify session ended. Connect again if needed.');});
 sync();if(!supports)setStatus('Connect is available on the published Fieldnote website.');
 finish(new URLSearchParams(location.search));
})();
