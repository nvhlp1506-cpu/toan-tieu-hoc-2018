/* Hình vẽ SVG trực quan cho các dạng Toán tiểu học GDPT 2018. */
(function () {
  function esc(text) {
    return String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function wrap(svg, caption = '') {
    return `<div class="qv-box" aria-hidden="true">${svg}${caption ? `<div class="qv-caption">${esc(caption)}</div>` : ''}</div>`;
  }

  function renderShapes(q) {
    const part = q.question.split('có bao nhiêu')[0] || '';
    const tokens = [...part].filter(ch => '▲●■▬'.includes(ch));
    if (!tokens.length) return '';
    const cellW = 38;
    const totalW = tokens.length * cellW + 12;
    const shapes = tokens.map((sym, idx) => {
      const x = 6 + idx * cellW;
      let inner = '';
      if (sym === '▲') inner = `<polygon points="${x + 17},10 ${x + 5},32 ${x + 29},32" fill="#f97316" stroke="#c2410c" stroke-width="2" stroke-linejoin="round"/>`;
      else if (sym === '●') inner = `<circle cx="${x + 17}" cy="21" r="11" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2"/>`;
      else if (sym === '■') inner = `<rect x="${x + 7}" y="11" width="20" height="20" rx="3" fill="#10b981" stroke="#047857" stroke-width="2"/>`;
      else inner = `<rect x="${x + 4}" y="15" width="26" height="12" rx="3" fill="#a855f7" stroke="#7e22ce" stroke-width="2"/>`;
      return `<rect x="${x + 1}" y="4" width="32" height="34" rx="8" fill="#faf7ff" stroke="#e4d7f5"/>${inner}`;
    }).join('');
    return wrap(`<svg viewBox="0 0 ${totalW} 42" class="qv-svg qv-shapes">${shapes}</svg>`);
  }

  function renderClock(q) {
    const m1 = q.question.match(/kim ngắn chỉ số (\d+), kim dài chỉ số 12/);
    if (m1) {
      const hourNum = Number(m1[1]);
      const hourAngle = ((hourNum % 12) * 30 - 90) * Math.PI / 180;
      const hx = 60 + Math.cos(hourAngle) * 26;
      const hy = 60 + Math.sin(hourAngle) * 26;
      const marks = Array.from({ length: 12 }, (_, i) => {
        const ang = (i * 30 - 90) * Math.PI / 180;
        const x1 = 60 + Math.cos(ang) * 44, y1 = 60 + Math.sin(ang) * 44;
        const x2 = 60 + Math.cos(ang) * 49, y2 = 60 + Math.sin(ang) * 49;
        const nx = 60 + Math.cos(ang) * 37, ny = 60 + Math.sin(ang) * 37 + 3.5;
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#8c74b8" stroke-width="2"/>
          <text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#48337c">${i === 0 ? 12 : i}</text>`;
      }).join('');
      const svg = `<svg viewBox="0 0 120 120" class="qv-svg qv-clock">
        <circle cx="60" cy="60" r="52" fill="#fff" stroke="#6c49b8" stroke-width="4"/>
        ${marks}
        <line x1="60" y1="60" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#352267" stroke-width="4" stroke-linecap="round"/>
        <line x1="60" y1="60" x2="60" y2="20" stroke="#ec4899" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="60" cy="60" r="4" fill="#352267"/>
      </svg>`;
      return wrap(svg, 'Xem kim ngắn và kim dài trên mặt đồng hồ');
    }
    const m2 = q.question.match(/kim ngắn chỉ qua số (\d+), kim dài chỉ số (3|6)/);
    if (m2) {
      const hourNum = Number(m2[1]);
      const minNum = m2[2] === '3' ? 15 : 30;
      const hourAngle = (((hourNum % 12) + minNum / 60) * 30 - 90) * Math.PI / 180;
      const minAngle = (minNum * 6 - 90) * Math.PI / 180;
      const hx = 60 + Math.cos(hourAngle) * 26, hy = 60 + Math.sin(hourAngle) * 26;
      const mx = 60 + Math.cos(minAngle) * 40, my = 60 + Math.sin(minAngle) * 40;
      const marks = Array.from({ length: 12 }, (_, i) => {
        const ang = (i * 30 - 90) * Math.PI / 180;
        const x1 = 60 + Math.cos(ang) * 44, y1 = 60 + Math.sin(ang) * 44;
        const x2 = 60 + Math.cos(ang) * 49, y2 = 60 + Math.sin(ang) * 49;
        const nx = 60 + Math.cos(ang) * 37, ny = 60 + Math.sin(ang) * 37 + 3.5;
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#8c74b8" stroke-width="2"/>
          <text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#48337c">${i === 0 ? 12 : i}</text>`;
      }).join('');
      const svg = `<svg viewBox="0 0 120 120" class="qv-svg qv-clock">
        <circle cx="60" cy="60" r="52" fill="#fff" stroke="#6c49b8" stroke-width="4"/>
        ${marks}
        <line x1="60" y1="60" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#352267" stroke-width="4" stroke-linecap="round"/>
        <line x1="60" y1="60" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#ec4899" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="60" cy="60" r="4" fill="#352267"/>
      </svg>`;
      return wrap(svg, 'Quan sát vị trí kim ngắn và kim dài');
    }
    const m = q.question.match(/chỉ (\d+):00\.\s*Sau (\d+) phút/);
    if (!m) return '';
    const hour = Number(m[1]) % 12;
    const addMin = Number(m[2]);
    const hourAngle = (hour * 30 - 90) * Math.PI / 180;
    const hx = 60 + Math.cos(hourAngle) * 26;
    const hy = 60 + Math.sin(hourAngle) * 26;
    const marks = Array.from({ length: 12 }, (_, i) => {
      const ang = (i * 30 - 90) * Math.PI / 180;
      const x1 = 60 + Math.cos(ang) * 44;
      const y1 = 60 + Math.sin(ang) * 44;
      const x2 = 60 + Math.cos(ang) * 49;
      const y2 = 60 + Math.sin(ang) * 49;
      const nx = 60 + Math.cos(ang) * 37;
      const ny = 60 + Math.sin(ang) * 37 + 3.5;
      const num = i === 0 ? 12 : i;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#8c74b8" stroke-width="2"/>
        <text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#48337c">${num}</text>`;
    }).join('');
    const svg = `<svg viewBox="0 0 185 120" class="qv-svg qv-clock">
      <circle cx="60" cy="60" r="52" fill="#fff" stroke="#6c49b8" stroke-width="4"/>
      ${marks}
      <line x1="60" y1="60" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#352267" stroke-width="4" stroke-linecap="round"/>
      <line x1="60" y1="60" x2="60" y2="20" stroke="#ec4899" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="60" cy="60" r="4" fill="#352267"/>
      <rect x="122" y="38" width="56" height="44" rx="12" fill="#f3ecff" stroke="#d4c0f3" stroke-width="2"/>
      <text x="150" y="56" text-anchor="middle" font-size="11" font-weight="800" fill="#6b4ab3">Thêm</text>
      <text x="150" y="72" text-anchor="middle" font-size="13" font-weight="900" fill="#3c2378">+${addMin} phút</text>
    </svg>`;
    return wrap(svg, `Đồng hồ lúc đầu: ${m[1]}:00`);
  }

  function renderFractionBar(q) {
    const m = q.question.match(/thành (\d+) phần bằng nhau/);
    if (!m) return '';
    const d = Math.max(2, Math.min(12, Number(m[1])));
    const width = 220;
    const segW = width / d;
    const cells = Array.from({ length: d }, (_, idx) => {
      const fill = idx === 0 ? '#7c3aed' : '#f6f1ff';
      return `<rect x="${10 + idx * segW}" y="10" width="${segW}" height="34" fill="${fill}" stroke="#5b34a8" stroke-width="2"/>`;
    }).join('');
    return wrap(`<svg viewBox="0 0 240 54" class="qv-svg qv-fraction">${cells}</svg>`, `Đã tô 1 trong ${d} phần bằng nhau`);
  }

  function renderRectOrSquare(q) {
    const sq = q.question.match(/Hình vuông có cạnh dài (\d+) cm/);
    if (sq) {
      const a = sq[1];
      return wrap(`<svg viewBox="0 0 190 112" class="qv-svg qv-geo">
        <rect x="46" y="14" width="76" height="76" rx="4" fill="#ede4ff" stroke="#6c49b8" stroke-width="2.5"/>
        <text x="84" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="#3d2775">${a} cm</text>
        <text x="132" y="56" font-size="12" font-weight="800" fill="#3d2775">${a} cm</text>
      </svg>`);
    }
    const rect = q.question.match(/(?:hai cạnh kề dài|chiều dài) (\d+) cm (?:và|và chiều rộng) (\d+) cm/);
    if (!rect) return '';
    return wrap(`<svg viewBox="0 0 220 110" class="qv-svg qv-geo">
      <rect x="28" y="16" width="132" height="66" rx="4" fill="#e6f4ff" stroke="#2563eb" stroke-width="2.5"/>
      <text x="94" y="98" text-anchor="middle" font-size="12" font-weight="800" fill="#1e3a8a">${rect[1]} cm</text>
      <text x="168" y="53" font-size="12" font-weight="800" fill="#1e3a8a">${rect[2]} cm</text>
    </svg>`);
  }

  function renderParallelogram(q) {
    const m = q.question.match(/độ dài đáy (\d+) cm và chiều cao (\d+) cm/);
    if (!m) return '';
    return wrap(`<svg viewBox="0 0 220 112" class="qv-svg qv-geo">
      <polygon points="56,18 186,18 156,82 26,82" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="56" y1="18" x2="56" y2="82" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>
      <rect x="56" y="72" width="10" height="10" fill="none" stroke="#dc2626" stroke-width="1.5"/>
      <text x="64" y="55" font-size="11" font-weight="800" fill="#b91c1c">${m[2]} cm</text>
      <text x="95" y="100" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">${m[1]} cm</text>
    </svg>`);
  }

  function renderTrapezoid(q) {
    const m = q.question.match(/đáy lớn (\d+) cm, đáy bé (\d+) cm và chiều cao (\d+) cm/);
    if (!m) return '';
    return wrap(`<svg viewBox="0 0 220 116" class="qv-svg qv-geo">
      <polygon points="64,22 152,22 186,86 30,86" fill="#fef3c7" stroke="#d97706" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="64" y1="22" x2="64" y2="86" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>
      <text x="108" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#92400e">${m[2]} cm</text>
      <text x="108" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="#92400e">${m[1]} cm</text>
      <text x="72" y="58" font-size="11" font-weight="800" fill="#b91c1c">${m[3]} cm</text>
    </svg>`);
  }

  function renderBox3D(q) {
    const m = q.question.match(/dài (\d+) cm, rộng (\d+) cm, cao (\d+) cm/);
    if (!m) return '';
    return wrap(`<svg viewBox="0 0 220 124" class="qv-svg qv-geo">
      <polygon points="36,42 132,42 132,96 36,96" fill="#dbeafe" stroke="#2563eb" stroke-width="2.2"/>
      <polygon points="36,42 66,20 162,20 132,42" fill="#eff6ff" stroke="#2563eb" stroke-width="2.2"/>
      <polygon points="132,42 162,20 162,74 132,96" fill="#bfdbfe" stroke="#2563eb" stroke-width="2.2"/>
      <text x="84" y="112" text-anchor="middle" font-size="11" font-weight="800" fill="#1e3a8a">${m[1]} cm</text>
      <text x="155" y="94" font-size="11" font-weight="800" fill="#1e3a8a">${m[2]} cm</text>
      <text x="170" y="52" font-size="11" font-weight="800" fill="#1e3a8a">${m[3]} cm</text>
    </svg>`);
  }

  function renderBarChart(labelA, valA, labelB, valB, unit) {
    const maxVal = Math.max(1, valA, valB);
    const hA = Math.max(14, Math.round((valA / maxVal) * 58));
    const hB = Math.max(14, Math.round((valB / maxVal) * 58));
    return wrap(`<svg viewBox="0 0 230 112" class="qv-svg qv-chart">
      <line x1="22" y1="84" x2="208" y2="84" stroke="#b9a7db" stroke-width="2"/>
      <rect x="48" y="${84 - hA}" width="44" height="${hA}" rx="6" fill="#7c54d1"/>
      <text x="70" y="${78 - hA}" text-anchor="middle" font-size="12" font-weight="900" fill="#3a2370">${valA}</text>
      <text x="70" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="#594589">${esc(labelA)}</text>
      <rect x="136" y="${84 - hB}" width="44" height="${hB}" rx="6" fill="#f59e0b"/>
      <text x="158" y="${78 - hB}" text-anchor="middle" font-size="12" font-weight="900" fill="#92400e">${valB}</text>
      <text x="158" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="#594589">${esc(labelB)}</text>
    </svg>`, `Đơn vị: ${unit}`);
  }

  function renderPieChart(q) {
    const m = q.question.match(/của ([\d.]+) học sinh cho biết có (\d+)%/);
    if (!m) return '';
    const totalStudents = m[1];
    const pct = Math.max(1, Math.min(99, Number(m[2])));
    const angle = (pct / 100) * 2 * Math.PI - Math.PI / 2;
    const x = 58 + 42 * Math.cos(angle);
    const y = 58 + 42 * Math.sin(angle);
    const largeArc = pct > 50 ? 1 : 0;
    const svg = `<svg viewBox="0 0 245 116" class="qv-svg qv-chart">
      <circle cx="58" cy="58" r="42" fill="#e5dcf7" stroke="#6f4bc0" stroke-width="2"/>
      <path d="M58,58 L58,16 A42,42 0 ${largeArc},1 ${x.toFixed(2)},${y.toFixed(2)} Z" fill="#7c54d1" stroke="#fff" stroke-width="2"/>
      <rect x="116" y="28" width="12" height="12" rx="3" fill="#7c54d1"/>
      <text x="134" y="38" font-size="11" font-weight="900" fill="#321e66">Bóng đá: ${pct}%</text>
      <rect x="116" y="50" width="12" height="12" rx="3" fill="#e5dcf7" stroke="#6f4bc0"/>
      <text x="134" y="60" font-size="11" font-weight="800" fill="#5e4b8c">Môn khác: ${100 - pct}%</text>
      <text x="116" y="84" font-size="11" font-weight="800" fill="#7c6f9b">Tổng số: ${esc(totalStudents)} HS</text>
    </svg>`;
    return wrap(svg);
  }

  function renderFor(q) {
    if (!q || !q.question) return '';
    switch (q.topic) {
      case 'g1-shapes': return renderShapes(q);
      case 'g1-measure':
      case 'g2-measure':
      case 'g3-time': return renderClock(q);
      case 'g3-fractions': return renderFractionBar(q);
      case 'g3-perimeter': return renderRectOrSquare(q);
      case 'g4-geometry':
        return q.question.includes('bình hành') ? renderParallelogram(q)
          : q.question.includes('m²') ? '' : renderRectOrSquare(q);
      case 'g5-volume':
        return q.question.includes('Hình thang') ? renderTrapezoid(q)
          : q.question.includes('m³') ? '' : renderBox3D(q);
      case 'g2-data': {
        const m1 = q.question.match(/2A trồng (\d+) cây, lớp 2B trồng (\d+) cây/);
        if (m1) return renderBarChart('Lớp 2A', Number(m1[1]), 'Lớp 2B', Number(m1[2]), 'cây');
        const m2 = q.question.match(/tổ 1 vẽ (\d+) bức tranh, tổ 2 vẽ (\d+) bức tranh/);
        if (m2) return renderBarChart('Tổ 1', Number(m2[1]), 'Tổ 2', Number(m2[2]), 'bức tranh');
        return '';
      }
      case 'g3-data': {
        const m = q.question.match(/tổ Một thu gom (\d+) vỏ lon, tổ Hai thu gom (\d+) vỏ lon/);
        return m ? renderBarChart('Tổ Một', Number(m[1]), 'Tổ Hai', Number(m[2]), 'vỏ lon') : '';
      }
      case 'g5-data': {
        if (q.question.includes('quạt tròn')) return renderPieChart(q);
        const m = q.question.match(/mượn (\d+) cuốn sách vào thứ Hai và (\d+) cuốn/);
        return m ? renderBarChart('Thứ Hai', Number(m[1]), 'Thứ Ba', Number(m[2]), 'cuốn sách') : '';
      }
      default: return '';
    }
  }

  window.QuestionVisuals = Object.freeze({ renderFor });
})();
