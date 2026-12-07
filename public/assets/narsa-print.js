document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('[data-oq-print]');
  if (b) window.print();
});
