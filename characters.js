const CHARACTER_ROSTER = [...(window.GameCharacters?.skins || []), ...(window.GameFemaleCharacters?.skins || [])];
const CHARACTER_MOVES = {...(window.GameCharacters?.moves || {}), ...(window.GameFemaleCharacters?.moves || {})};
const CHARACTER_STARTERS = ['star', 'flame', 'galaxy', 'pikachu', 'conan', 'ben10', 'luna', 'lyra'];

function characterRead() {
  const base = {owned: CHARACTER_STARTERS, equipped: 'star', preview: 'star', forms: {}, ownedForms: [], previewStages: {}};
  try {
    const saved = JSON.parse(localStorage.getItem('vqt-characters') || '{}') || {};
    return {
      ...base, ...saved,
      owned: [...new Set([...CHARACTER_STARTERS, ...(Array.isArray(saved.owned) ? saved.owned : [])])],
      ownedForms: Array.isArray(saved.ownedForms) ? saved.ownedForms : [],
      forms: saved.forms && typeof saved.forms === 'object' ? saved.forms : {},
      previewStages: saved.previewStages && typeof saved.previewStages === 'object' ? saved.previewStages : {}
    };
  } catch { return base; }
}
function characterSave(state) { try { localStorage.setItem('vqt-characters', JSON.stringify(state)); } catch {} }
const characterById = id => CHARACTER_ROSTER.find(c => c.id === id) || CHARACTER_ROSTER[0];
const selectedCharacter = () => characterById(characterRead().equipped);
const characterForm = (skin, state = characterRead()) => {
  const index = state.forms?.[skin.id];
  return Number.isInteger(index) && skin.evolutions[index] && state.ownedForms.includes(`${skin.id}:${index}`) ? skin.evolutions[index] : skin;
};
const characterEvolutionStage = (skin, state = characterRead()) => {
  const index = state.forms?.[skin.id];
  return Number.isInteger(index) && skin.evolutions[index] && state.ownedForms.includes(`${skin.id}:${index}`) ? index + 1 : 0;
};
const characterImage = (skin, state = characterRead()) => characterForm(skin, state)?.img || skin.img;
const characterMoves = (id = characterRead().equipped) => CHARACTER_MOVES[id] || CHARACTER_MOVES.star;
const characterCost = skin => Math.max(35, Math.ceil(skin.cost / 4 / 5) * 5);
const characterLabel = skin => skin.badge || skin.category;
const characterEffectLabel = move => ({
  beam: 'Tia năng lượng', projectile: 'Cầu năng lượng', volley: 'Liên hoàn',
  lightning_storm: 'Sấm sét', spirit_bomb: 'Siêu cầu năng lượng',
  heal: 'Hồi phục', spiral_beam: 'Tia xoắn ốc', conan_kick: 'Cú sút',
  conan_kick_ult: 'Siêu sút', wukong_staff: 'Gậy Như Ý',
  wukong_cloud_ult: 'Cân Đẩu Vân', ben10_pulse: 'Xung Omnitrix',
  ben10_diamondhead: 'Tinh thể', ben10_diamondhead_ult: 'Biến hình',
  tomjerry_spring: 'Lò xo', tomjerry_spring_ult: 'Đại bác lò xo'
})[move.vfx] || 'Hiệu ứng đặc biệt';
const characterEvoCost = evo => Math.ceil(evo.cost / 4 / 5) * 5;
const characterEvoLevel = evo => Math.max(2, Math.ceil(evo.reqLevel / 2));
const characterFormKey = (skin, index) => `${skin.id}:${index}`;
const characterPreviewStage = (skin, state) => {
  const index = state.previewStages?.[skin.id];
  return Number.isInteger(index) && index >= 0 && index < skin.evolutions.length ? index : -1;
};
const characterOwnsForm = (skin, index, state) =>
  index === -1 ? state.owned.includes(skin.id) : state.ownedForms.includes(characterFormKey(skin, index));
let characterFilter = 'all';
let characterStageOffset = 0;
let characterActionTimer = null;
let characterWalkTimer = null;
const characterStageLimit = 95;

