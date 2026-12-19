// Short links shared as #s/<id>/<view> resolve to a stable course URL.
function resolveSubjectLink(){
  const match=/^#s\/([a-z][a-z0-9-]{0,47})(?:\/(.*))?$/.exec(location.hash);
  if(match)location.replace('/s/'+match[1]+'/#'+(match[2]||'home'));
}
resolveSubjectLink();
window.addEventListener('hashchange',resolveSubjectLink);
try {
  const mode = localStorage.getItem('zstudy.theme') || localStorage.getItem('dbstudy.theme');
  if (mode === 'dark') document.documentElement.dataset.theme = 'dark';
} catch {}
function startupError(){
  const msg=document.querySelector('main > .loading');
  if(!msg||msg.querySelector('button'))return;
  const button=document.createElement('button');
  button.className='btn';
  button.textContent='Tải lại';
  button.onclick=()=>location.reload();
  msg.textContent='Không tải được Zstudy. Hãy mở lại Start-Zstudy.cmd rồi tải lại trang. ';
  msg.append(button);
}
window.addEventListener('error',event=>{
  if(event.message||event.target?.tagName==='SCRIPT')startupError();
},true);
window.addEventListener('unhandledrejection',startupError);
