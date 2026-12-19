(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // menu mobile
  const btn = document.querySelector('.nav-toggle');
  const menu = document.getElementById('menu-mobile');
  const links = [...menu.querySelectorAll('a')];
  function abrir(on) {
    btn.setAttribute('aria-expanded', on);
    btn.setAttribute('aria-label', on ? 'Fechar menu' : 'Abrir menu');
    document.body.style.overflow = on ? 'hidden' : '';
    if (on) {
      menu.hidden = false;
      links.forEach((a, i) => (a.style.transitionDelay = Math.min(i * 60, 340) + 'ms'));
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('aberto')));
    } else {
      menu.classList.remove('aberto');
      links.forEach(a => (a.style.transitionDelay = '0ms'));
      setTimeout(() => (menu.hidden = true), reduz ? 0 : 300);
    }
  }
  btn.addEventListener('click', () => abrir(btn.getAttribute('aria-expanded') !== 'true'));
  links.forEach(a => a.addEventListener('click', () => abrir(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) abrir(false); });


  // cabeçalho transparente sobre o vídeo da abertura
  const topo = document.querySelector('.topo');
  const hero = document.querySelector('.hero');
  const ajustaTopo = () => topo.classList.toggle('sobre-hero', scrollY < hero.offsetHeight - 80);
  addEventListener('scroll', ajustaTopo, { passive: true });
  ajustaTopo();

  // vídeos de fundo: trecho do YouTube em loop, sem som, só quando aparece na tela
  const fundos = [...document.querySelectorAll('.bg-video[data-yt]')];
  if (!reduz && fundos.length) {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
    window.onYouTubeIframeAPIReady = () => {
      fundos.forEach(box => {
        const ini = +box.dataset.start || 0, fim = +box.dataset.end || 0;
        const alvo = document.createElement('div');
        box.appendChild(alvo);
        const p = new YT.Player(alvo, {
          videoId: box.dataset.yt,
          host: 'https://www.youtube-nocookie.com',
          playerVars: { autoplay: 1, mute: 1, controls: 0, start: ini, end: fim, playsinline: 1, rel: 0, modestbranding: 1, disablekb: 1, fs: 0, iv_load_policy: 3 },
          events: {
            onReady: e => { e.target.mute(); e.target.playVideo(); },
            onStateChange: e => {
              if (e.data === YT.PlayerState.PLAYING) setTimeout(() => box.classList.add('rodando'), 400);
              if (e.data === YT.PlayerState.ENDED) { e.target.seekTo(ini, true); e.target.playVideo(); }
            }
          }
        });
        new IntersectionObserver(es => es.forEach(en => {
          if (!p.playVideo) return;
          en.isIntersecting ? p.playVideo() : p.pauseVideo();
        })).observe(box);
      });
    };
  }

  // abas dos programas
  const abas = [...document.querySelectorAll('[role="tab"]')];
  function ativa(aba, foco) {
    abas.forEach(a => {
      const on = a === aba;
      a.setAttribute('aria-selected', on);
      a.tabIndex = on ? 0 : -1;
      document.getElementById(a.getAttribute('aria-controls')).hidden = !on;
    });
    if (foco) aba.focus();
  }
  abas.forEach((a, i) => {
    a.addEventListener('click', () => ativa(a));
    a.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') ativa(abas[(i + 1) % abas.length], true);
      if (e.key === 'ArrowLeft') ativa(abas[(i - 1 + abas.length) % abas.length], true);
    });
  });

  // frase revelada palavra por palavra
  const frase = document.querySelector('[data-reveal]');
  if (frase) {
    frase.innerHTML = frase.textContent.trim().split(/\s+/).map(p => `<span class="w">${p}</span>`).join(' ');
    const ws = [...frase.querySelectorAll('.w')];
    if (reduz) ws.forEach(w => w.classList.add('on'));
    else {
      let ticking = false;
      const atualiza = () => {
        ticking = false;
        const linha = innerHeight * 0.62;
        ws.forEach(w => w.classList.toggle('on', w.getBoundingClientRect().top < linha));
      };
      addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(atualiza); } }, { passive: true });
      atualiza();
    }
  }


  // vídeos: a capa vira o player do YouTube só no clique
  function toca(el, id) {
    el.classList.add('tocando');
    el.querySelectorAll('iframe').forEach(f => f.remove());
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    f.title = el.getAttribute('aria-label') || 'Vídeo do Farmun';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    el.appendChild(f);
  }
  document.querySelectorAll('button.video').forEach(b => b.addEventListener('click', () => { if (!b.classList.contains('tocando')) toca(b, b.dataset.id); }));

  // lista de vídeos troca o player principal
  const player = document.getElementById('player');
  const titulo = document.getElementById('player-titulo');
  document.querySelectorAll('.lista .item').forEach(it => it.addEventListener('click', () => {
    document.querySelectorAll('.lista .item').forEach(x => x.classList.toggle('ativo', x === it));
    player.dataset.id = it.dataset.id;
    player.setAttribute('aria-label', 'Assistir: ' + it.dataset.titulo);
    titulo.textContent = it.dataset.titulo;
    toca(player, it.dataset.id);
  }));

  // entradas das seções
  if (!reduz && 'IntersectionObserver' in window) {
    const alvos = document.querySelectorAll('.sec-topo, .tile, .player-grid, .plano, .arte-grid > *, .campo-rodape, .rodape-cta');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    alvos.forEach(el => { el.classList.add('sobe'); io.observe(el); });
  }

  // item atual do menu
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const secoes = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const io2 = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) navLinks.forEach(a => a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    }), { rootMargin: '-45% 0px -50% 0px' });
    secoes.forEach(s => io2.observe(s));
  }
})();