function characterResetMotion() {
  characterStageOffset = 0;
  clearTimeout(characterActionTimer);
  clearTimeout(characterWalkTimer);
  characterDrag = null;
}

function characterMove(direction) {
  const stage = document.querySelector('[data-character-stage]');
  if (!stage) return;
  clearTimeout(characterActionTimer);
  stage.querySelector('.detail-character-img').src = stage.dataset.idleImage;
  stage.classList.remove('casting', 'jumping');
  characterStageOffset = Math.max(-characterStageLimit, Math.min(characterStageLimit, characterStageOffset + direction * 38));
  stage.style.setProperty('--stage-x', `${characterStageOffset}px`);
  stage.classList.remove('walking');
  void stage.offsetWidth;
  stage.classList.add('walking');
  clearTimeout(characterWalkTimer);
  characterWalkTimer = setTimeout(() => stage.classList.remove('walking'), 1350);
}

function characterAnimate(action) {
  const stage = document.querySelector('[data-character-stage]');
  if (!stage) return;
  const skin = characterById(characterRead().preview);
  const formIndex = characterPreviewStage(skin, characterRead());
  const image = stage.querySelector('.detail-character-img');
  const spell = stage.querySelector('.stage-spell');
  const move = characterMoves(skin.id)[action];
  if (action !== 'jump' && !move) return;
  clearTimeout(characterActionTimer);
  clearTimeout(characterWalkTimer);
  stage.classList.remove('casting', 'jumping', 'walking');
  void stage.offsetWidth;
  if (action === 'jump') {
    stage.classList.add('jumping');
    characterActionTimer = setTimeout(() => stage.classList.remove('jumping'), 750);
    return;
  }
  const pose = formIndex < 0 ? (action === 'ultimate' ? skin.transformImg || skin.attackImg : skin.attackImg) : null;
  if (pose) image.src = pose;
  stage.dataset.rigSkill = action;
  stage.style.setProperty('--stage-spell-color', move.outerColor || '#ffdf72');
  spell.textContent = `${move.icon} ${move.name}`;
  stage.classList.add('casting');
  characterActionTimer = setTimeout(() => {
    image.src = stage.dataset.idleImage;
    stage.classList.remove('casting');
  }, 1350);
}

function characterEvolutionRoad(skin, state) {
  if (!skin.evolutions.length) return `<div class="evolution-empty">${skin.gender === 'female' ? 'Nhân vật mới hiện có dạng cơ bản.' : 'Nhân vật này không có dạng tiến hóa trong bộ khung.'}</div>`;
  const stage = characterPreviewStage(skin, state);
  const forms = [{name: skin.name, img: skin.img}, ...skin.evolutions];
  return `<div class="evolution-road" aria-label="Các dạng tiến hóa của ${skin.name}">
    <div class="evolution-heading"><strong>✨ Các dạng tiến hóa</strong><span>Chạm để xem trước</span></div>
    <div class="evolution-forms">${forms.map((form, step) => {
      const index = step - 1;
      const owned = characterOwnsForm(skin, index, state);
      const cost = index < 0 ? characterCost(skin) : characterEvoCost(form);
      const level = index < 0 ? 1 : characterEvoLevel(form);
      const status = owned ? '✓ Đã mở' : index < 0 ? `🔒 ${cost} xu` : `🔒 Cấp ${level} · ${cost} xu`;
      return `<button class="evolution-form ${stage === index ? 'active' : ''}" data-preview-form="${skin.id}" data-form-index="${index}" aria-pressed="${stage === index}">
        <span class="evolution-step">${step + 1}</span><img src="${form.img}" alt="" loading="lazy" decoding="async">
        <span class="evolution-form-copy"><b>${form.name}</b><small>${status}</small></span><span class="evolution-form-arrow">›</span>
      </button>`;
    }).join('')}</div>
  </div>`;
}

