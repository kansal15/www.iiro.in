/* IIRO site behaviour. Small, dependency-free, and only animates transform/opacity. */
(() => {
  'use strict';
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Images: local copy first, then the copy on the current iiro.in, then initials. */
  function images() {
    $$('img').forEach(img => {
      const onErr = () => {
        const fb = img.getAttribute('data-fallback');
        if (fb) { img.removeAttribute('data-fallback'); img.src = fb; return; }
        img.removeEventListener('error', onErr);
        img.style.visibility = 'hidden';
        const holder = img.closest('.avatar, .member__img, .profile__img');
        if (holder) holder.classList.add('no-img');
      };
      img.addEventListener('error', onErr);
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) onErr();
    });
  }

  /* Split headings into words for a gentle line-by-line rise. */
  function split(el) {
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
            w.appendChild(wi); frag.appendChild(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    };
    walk(el);
    $$('.wi', el).forEach((wi, i) => wi.style.setProperty('--wi', i));
  }

  function reveals() {
    $$('[data-split]').forEach(split);
    const els = $$('.reveal, [data-split]');
    if (REDUCED || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-in')); return; }
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(e => io.observe(e));
  }

  /* Hero: artifacts float in, then drift gently with pointer and scroll. */
  function hero() {
    const arts = $$('.hero .hl');
    if (!arts.length) return;
    arts.forEach((a, i) => a.style.setProperty('--d', `${450 + i * 120}ms`));
    requestAnimationFrame(() => requestAnimationFrame(() => arts.forEach(a => a.classList.add('is-in'))));
    const wide = matchMedia('(min-width: 1040px)');
    if (REDUCED || !FINE) return;
    setTimeout(() => arts.forEach(a => a.classList.add('is-live')), 450 + arts.length * 120 + 1300);
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, visible = true;
    const heroEl = document.querySelector('.hero');
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(heroEl);
    const tick = () => {
      raf = 0;
      if (!wide.matches || !visible) return;
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      const s = Math.min(scrollY, 900);
      arts.forEach(a => {
        const d = parseFloat(a.dataset.depth || 1);
        a.style.setProperty('--px', `${(cx * 14 * d).toFixed(2)}px`);
        a.style.setProperty('--py', `${(cy * 10 * d - s * 0.06 * d).toFixed(2)}px`);
      });
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; kick(); }, { passive: true });
    addEventListener('scroll', kick, { passive: true });
  }

  /* Navigation: background after scrolling, hide on the way down, show on the way up. */
  function nav() {
    const bar = document.querySelector('.nav'); if (!bar) return;
    let last = scrollY, ticking = false;
    const update = () => {
      ticking = false;
      const y = scrollY;
      bar.classList.toggle('is-scrolled', y > 8);
      if (!document.documentElement.classList.contains('menu-open') && !bar.querySelector('.dd.is-open')) {
        if (y > 320 && y > last + 4) bar.classList.add('is-hidden');
        else if (y < last - 4 || y < 320) bar.classList.remove('is-hidden');
      }
      last = y;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();

    // dropdown: hover on desktop, click/keyboard everywhere
    $$('.dd').forEach(dd => {
      const btn = dd.querySelector('.dd__btn');
      const set = open => { dd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); };
      btn.addEventListener('click', () => set(!dd.classList.contains('is-open')));
      if (FINE) { dd.addEventListener('mouseenter', () => set(true)); dd.addEventListener('mouseleave', () => set(false)); }
      dd.addEventListener('focusout', e => { if (!dd.contains(e.relatedTarget)) set(false); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && dd.classList.contains('is-open')) { set(false); btn.focus(); } });
      document.addEventListener('click', e => { if (!dd.contains(e.target)) set(false); });
    });

    // mobile menu
    const burger = document.querySelector('.burger'), menu = document.getElementById('mmenu');
    if (!burger || !menu) return;
    const setMenu = open => {
      document.documentElement.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.hidden = !open;
      bar.classList.remove('is-hidden');
    };
    burger.addEventListener('click', () => setMenu(menu.hidden));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });
    matchMedia('(min-width: 1041px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  }

  function faq() {
    $$('.faq__item').forEach(item => {
      const btn = item.querySelector('.faq__q');
      btn.addEventListener('click', () => {
        const open = !item.classList.contains('is-open');
        item.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
      });
    });
  }

  /* Tabs (Internet governance areas) with arrow-key support. */
  function tabs() {
    $$('[data-tabs]').forEach(box => {
      const list = $$('[role="tab"]', box);
      const select = (tab, focus) => {
        list.forEach(t => {
          const on = t === tab;
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
          const panel = document.getElementById(t.getAttribute('aria-controls'));
          if (on && panel.hidden) { panel.hidden = false; panel.classList.remove('is-entering'); void panel.offsetWidth; panel.classList.add('is-entering'); }
          else if (!on) panel.hidden = true;
        });
        if (focus) tab.focus();
      };
      list.forEach((t, i) => {
        t.addEventListener('click', () => select(t));
        t.addEventListener('keydown', e => {
          const k = e.key; let n = null;
          if (k === 'ArrowDown' || k === 'ArrowRight') n = list[(i + 1) % list.length];
          if (k === 'ArrowUp' || k === 'ArrowLeft') n = list[(i - 1 + list.length) % list.length];
          if (k === 'Home') n = list[0];
          if (k === 'End') n = list[list.length - 1];
          if (n) { e.preventDefault(); select(n, true); }
        });
      });
    });
  }

  /* Full-size view of the illustration. */
  function lightbox() {
    const dlg = document.querySelector('.lightbox');
    const triggers = $$('[data-lightbox]');
    if (!dlg || !triggers.length || typeof dlg.showModal !== 'function') return;
    const img = dlg.querySelector('img');
    let opener = null;
    triggers.forEach(t => t.addEventListener('click', () => {
      opener = t;
      if (!img.getAttribute('src')) img.src = img.dataset.src;
      dlg.showModal();
      document.documentElement.classList.add('menu-open');
      const sc = dlg.querySelector('.lightbox__scroll');
      requestAnimationFrame(() => { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; });
    }));
    const close = () => dlg.close();
    dlg.querySelector('.lightbox__close').addEventListener('click', close);
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
    dlg.addEventListener('close', () => { document.documentElement.classList.remove('menu-open'); if (opener) opener.focus(); });
  }

  /* Light/dark mode, theme colour and secondary colour. Saved per visitor. */
  function theming() {
    const d = document.documentElement;
    const store = {
      get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
      set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    };
    const sysDark = matchMedia('(prefers-color-scheme: dark)');
    const meta = document.querySelector('meta[name="theme-color"]');
    const state = { mode: store.get('iiro-mode') || 'auto', theme: store.get('iiro-theme') || 'blue', second: store.get('iiro-second') || 'saffron' };

    const render = () => {
      const dark = state.mode === 'dark' || (state.mode === 'auto' && sysDark.matches);
      d.setAttribute('data-mode', dark ? 'dark' : 'light');
      state.theme === 'blue' ? d.removeAttribute('data-theme') : d.setAttribute('data-theme', state.theme);
      state.second === 'saffron' ? d.removeAttribute('data-second') : d.setAttribute('data-second', state.second);
      if (meta) meta.setAttribute('content', dark ? '#0b1220' : '#f7faff');
      $$('[data-set-theme]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.setTheme === state.theme)));
      $$('[data-set-second]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.setSecond === state.second)));
      $$('[data-set-mode]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.setMode === state.mode)));
      $$('[data-mode-toggle]').forEach(b => b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'));
    };
    const save = () => {
      store.set('iiro-mode', state.mode === 'auto' ? null : state.mode);
      store.set('iiro-theme', state.theme === 'blue' ? null : state.theme);
      store.set('iiro-second', state.second === 'saffron' ? null : state.second);
    };
    // brief cross-fade of colours, skipped for reduced motion
    const change = fn => {
      if (!REDUCED) { d.classList.add('theme-anim'); clearTimeout(change.t); change.t = setTimeout(() => d.classList.remove('theme-anim'), 450); }
      fn(); save(); render();
    };

    $$('[data-set-theme]').forEach(b => b.addEventListener('click', () => change(() => { state.theme = b.dataset.setTheme; })));
    $$('[data-set-second]').forEach(b => b.addEventListener('click', () => change(() => { state.second = b.dataset.setSecond; })));
    $$('[data-set-mode]').forEach(b => b.addEventListener('click', () => change(() => { state.mode = b.dataset.setMode; })));
    $$('[data-mode-toggle]').forEach(b => b.addEventListener('click', () => change(() => {
      state.mode = d.getAttribute('data-mode') === 'dark' ? 'light' : 'dark';
    })));
    const reset = document.querySelector('[data-theme-reset]');
    if (reset) reset.addEventListener('click', () => change(() => { state.mode = 'auto'; state.theme = 'blue'; state.second = 'saffron'; }));
    sysDark.addEventListener('change', () => { if (state.mode === 'auto') render(); });
    // keep tabs in sync when the choice changes in another tab
    addEventListener('storage', e => {
      if (!e.key || !e.key.startsWith('iiro-')) return;
      state.mode = store.get('iiro-mode') || 'auto'; state.theme = store.get('iiro-theme') || 'blue'; state.second = store.get('iiro-second') || 'saffron';
      render();
    });
    render();

    // radio groups: arrow keys move between options
    $$('.themer [role="radiogroup"]').forEach(g => {
      const opts = $$('[role="radio"]', g);
      opts.forEach(o => o.setAttribute('tabindex', o.getAttribute('aria-checked') === 'true' ? '0' : '-1'));
      g.addEventListener('keydown', e => {
        const i = opts.indexOf(document.activeElement); if (i < 0) return;
        let n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = opts[(i + 1) % opts.length];
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = opts[(i - 1 + opts.length) % opts.length];
        if (n) { e.preventDefault(); n.click(); opts.forEach(o => o.setAttribute('tabindex', o === n ? '0' : '-1')); n.focus(); }
      });
      g.addEventListener('click', () => opts.forEach(o => o.setAttribute('tabindex', o.getAttribute('aria-checked') === 'true' ? '0' : '-1')));
    });

    // the floating colour switcher
    const fab = document.querySelector('.themer__fab'), panel = document.getElementById('themer-panel');
    if (!fab || !panel) return;
    const open = v => {
      panel.hidden = !v; fab.setAttribute('aria-expanded', String(v));
      fab.setAttribute('aria-label', v ? 'Close colour switcher' : 'Open colour switcher');
      if (v) { const first = panel.querySelector('[role="radio"][aria-checked="true"]'); if (first) first.focus(); }
    };
    fab.addEventListener('click', () => open(panel.hidden));
    document.addEventListener('click', e => { if (!panel.hidden && !e.target.closest('.themer')) open(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); fab.focus(); } });
  }

  /* Illustrations animate only while on screen. */
  function illustrations() {
    const ills = $$('.ill');
    if (REDUCED || !ills.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in-view', e.isIntersecting)), { rootMargin: '80px' });
    ills.forEach(i => io.observe(i));
  }

  function boot() {
    theming();
    illustrations();
    images();
    reveals();
    hero();
    nav();
    faq();
    tabs();
    lightbox();
    $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
    // smooth scrolling for in-page links only (a link to #section on load should land instantly)
    addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('smooth'), 50));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
