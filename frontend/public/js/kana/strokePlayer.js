/* Nippon — Renderer diagram urutan goresan (data_goresan: array {desc, points}) */

function strokePathD(points) {
  if (!points || !points.length) return '';
  return points.map((p, i) => (i === 0 ? 'M' : 'L') + p[0] + ' ' + p[1]).join(' ');
}

function renderStrokeSteps(container, steps, opts = {}) {
  const karakter = opts.karakter || '';
  const list = Array.isArray(steps) ? steps : [];
  if (!list.length) {
    container.innerHTML = '<div class="muted small">Panduan goresan belum tersedia.</div>';
    return;
  }
  const svgFor = (idx) => {
    const part = list.slice(0, idx + 1).map((s, i) => {
      const d = strokePathD(s.points);
      const cls = i === idx ? 'cur' : 'prev';
      return '<path class="' + cls + '" d="' + d + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    }).join('');
    const ghost = idx === 0
      ? '<text x="50" y="72" text-anchor="middle" class="ghost">' + escapeHtml(karakter) + '</text>'
      : '';
    return (
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<style>' +
      '.prev{stroke:#94a3b8;stroke-width:3;opacity:.55}' +
      '.cur{stroke:#4865ff;stroke-width:4}' +
      '.ghost{font-size:66px;fill:#1e293b;opacity:.10;font-family:"Noto Sans JP",sans-serif}' +
      '</style>' + ghost + part + '</svg>'
    );
  };
  container.innerHTML = list.map((s, i) => (
    '<div class="stroke-cell">' +
      '<div class="step-head"><span>Langkah ' + (i + 1) + '</span><span class="pill blue" style="padding:2px 8px">' + (i + 1) + '</span></div>' +
      svgFor(i) +
      '<p>' + escapeHtml(s.desc || '') + '</p>' +
    '</div>'
  )).join('');
}
