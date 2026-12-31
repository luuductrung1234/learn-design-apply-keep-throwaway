// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Lời giải thích. Chuột: rê vào. Bàn phím: chuyển tới. Cảm ứng: nhấn giữ. Chế độ trợ giúp: chạm để xem.
(function (root) {
  let box, text, timer = 0, held = false, at = null; const api = { help: false, muted: false };
  const find = e => e.target instanceof Element ? e.target.closest('[data-tip]') : null;
  api.hide = () => { clearTimeout(timer); if (box) box.hidden = true; if (at) at.removeAttribute('aria-describedby'); at = null; };
  api.show = el => {
    api.hide(); const html = text(el.dataset.tip); if (!html || !el.isConnected) return; at = el; box.innerHTML = html; box.hidden = false; el.setAttribute('aria-describedby', 'tip');
    const host = el.closest('dialog[open]') || document.body; if (box.parentNode !== host) host.append(box);
    const r = el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, gap = 8; let x = r.left + r.width / 2 - w / 2, y = r.top - h - gap;
    if (y < 4) y = r.bottom + gap; if (y + h > innerHeight - 4) { y = Math.max(4, Math.min(innerHeight - h - 4, r.top)); x = r.right + gap + w < innerWidth ? r.right + gap : r.left - w - gap; }
    box.style.left = Math.max(4, Math.min(innerWidth - w - 4, x)) + 'px'; box.style.top = y + 'px';
  };
  api.init = (el, getText) => {
    box = el; text = getText; const later = (t, ms, hold) => { clearTimeout(timer); timer = setTimeout(() => { if (hold) held = true; api.show(t); }, ms); };
    document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = find(e); if (t === at) return; api.hide(); if (t) later(t, 300); });
    document.addEventListener('focusin', e => { const t = find(e); if (t && !api.muted && t.matches(':focus-visible')) api.show(t); });
    document.addEventListener('focusout', api.hide);
    let sx = 0, sy = 0;
    document.addEventListener('pointerdown', e => { held = false; if (e.pointerType === 'mouse') return; api.hide(); sx = e.clientX; sy = e.clientY; const t = find(e); if (t) later(t, 400, true); });
    document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !held && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clearTimeout(timer); });
    document.addEventListener('pointerup', () => { if (!held) clearTimeout(timer); }); document.addEventListener('pointercancel', () => clearTimeout(timer));
    document.addEventListener('contextmenu', e => { if (find(e)) e.preventDefault(); });
    document.addEventListener('click', e => { // chặn cú chạm sau khi nhấn giữ, và mọi cú chạm khi đang bật trợ giúp
      if (held) { held = false; e.preventDefault(); e.stopPropagation(); return; }
      if (!api.help) return; const t = find(e); if (e.target.closest('[data-always]')) return; e.preventDefault(); e.stopPropagation(); if (t) api.show(t); else api.hide();
    }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') api.hide(); }); addEventListener('resize', api.hide);
  };
  root.SushiTips = api;
})(globalThis);