function characterAction(skin, stage, state, coins) {
  const owned = state.owned.includes(skin.id);
  if (!owned) {
    const cost = characterCost(skin);
    return `<button class="character-equip" data-unlock-character="${skin.id}" ${coins < cost ? 'disabled' : ''}>Mở khóa ${skin.name} · ${cost} xu</button>
      <p class="evolution-action-note">${coins < cost ? 'Cần thêm xu từ các bài Toán và đấu trường.' : 'Mở nhân vật trước để dùng các dạng tiến hóa.'}</p>`;
  }
  const alreadyEquipped = state.equipped === skin.id && (state.forms[skin.id] ?? -1) === stage;
  if (stage < 0) {
    return `<button class="character-equip" data-activate-form="${skin.id}" data-form-index="-1" ${alreadyEquipped ? 'disabled' : ''}>${alreadyEquipped ? '✓ Đang dùng dạng cơ bản' : 'Dùng dạng cơ bản →'}</button>`;
  }
  if (characterOwnsForm(skin, stage, state)) {
    return `<button class="character-equip" data-activate-form="${skin.id}" data-form-index="${stage}" ${alreadyEquipped ? 'disabled' : ''}>${alreadyEquipped ? '✓ Đang dùng dạng này' : 'Biến hình và đồng hành →'}</button>`;
  }
  const previous = stage === 0 || characterOwnsForm(skin, stage - 1, state);
  const evo = skin.evolutions[stage], cost = characterEvoCost(evo), level = characterEvoLevel(evo);
  const ready = previous && realmLevel() >= level && coins >= cost;
  const reason = !previous ? 'Mở dạng tiến hóa trước để tiếp tục.' : realmLevel() < level
    ? `Cần đạt cấp ${level} (hiện tại cấp ${realmLevel()}).` : coins < cost
      ? `Cần thêm ${cost - coins} xu để tiến hóa.` : 'Đã đủ điều kiện tiến hóa.';
  return `<button class="character-equip" data-evolve-character="${skin.id}" data-evolve-index="${stage}" ${ready ? '' : 'disabled'}>Tiến hóa thành ${evo.name} · ${cost} xu</button>
    <p class="evolution-action-note">${reason}</p>`;
}

