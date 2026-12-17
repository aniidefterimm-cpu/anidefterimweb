(async()=>{
  const container=document.getElementById('google-signin-button');
  if(!container)return;
  const status=document.getElementById('google-signin-status');
  let signingIn=false;
  const message=text=>{status.textContent=text;};
  try{
    const response=await fetch('/api/auth/google/config');
    const config=await response.json();
    if(!response.ok)throw Error(config.error||'Google ile giriş yüklenemedi.');
    if(!config.enabled){message('Google ile giriş şu anda kullanılamıyor.');return;}
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client?hl=tr';
    script.async=true;
    const loaded=new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=()=>reject(Error('Google bağlantısı yüklenemedi. Lütfen tekrar deneyin.'));});
    document.head.append(script);
    await loaded;
    google.accounts.id.initialize({
      client_id:config.clientId,
      nonce:config.nonce,
      ux_mode:'popup',
      auto_select:false,
      callback:async({credential})=>{
        if(signingIn)return;
        signingIn=true;container.style.pointerEvents='none';
        message('Google hesabınız doğrulanıyor…');
        try{
          const r=await fetch('/api/auth/google',{
            method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({credential,nonce:config.nonce}),
          });
          const data=await r.json();
          if(!r.ok)throw Error(data.error||'Google ile giriş tamamlanamadı.');
          window.adMeasure?.auth(data.created===true,'google');
          let next=new URLSearchParams(location.search).get('next');
          if(!next?.startsWith('/')||next.startsWith('//')||next.includes('\\'))next='/hesabim';
          location.assign(next);
        }catch(e){message(e.message+' Sayfayı yenileyip tekrar deneyebilirsiniz.');signingIn=false;container.style.pointerEvents='';}
      },
    });
    google.accounts.id.renderButton(container,{type:'standard',theme:'outline',size:'large',shape:'pill',text:document.body.dataset.page==='register'?'signup_with':'signin_with',locale:'tr',width:300});
  }catch(e){message(e.message);}
})();
