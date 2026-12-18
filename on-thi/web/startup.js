try {
  const mode = localStorage.getItem('zstudy.theme') || localStorage.getItem('dbstudy.theme');
  if (mode === 'dark') document.documentElement.dataset.theme = 'dark';
} catch {}
window.addEventListener('error', e => {
  const msg = document.querySelector('main > .loading');
  if (msg && e.message) msg.textContent = 'Không mở được bài học. Hãy mở Mo-website-Zstudy.cmd rồi tải lại trang.';
});