function characterPage() {
  const state = characterRead(), selected = characterById(state.preview);
  const stage = characterPreviewStage(selected, state);
  const form = stage < 0 ? selected : selected.evolutions[stage];
  const moves = characterMoves(selected.id), coins = realmGame().coins;
  const filters = [['all', 'Tất cả'], ['female', 'Nhân vật nữ'], ['wizard', 'Pháp sư'], ['cartoon', 'Hoạt hình'], ['pokemon', 'Pokémon'], ['dragonball', 'Dragon Ball']];
  const matchesFilter = c => characterFilter === 'all' || (characterFilter === 'female' ? c.gender === 'female' : c.category === characterFilter);
  const shown = CHARACTER_ROSTER.filter(matchesFilter);
  return `<div class="character-page">
    <div class="character-header"><div><span class="realm-overline">✦ BỘ SƯU TẬP NHÂN VẬT 3D</span><h1>Chọn người đồng hành</h1><p>Di chuyển, nhảy và thử chiêu của nhân vật ngay tại sân khấu.</p></div><div class="character-coin">🪙 ${coins} xu</div></div>
    <div class="character-layout"><section class="character-gallery">
      <div class="character-filters">${filters.map(([key,label]) => `<button data-character-filter="${key}" class="${characterFilter === key ? 'active' : ''}">${label}</button>`).join('')}</div>
      <div class="character-grid">${shown.map(c => {
        const isOwned = state.owned.includes(c.id), isEquipped = state.equipped === c.id;
        return `<button class="character-tile ${state.preview === c.id ? 'selected' : ''}" data-preview-character="${c.id}" aria-pressed="${state.preview === c.id}">
          <div class="character-tile-art"><img src="${characterImage(c, state)}" alt="" loading="lazy" decoding="async"></div>
          <strong>${c.name}</strong><small>${isEquipped ? '✓ Đang chiến đấu' : isOwned ? 'Đã mở khóa' : `🔒 ${characterCost(c)} xu`}</small>
        </button>`;
      }).join('')}</div></section>
      <aside class="character-detail">
        <div class="detail-header"><span>${characterLabel(selected)}</span><span>${characterOwnsForm(selected, stage, state) ? '✓ ĐÃ MỞ KHÓA' : '👁 XEM TRƯỚC'}</span></div>
        <div class="character-spotlight" data-character-stage data-idle-image="${form.img}" tabindex="0" role="group" aria-label="Sân khấu nhân vật ${form.name}. Dùng phím mũi tên để di chuyển, phím lên để nhảy, phím cách để tung chiêu." style="--stage-x:${characterStageOffset}px">
          <div class="spotlight-aura"></div><div class="spotlight-floor"></div>
          <div class="character-stage-performer"><div class="rig-3d" data-rig-character="${selected.id}" data-rig-evolution="${stage + 1}" role="img" aria-label="Ảnh nhân vật ${form.name} đang cử động"></div><img src="${form.img}" alt="Nhân vật ${form.name}" class="detail-character-img rig-fallback" decoding="async"></div>
          <div class="stage-spell" aria-live="polite"></div>
          <span class="stage-hint">Kéo nhân vật hoặc dùng các nút bên dưới</span>
        </div>
        <div class="character-motion-controls" aria-label="Điều khiển nhân vật">
          <button data-character-move="-1" aria-label="Di chuyển sang trái">◀ Trái</button>
          <button data-character-action="jump" aria-label="Nhảy">⬆ Nhảy</button>
          <button data-character-move="1" aria-label="Di chuyển sang phải">Phải ▶</button>
        </div>
        <h2>${form.name}</h2><p class="character-move-intro">${stage < 0 ? 'Dạng cơ bản' : `Dạng tiến hóa ${stage + 1}/${selected.evolutions.length}`} · ${selected.name}</p>
        ${stage >= 0 ? `<div class="evolution-perks">⚔️ +${(stage + 1) * 12}% sức đánh · 💚 +${(stage + 1) * 10}% hồi máu · 🛡️ giảm ${(stage + 1) * 4} sát thương khi dùng dạng này</div>` : ''}
        ${characterEvolutionRoad(selected, state)}
        ${characterAction(selected, stage, state, coins)}
        <div class="character-move-heading">⚔️ Chạm vào chiêu để xem nhân vật ra đòn</div>
        <div class="character-moves">${[['fire','Đòn cơ bản'],['lightning','Đòn mạnh'],['heal','Hộ mệnh'],['ultimate','Tuyệt chiêu']].map(([key,role]) => {
          const m = moves[key];
          return `<button class="character-move" data-character-action="${key}" aria-label="Thử chiêu ${m.name}"><span style="--move-color:${m.outerColor || '#8b5cf6'}">${m.icon}</span><div><strong>${m.name}</strong><small>${role} · ${characterEffectLabel(m)}</small></div></button>`;
        }).join('')}</div>
      </aside></div></div>`;
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.characterMove) {
    characterMove(Number(button.dataset.characterMove));
    return;
  }
  if (button.dataset.characterAction) {
    characterAnimate(button.dataset.characterAction);
    return;
  }
  if (button.dataset.characterFilter) {
    characterResetMotion();
    characterFilter = button.dataset.characterFilter;
    const current = characterRead(), first = CHARACTER_ROSTER.find(c => characterFilter === 'all' || (characterFilter === 'female' ? c.gender === 'female' : c.category === characterFilter));
    if (first && characterFilter !== 'all' && (characterFilter === 'female' ? characterById(current.preview)?.gender !== 'female' : characterById(current.preview)?.category !== characterFilter)) {
      current.preview = first.id;
      characterSave(current);
    }
    render(); return;
  }
  if (button.dataset.previewCharacter) {
    characterResetMotion();
    const state = characterRead();
    state.preview = button.dataset.previewCharacter;
    characterSave(state); render(); return;
  }
  if (button.dataset.previewForm) {
    characterResetMotion();
    const state = characterRead(), skin = characterById(button.dataset.previewForm);
    const index = Number(button.dataset.formIndex);
    if (index < -1 || index >= skin.evolutions.length) return;
    state.preview = skin.id;
    state.previewStages[skin.id] = index;
    characterSave(state); render(); return;
  }
  if (button.dataset.activateForm) {
    const state = characterRead(), skin = characterById(button.dataset.activateForm);
    const index = Number(button.dataset.formIndex);
    if (!state.owned.includes(skin.id) || !characterOwnsForm(skin, index, state)) return;
    if (index < 0) delete state.forms[skin.id];
    else state.forms[skin.id] = index;
    state.equipped = skin.id;
    characterSave(state); render(); return;
  }
  if (button.dataset.unlockCharacter) {
    const state = characterRead(), skin = characterById(button.dataset.unlockCharacter);
    const cost = characterCost(skin), game = realmGame();
    if (state.owned.includes(skin.id) || game.coins < cost) return;
    game.coins -= cost;
    state.owned.push(skin.id);
    state.equipped = skin.id;
    characterSave(state); realmSave(game); render(); return;
  }
  if (button.dataset.evolveCharacter) {
    const state = characterRead(), skin = characterById(button.dataset.evolveCharacter);
    const index = Number(button.dataset.evolveIndex), evo = skin.evolutions[index];
    if (!evo || !state.owned.includes(skin.id)) return;
    const key = characterFormKey(skin, index), game = realmGame(), cost = characterEvoCost(evo);
    if (!state.ownedForms.includes(key)) {
      if (index > 0 && !characterOwnsForm(skin, index - 1, state)) return;
      if (game.coins < cost || realmLevel() < characterEvoLevel(evo)) return;
      game.coins -= cost;
      state.ownedForms.push(key);
      realmSave(game);
    }
    state.forms[skin.id] = index;
    state.previewStages[skin.id] = index;
    state.equipped = skin.id;
    characterSave(state); render();
  }
});

