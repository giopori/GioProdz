(function(){
  var io = 'IntersectionObserver' in window;

  /* Reveal each block once as it enters view */
  var items = document.querySelectorAll('.reveal');
  if (io) {
    var ro = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, {rootMargin:'0px 0px -8% 0px'});
    items.forEach(function(el){ ro.observe(el); });
  } else items.forEach(function(el){ el.classList.add('in'); });

  /* Pause the hero photo wall when it is off screen */
  var hero = document.querySelector('.hero');
  if (io && hero) new IntersectionObserver(function(es){ hero.classList.toggle('paused', !es[0].isIntersecting); }).observe(hero);

  /* Highlight the nav link for the section in view */
  var links = document.querySelectorAll('.nav-links a');
  if (io) {
    var so = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting) return;
        links.forEach(function(l){ l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id); });
      });
    }, {rootMargin:'-45% 0px -50% 0px'});
    ['work','about','services'].forEach(function(id){ var el = document.getElementById(id); if (el) so.observe(el); });
  }

  /* Photo viewer */
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  var lb = document.getElementById('lb'), img = document.getElementById('lb-img'), cap = document.getElementById('lb-cap');
  var cur = 0, lastFocus = null;
  function show(i){
    cur = (i + cards.length) % cards.length;
    var c = cards[cur];
    img.src = c.dataset.full; img.alt = c.querySelector('img').alt;
    cap.textContent = c.dataset.name + '  ·  ' + ('0' + (cur+1)).slice(-2) + ' / ' + ('0' + cards.length).slice(-2);
  }
  function open(i){ lastFocus = document.activeElement; show(i); lb.hidden = false; document.documentElement.style.overflow = 'hidden'; document.getElementById('lb-close').focus(); }
  function close(){ lb.hidden = true; document.documentElement.style.overflow = ''; img.removeAttribute('src'); if (lastFocus) lastFocus.focus(); }
  cards.forEach(function(c, i){
    c.setAttribute('aria-label', 'View photo: ' + c.dataset.name);
    c.addEventListener('click', function(){ open(i); });
  });
  document.getElementById('lb-close').addEventListener('click', close);
  document.getElementById('lb-prev').addEventListener('click', function(){ show(cur-1); });
  document.getElementById('lb-next').addEventListener('click', function(){ show(cur+1); });
  lb.addEventListener('click', function(e){ if (e.target === lb) close(); });
  document.addEventListener('keydown', function(e){
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(cur-1);
    else if (e.key === 'ArrowRight') show(cur+1);
    else if (e.key === 'Tab'){
      var f = lb.querySelectorAll('button'), first = f[0], last = f[f.length-1];
      if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
})();
