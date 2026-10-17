// Applies a saved theme before first paint (external file so the CSP needs no inline script).
try {
  var t = localStorage.getItem('calc2:theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}