let characterDrag = null;
document.addEventListener('pointerdown', event => {
  const stage = event.target.closest?.('[data-character-stage]');
  if (!stage || event.button !== 0) return;
  clearTimeout(characterActionTimer);
  stage.querySelector('.detail-character-img').src = stage.dataset.idleImage;
  stage.classList.remove('casting', 'jumping');
  characterDrag = {stage, startX: event.clientX, startOffset: characterStageOffset};
  stage.focus({preventScroll: true});
  stage.setPointerCapture?.(event.pointerId);
});
document.addEventListener('pointermove', event => {
  if (!characterDrag || !characterDrag.stage.isConnected) return;
  const offset = characterDrag.startOffset + event.clientX - characterDrag.startX;
  characterStageOffset = Math.max(-characterStageLimit, Math.min(characterStageLimit, offset));
  characterDrag.stage.style.setProperty('--stage-x', `${characterStageOffset}px`);
  characterDrag.stage.classList.add('walking');
});
const characterEndDrag = () => {
  characterDrag?.stage.classList.remove('walking');
  characterDrag = null;
};
document.addEventListener('pointerup', characterEndDrag);
document.addEventListener('pointercancel', characterEndDrag);
document.addEventListener('keydown', event => {
  if (!document.activeElement?.matches?.('[data-character-stage]')) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    characterMove(event.key === 'ArrowLeft' ? -1 : 1);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    characterAnimate('jump');
  } else if (event.key === ' ') {
    event.preventDefault();
    characterAnimate('fire');
  }
});

(function setupLazyRigLoader() {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
  let webglChecked = null;
  function supportsWebGL() {
    if (webglChecked !== null) return webglChecked;
    try {
      const c = document.createElement('canvas');
      webglChecked = !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('webgl2') || c.getContext('experimental-webgl')));
    } catch { webglChecked = false; }
    return webglChecked;
  }
  function loadRiggedEngineIfNeeded() {
    if (!document.querySelector('.rig-3d[data-rig-character]')) return;
    if (window.RiggedCharacters?.mountAll) { window.RiggedCharacters.mountAll(); return; }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    if (!supportsWebGL() || document.querySelector('script[data-rig-loader]')) return;
    const s = document.createElement('script');
    s.src = 'rigged-characters.js?v=20261202i';
    s.defer = true;
    s.dataset.rigLoader = '1';
    (document.head || document.body)?.appendChild?.(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadRiggedEngineIfNeeded);
  else loadRiggedEngineIfNeeded();
  const mainEl = document.getElementById('mainContent');
  if (mainEl && typeof MutationObserver === 'function') {
    new MutationObserver(loadRiggedEngineIfNeeded).observe(mainEl, { childList: true });
  }
})();
