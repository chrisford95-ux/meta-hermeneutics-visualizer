import {
  APP_VERSION,
  AXIS_COLORS,
  PRESETS,
  PRISM_ALLOCATION_RUBRIC,
  PROVENANCE_TIERS,
  REGISTER_MODES,
  buildLlmPrompt
} from './presets.js';
import {
  computeDistance,
  computeShiftMagnitude,
  datasetHasV1,
  getReaderVec,
  interpolateVec,
  mergeModelsConfig,
  validateDataset
} from './validator.js';
import { HermeneuticsScene, getCameraPresetsForModel } from './scene3d.js';
import {
  AuditDrawerController,
  clearWorkspace,
  computeLiveAdvisories,
  formatSavedTime,
  loadSavedWorkspace,
  saveWorkspace
} from './audit.js';

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(n) {
  return (n >= 0 ? '+' : '') + n.toFixed(2);
}

function renderRegisterModeBadge(modeKey, prefix = '') {
  if (!modeKey || !REGISTER_MODES[modeKey]) return '';
  const meta = REGISTER_MODES[modeKey];
  const label = prefix ? `${prefix}: ${meta.label}` : meta.label;
  return `<span class="badge" style="color:${meta.color}; border-color:${meta.color}66;" title="${escapeHtml(meta.desc)}">${escapeHtml(label)}</span>`;
}

const state = {
  presetKey: 'genesis',
  customDataset: null,
  savedOverrides: {},
  dataset: null,
  modelsConfig: null,
  warnings: [],
  activeModel: 'v2',
  morphT: 1.0,
  selectedId: null,
  compareId: null,
  activeEvidencePassage: 'P1',
  activeRubricTab: 'v2',
  keyCollapsed: false,
  morphAnimId: null,
  autosaveTimer: null
};

let scene3d = null;
let auditDrawer = null;

function init() {
  $('app-version').textContent = APP_VERSION;

  scene3d = new HermeneuticsScene(
    $('scene-canvas'),
    $('viewport-wrap'),
    $('labels-layer'),
    (clickedReaderId) => {
      if (!clickedReaderId || clickedReaderId === state.selectedId) return;
      state.selectedId = clickedReaderId;
      if (state.compareId === state.selectedId) {
        const other = state.dataset.readers.find((r) => r.id !== state.selectedId);
        state.compareId = other ? other.id : state.selectedId;
      }
      syncSelectors();
      renderSceneAndInspector();
      if (auditDrawer?.isOpen()) auditDrawer.render();
    }
  );

  auditDrawer = new AuditDrawerController({
    drawerEl: $('audit-drawer'),
    subtitleEl: $('audit-subtitle'),
    readerSelectEl: $('audit-reader-select'),
    tabP1El: $('audit-tab-p1'),
    tabP2El: $('audit-tab-p2'),
    bodyEl: $('audit-body'),
    saveStatusEl: $('audit-save-status'),
    closeBtnEl: $('btn-close-audit'),
    resetBtnEl: $('btn-reset-study'),
    getState: () => state,
    onSelectReader: (readerId) => {
      state.selectedId = readerId;
      if (state.compareId === state.selectedId) {
        const other = state.dataset.readers.find((r) => r.id !== state.selectedId);
        state.compareId = other ? other.id : state.selectedId;
      }
      syncSelectors();
      renderSceneAndInspector();
      auditDrawer.render();
    },
    onSelectPassage: (pid) => {
      state.activeEvidencePassage = pid;
      if (state.dataset.passages.length > 1) {
        state.morphT = pid === 'P2' ? 1.0 : 0.0;
        $('morph-slider').value = String(Math.round(state.morphT * 100));
      }
      renderSceneAndInspector();
    },
    onMutate: (opts = {}) => {
      state.warnings = computeLiveAdvisories(state.dataset);
      renderAdvisoryBanner();

      if (opts.v1Changed) {
        const hasV1 = datasetHasV1(state.dataset);
        $('tab-v1-badge').classList.toggle('hidden', hasV1);
        $('v1-empty-banner').classList.toggle('hidden', !(state.activeModel === 'v1' && !hasV1));
      }

      renderSceneAndInspector();
      scheduleAutosave();
    },
    onResetStudy: () => resetCurrentStudyEdits()
  });

  // Restore any localStorage autosaved edits before initial load
  const saved = loadSavedWorkspace();
  let startKey = 'genesis';
  if (saved) {
    state.savedOverrides = saved.overrides || {};
    if (saved.customDataset) {
      const checkCustom = validateDataset(saved.customDataset);
      if (checkCustom.ok) state.customDataset = checkCustom.dataset;
    }
    if (saved.activePresetKey === 'custom' && state.customDataset) {
      startKey = 'custom';
    } else if (PRESETS[saved.activePresetKey]) {
      startKey = saved.activePresetKey;
    }
    const timeStr = formatSavedTime(saved.savedAt);
    updateAutosaveIndicators(timeStr ? `Restored local save (${timeStr})` : 'Restored local save', false);
  }

  populatePresetSelect();
  bindEvents();
  loadPreset(startKey, false);
}

function updateAutosaveIndicators(text, isSaving = false) {
  const pill = $('autosave-pill');
  if (!text) {
    pill.classList.add('hidden');
  } else {
    pill.textContent = text;
    pill.classList.remove('hidden');
    pill.classList.toggle('saving', isSaving);
  }
  auditDrawer?.setSaveStatus(text || 'Autosave active');
}

function persistWorkspaceNow() {
  if (state.presetKey === 'custom') {
    state.customDataset = structuredClone(state.dataset);
  } else {
    state.savedOverrides[state.presetKey] = structuredClone(state.dataset);
  }
  const res = saveWorkspace({
    activePresetKey: state.presetKey,
    customDataset: state.customDataset,
    overrides: state.savedOverrides
  });
  if (res.ok) {
    const timeStr = formatSavedTime(res.savedAt);
    updateAutosaveIndicators(`Saved locally · ${timeStr}`, false);
  } else {
    updateAutosaveIndicators('Local save unavailable', true);
  }
}

function scheduleAutosave() {
  updateAutosaveIndicators('Saving locally…', true);
  if (state.autosaveTimer) clearTimeout(state.autosaveTimer);
  state.autosaveTimer = setTimeout(() => {
    state.autosaveTimer = null;
    persistWorkspaceNow();
  }, 260);
}

function resetCurrentStudyEdits() {
  const label = state.presetKey === 'custom'
    ? 'remove your imported custom study from local storage and return to Genesis'
    : `reset "${state.dataset.project}" back to its default coordinates`;
  if (!window.confirm(`Are you sure you want to ${label}?`)) return;

  if (state.presetKey === 'custom') {
    state.customDataset = null;
    state.presetKey = 'genesis';
  } else {
    delete state.savedOverrides[state.presetKey];
  }

  const hasRemaining = Boolean(state.customDataset) || Object.keys(state.savedOverrides).length > 0;
  if (hasRemaining) {
    saveWorkspace({
      activePresetKey: state.presetKey,
      customDataset: state.customDataset,
      overrides: state.savedOverrides
    });
    updateAutosaveIndicators('Study reset to default', false);
  } else {
    clearWorkspace();
    updateAutosaveIndicators('', false);
  }

  populatePresetSelect();
  loadPreset(state.presetKey, false);
  if (auditDrawer?.isOpen()) auditDrawer.render();
}

function populatePresetSelect() {
  const select = $('preset-select');
  select.innerHTML = '';
  for (const [key, preset] of Object.entries(PRESETS)) {
    const opt = document.createElement('option');
    opt.value = key;
    const editedMark = state.savedOverrides[key] ? ' (Edited)' : '';
    opt.textContent = `${preset.project}${editedMark}`;
    select.appendChild(opt);
  }
  if (state.customDataset) {
    const opt = document.createElement('option');
    opt.value = 'custom';
    opt.textContent = `Imported: ${state.customDataset.project}`;
    select.appendChild(opt);
  }
  select.value = state.presetKey;
}

function loadPreset(key, persistSelection = true) {
  state.presetKey = key;
  let raw;
  if (key === 'custom' && state.customDataset) {
    raw = state.customDataset;
  } else if (state.savedOverrides[key]) {
    raw = state.savedOverrides[key];
  } else {
    raw = PRESETS[key];
  }

  const result = validateDataset(raw);
  if (!result.ok) {
    console.error('Preset validation failed:', result.errors);
    return;
  }
  applyValidatedDataset(result);
  $('preset-select').value = key;

  if (persistSelection && (state.customDataset || Object.keys(state.savedOverrides).length > 0)) {
    saveWorkspace({
      activePresetKey: state.presetKey,
      customDataset: state.customDataset,
      overrides: state.savedOverrides
    });
  }
  if (auditDrawer?.isOpen()) auditDrawer.render();
}

function applyValidatedDataset(result) {
  state.dataset = result.dataset;
  state.modelsConfig = mergeModelsConfig(result.dataset.models);
  state.warnings = computeLiveAdvisories(state.dataset);

  const hasV1 = datasetHasV1(state.dataset);
  $('tab-v1-badge').classList.toggle('hidden', hasV1);

  if (!hasV1 && state.activeModel === 'v1') {
    state.activeModel = 'v2';
  }

  const ids = state.dataset.readers.map((r) => r.id);
  if (ids.includes('calvin') && ids.includes('frei')) {
    state.selectedId = 'calvin';
    state.compareId = 'frei';
  } else {
    state.selectedId = ids[0] || null;
    state.compareId = ids[1] || ids[0] || null;
  }

  const hasTwoPassages = state.dataset.passages.length > 1;
  state.morphT = hasTwoPassages ? 1.0 : 0.0;
  $('morph-slider').value = String(Math.round(state.morphT * 100));
  state.activeEvidencePassage = 'P1';

  $('project-domain-tag').textContent = state.dataset.domain.replace(/_/g, ' ');
  $('passage-bar').classList.toggle('hidden', !hasTwoPassages);
  $('ev-tab-p2').classList.toggle('hidden', !hasTwoPassages);

  if (hasTwoPassages) {
    $('p1-label-chip').textContent = `P1: ${state.dataset.passages[0].label}`;
    $('p2-label-chip').textContent = `P2: ${state.dataset.passages[1].label}`;
  }

  syncSelectors();
  renderAdvisoryBanner();
  switchModel(state.activeModel, true);
}

function syncSelectors() {
  const readerSel = $('reader-select');
  const compareSel = $('compare-select');
  const readers = state.dataset?.readers || [];

  readerSel.innerHTML = '';
  compareSel.innerHTML = '';

  for (const r of readers) {
    const optA = document.createElement('option');
    optA.value = r.id;
    optA.textContent = r.name;
    readerSel.appendChild(optA);

    const optB = document.createElement('option');
    optB.value = r.id;
    optB.textContent = r.name;
    compareSel.appendChild(optB);
  }

  if (state.selectedId) readerSel.value = state.selectedId;
  if (state.compareId) compareSel.value = state.compareId;
}

function switchModel(modelId, instantCamera = false) {
  state.activeModel = modelId;

  document.querySelectorAll('.tab-btn[data-model]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.model === modelId);
  });

  const hasV1 = datasetHasV1(state.dataset);
  const showV1Empty = modelId === 'v1' && !hasV1;
  $('v1-empty-banner').classList.toggle('hidden', !showV1Empty);

  scene3d.setModelEnvelope(modelId, state.modelsConfig);
  renderCameraPresets(modelId);

  const presets = getCameraPresetsForModel(modelId);
  scene3d.setCameraView(presets[0].pos, presets[0].target, instantCamera);

  renderAxisKey();
  renderSceneAndInspector();
  if (auditDrawer?.isOpen()) auditDrawer.render();
}

function renderCameraPresets(modelId) {
  const wrap = $('camera-presets');
  const presets = getCameraPresetsForModel(modelId);
  wrap.innerHTML = '';

  presets.forEach((p, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cam-btn ${idx === 0 ? 'active' : ''}`;
    btn.textContent = p.label;
    btn.addEventListener('click', () => {
      wrap.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      scene3d.setCameraView(p.pos, p.target, false);
    });
    wrap.appendChild(btn);
  });
}

function renderAxisKey() {
  const model = state.modelsConfig[state.activeModel];
  $('axis-key-title').textContent = `${model.label} — Visual Key`;
  const body = $('axis-key-body');

  if (state.activeModel === 'v3') {
    const vColors = [AXIS_COLORS.prism.pB, AXIS_COLORS.prism.pI, AXIS_COLORS.prism.pF];
    const vertexRows = model.vertices
      .map(
        (v, i) => `
          <div class="axis-key-row">
            <span class="axis-swatch" style="background:${vColors[i]}"></span>
            <div class="axis-key-text">
              <strong>${escapeHtml(v.label)} (${v.key})</strong>
              <span class="axis-poles-line">${escapeHtml(v.desc)}</span>
            </div>
          </div>`
      )
      .join('');

    const vert = model.vertical;
    const verticalRow = `
      <div class="axis-key-row">
        <span class="axis-swatch" style="background:${AXIS_COLORS.prism.s}"></span>
        <div class="axis-key-text">
          <strong>Vertical: ${escapeHtml(vert.title)} (s)</strong>
          <span class="axis-poles-line">
            <span class="pole-neg">-1.0 ${escapeHtml(vert.neg)}</span> ↔
            <span class="pole-pos">+1.0 ${escapeHtml(vert.pos)}</span>
          </span>
        </div>
      </div>`;
    body.innerHTML = vertexRows + verticalRow;
  } else {
    body.innerHTML = model.axes
      .map(
        (ax, i) => `
          <div class="axis-key-row">
            <span class="axis-swatch" style="background:${AXIS_COLORS.cube[i]}"></span>
            <div class="axis-key-text">
              <strong>Axis ${i + 1}: ${escapeHtml(ax.title)} (${ax.key})</strong>
              <span class="axis-poles-line">
                <span class="pole-neg">-1.0 ${escapeHtml(ax.neg)}</span> · 0.0 Mid ·
                <span class="pole-pos">+1.0 ${escapeHtml(ax.pos)}</span>
              </span>
            </div>
          </div>`
      )
      .join('');
  }
}

function renderAdvisoryBanner() {
  const banner = $('advisory-banner');
  if (!state.warnings.length) {
    banner.classList.add('hidden');
    banner.innerHTML = '';
    return;
  }
  banner.classList.remove('hidden');
  banner.innerHTML =
    '<strong>Epistemic Advisories</strong><ul>' +
    state.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('') +
    '</ul>';
}

function renderSceneAndInspector() {
  const pct = Math.round(state.morphT * 100);
  const tag = pct === 0 ? ' (P1)' : (pct === 100 ? ' (P2)' : '');
  $('morph-readout').textContent = `${pct}%${tag}`;

  scene3d.renderReaders({
    dataset: state.dataset,
    modelId: state.activeModel,
    morphT: state.morphT,
    selectedId: state.selectedId,
    compareId: state.compareId
  });

  renderInspector();
  renderElasticityList();
}

function formatVecReadout(modelId, vec) {
  if (!vec) return 'null (omitted)';
  if (modelId === 'v3') {
    return `B:${Math.round(vec[0] * 100)}% I:${Math.round(vec[1] * 100)}% F:${Math.round(vec[2] * 100)}% | s:${fmtNum(vec[3])}`;
  }
  return `[${fmtNum(vec[0])}, ${fmtNum(vec[1])}, ${fmtNum(vec[2])}]`;
}

function renderInspector() {
  const readerA = state.dataset.readers.find((r) => r.id === state.selectedId);
  const readerB = state.dataset.readers.find((r) => r.id === state.compareId);
  const metaEl = $('reader-meta');
  const distEl = $('distance-readout');

  if (!readerA) {
    metaEl.innerHTML = '';
    distEl.innerHTML = '<p>No reader selected.</p>';
    return;
  }

  const hasTwoPassages = state.dataset.passages.length > 1;
  const provClass = `badge-${readerA.provenance}`;
  const auditClass = readerA.human_audited ? 'badge-audited' : 'badge-unaudited';
  const auditLabel = readerA.human_audited ? 'Human Audited' : 'Unaudited LLM';

  // Optional register_mode badge (tracks P1 -> P2 morph position when present)
  const modeP1 = readerA.passages?.P1?.register_mode || null;
  const modeP2 = hasTwoPassages ? (readerA.passages?.P2?.register_mode || null) : null;
  let registerBadgeHtml = '';
  if (hasTwoPassages && modeP1 && modeP2 && modeP1 !== modeP2) {
    const activePid = state.morphT >= 0.5 ? 'P2' : 'P1';
    const activeMode = activePid === 'P2' ? modeP2 : modeP1;
    registerBadgeHtml = renderRegisterModeBadge(activeMode, `${activePid} Mode`);
  } else {
    const activeMode = (hasTwoPassages && state.morphT >= 0.5 ? modeP2 : modeP1) || modeP1 || modeP2;
    registerBadgeHtml = renderRegisterModeBadge(activeMode, 'Mode');
  }

  metaEl.innerHTML = `
    ${readerA.school ? `<span class="badge">${escapeHtml(readerA.school)}</span>` : ''}
    <span class="badge ${provClass}">${escapeHtml(PROVENANCE_TIERS[readerA.provenance].label)}</span>
    <span class="badge">u = ${readerA.uncertainty.toFixed(2)}</span>
    <span class="badge ${auditClass}">${auditLabel}</span>
    ${registerBadgeHtml}
  `;

  const vecA1 = getReaderVec(readerA, 'P1', state.activeModel);
  const vecA2 = hasTwoPassages ? getReaderVec(readerA, 'P2', state.activeModel) : null;
  const vecAAct = vecA2 ? interpolateVec(state.activeModel, vecA1, vecA2, state.morphT) : vecA1;

  const vecB1 = readerB ? getReaderVec(readerB, 'P1', state.activeModel) : null;
  const vecB2 = readerB && hasTwoPassages ? getReaderVec(readerB, 'P2', state.activeModel) : null;
  const vecBAct = vecB2 ? interpolateVec(state.activeModel, vecB1, vecB2, state.morphT) : vecB1;

  if (!vecAAct) {
    distEl.innerHTML = `<div class="coord-line">${escapeHtml(readerA.name)} has <code>v1: null</code> (secular mode). Switch to V2 or V3 to inspect coordinates.</div>`;
  } else {
    const pairDist = vecBAct && readerB && readerB.id !== readerA.id
      ? computeDistance(state.activeModel, vecAAct, vecBAct)
      : null;
    const shiftA = computeShiftMagnitude(state.activeModel, readerA);

    let metricsHtml = '';
    if (state.activeModel === 'v3') {
      metricsHtml = `
        <div class="metric-grid">
          <div class="metric-box">
            <span class="metric-label">Prism Dist</span>
            <span class="metric-val">${pairDist ? pairDist.total.toFixed(2) : '—'}</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">Locus (2D)</span>
            <span class="metric-val">${pairDist ? pairDist.locus.toFixed(2) : '—'}</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">Stance (|Δs|)</span>
            <span class="metric-val">${pairDist ? pairDist.stance.toFixed(2) : '—'}</span>
          </div>
        </div>`;
    } else {
      const p1Pair = vecA1 && vecB1 && readerB && readerB.id !== readerA.id
        ? computeDistance(state.activeModel, vecA1, vecB1)
        : null;
      const p2Pair = vecA2 && vecB2 && readerB && readerB.id !== readerA.id
        ? computeDistance(state.activeModel, vecA2, vecB2)
        : null;
      const pairShiftStr = p1Pair && p2Pair ? `${p1Pair.total.toFixed(2)}→${p2Pair.total.toFixed(2)}` : '—';

      metricsHtml = `
        <div class="metric-grid">
          <div class="metric-box">
            <span class="metric-label">Pair Dist (d)</span>
            <span class="metric-val">${pairDist ? pairDist.total.toFixed(2) : '—'}</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">A Shift ||Δv||</span>
            <span class="metric-val">${shiftA !== null ? shiftA.toFixed(2) : '—'}</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">P1 → P2 Pair</span>
            <span class="metric-val">${pairShiftStr}</span>
          </div>
        </div>`;
    }

    distEl.innerHTML = `
      ${metricsHtml}
      <div class="coord-line"><strong>A (${escapeHtml(readerA.name)}):</strong> ${escapeHtml(formatVecReadout(state.activeModel, vecAAct))}</div>
      ${
        readerB && readerB.id !== readerA.id
          ? `<div class="coord-line"><strong>B (${escapeHtml(readerB.name)}):</strong> ${escapeHtml(formatVecReadout(state.activeModel, vecBAct))}</div>`
          : ''
      }
    `;
  }

  renderEvidenceBox(readerA, readerB);
}

function renderEvidenceBox(readerA, readerB) {
  const pid = state.dataset.passages.length > 1 ? state.activeEvidencePassage : 'P1';
  $('ev-tab-p1').classList.toggle('active', pid === 'P1');
  $('ev-tab-p2').classList.toggle('active', pid === 'P2');

  const entryA = readerA?.passages?.[pid];
  const entryB = readerB && readerB.id !== readerA.id ? readerB.passages?.[pid] : null;
  const box = $('evidence-box');

  if (!entryA) {
    box.innerHTML = `<p class="coord-line">No ${pid} entry recorded for ${escapeHtml(readerA?.name || 'reader')}.</p>`;
    return;
  }

  const modeBadgeA = renderRegisterModeBadge(entryA.register_mode);
  const modeBadgeB = entryB ? renderRegisterModeBadge(entryB.register_mode) : '';

  box.innerHTML = `
    <p>
      <span class="evidence-label">${escapeHtml(readerA.name)} · ${pid} Evidence</span> ${modeBadgeA}<br/>
      ${escapeHtml(entryA.evidence)}
    </p>
    ${entryA.axis_rationale ? `<p><span class="evidence-label">Axis Rationale</span><br/>${escapeHtml(entryA.axis_rationale)}</p>` : ''}
    ${
      entryB
        ? `<p style="border-top:1px solid var(--border); padding-top:6px; margin-top:8px;">
            <span class="evidence-label">${escapeHtml(readerB.name)} · ${pid} Evidence</span> ${modeBadgeB}<br/>
            ${escapeHtml(entryB.evidence)}
          </p>`
        : ''
    }
  `;
}

function renderElasticityList() {
  const listEl = $('elasticity-list');
  const heading = $('elasticity-heading');
  const hasTwoPassages = state.dataset.passages.length > 1;
  const readers = state.dataset.readers;

  if (state.activeModel === 'v1' && !datasetHasV1(state.dataset)) {
    heading.textContent = 'V1 Omitted (Secular Mode)';
    listEl.innerHTML = '<div class="coord-line">Switch to V2 or V3 to inspect elasticity and distances.</div>';
    return;
  }

  let rows = [];
  if (hasTwoPassages) {
    heading.textContent = 'Passage Shift Elasticity (||Δv||)';
    rows = readers
      .map((r) => ({ reader: r, val: computeShiftMagnitude(state.activeModel, r) }))
      .filter((item) => item.val !== null)
      .sort((a, b) => b.val - a.val);
  } else {
    const primary = readers.find((r) => r.id === state.selectedId);
    const vecA = primary ? getReaderVec(primary, 'P1', state.activeModel) : null;
    heading.textContent = primary ? `Distance from ${primary.name} (P1)` : 'Pairwise Distances (P1)';
    rows = readers
      .filter((r) => r.id !== state.selectedId)
      .map((r) => {
        const d = computeDistance(state.activeModel, vecA, getReaderVec(r, 'P1', state.activeModel));
        return { reader: r, val: d ? d.total : null };
      })
      .filter((item) => item.val !== null)
      .sort((a, b) => a.val - b.val);
  }

  if (!rows.length) {
    listEl.innerHTML = '<div class="coord-line">No shift vectors available for this view.</div>';
    return;
  }

  const maxVal = Math.max(0.25, ...rows.map((r) => r.val));
  listEl.innerHTML = rows
    .map(({ reader, val }) => {
      const pct = Math.min(100, Math.round((val / maxVal) * 100));
      const active = reader.id === state.selectedId ? 'active' : '';
      return `
        <div class="elasticity-row ${active}" data-select-reader="${escapeHtml(reader.id)}">
          <span class="elasticity-name">${escapeHtml(reader.name)}</span>
          <span class="elasticity-val">${val.toFixed(2)}</span>
          <div class="elasticity-bar-track">
            <div class="elasticity-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>`;
    })
    .join('');

  listEl.querySelectorAll('[data-select-reader]').forEach((el) => {
    el.addEventListener('click', () => {
      const targetId = el.dataset.selectReader;
      if (hasTwoPassages) {
        state.selectedId = targetId;
        if (state.compareId === state.selectedId) {
          const other = readers.find((r) => r.id !== state.selectedId);
          state.compareId = other ? other.id : state.selectedId;
        }
      } else {
        state.compareId = targetId;
      }
      syncSelectors();
      renderSceneAndInspector();
      if (auditDrawer?.isOpen()) auditDrawer.render();
    });
  });
}

function replayMorph() {
  if (state.morphAnimId) cancelAnimationFrame(state.morphAnimId);
  const start = performance.now();
  const duration = 1500;
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    state.morphT = t;
    $('morph-slider').value = String(Math.round(t * 100));
    renderSceneAndInspector();
    if (t < 1) {
      state.morphAnimId = requestAnimationFrame(step);
    } else {
      state.morphAnimId = null;
    }
  };
  state.morphAnimId = requestAnimationFrame(step);
}

// Modal 1: Rubric Reference
function openRubricModal(tabKey) {
  state.activeRubricTab = tabKey || state.activeModel;
  renderRubricModal();
  $('modal-rubric').classList.remove('hidden');
}

function renderRubricModal() {
  document.querySelectorAll('#rubric-tabs [data-rubric-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.rubricTab === state.activeRubricTab);
  });

  const body = $('rubric-modal-body');
  const tab = state.activeRubricTab;

  if (tab === 'provenance') {
    body.innerHTML = `
      <p class="modal-intro">
        Provenance tiers separate deeply researched historical figures from first-pass exploratory hypotheses. Exploratory stances automatically enforce a <strong>0.25 uncertainty floor</strong>.
      </p>
      <table class="rubric-table">
        <thead><tr><th>Tier</th><th>Uncertainty Range</th><th>Default</th><th>Criteria &amp; Role</th></tr></thead>
        <tbody>
          ${Object.values(PROVENANCE_TIERS)
            .map(
              (t) => `
                <tr>
                  <td><strong>${escapeHtml(t.label)}</strong></td>
                  <td class="rubric-score-cell">${t.min.toFixed(2)} – ${t.max.toFixed(2)}</td>
                  <td class="rubric-score-cell">${t.defaultUncertainty.toFixed(2)}</td>
                  <td>${escapeHtml(t.criteria)}</td>
                </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
    return;
  }

  if (tab === 'v3') {
    const v3 = state.modelsConfig.v3;
    body.innerHTML = `
      <p class="modal-intro">${escapeHtml(v3.subtitle)}</p>
      <table class="rubric-table">
        <thead><tr><th>Simplex Weight</th><th>Allocation Tier</th><th>Operational Meaning</th></tr></thead>
        <tbody>
          ${PRISM_ALLOCATION_RUBRIC.map(
            (r) => `
              <tr>
                <td class="rubric-score-cell">${escapeHtml(r.range)}</td>
                <td><strong>${escapeHtml(r.tier)}</strong></td>
                <td>${escapeHtml(r.desc)}</td>
              </tr>`
          ).join('')}
        </tbody>
      </table>
      <table class="rubric-table">
        <thead><tr><th>Vertical Score (s)</th><th>${escapeHtml(v3.vertical.title)} Anchor</th><th>Description</th></tr></thead>
        <tbody>
          ${v3.vertical.anchors
            .map(
              (a) => `
                <tr>
                  <td class="rubric-score-cell">${escapeHtml(a.score)}</td>
                  <td><strong>${escapeHtml(a.name)}</strong></td>
                  <td>${escapeHtml(a.desc)}</td>
                </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
    return;
  }

  const spec = state.modelsConfig[tab];
  const registerModeTable = tab === 'v2'
    ? `
      <table class="rubric-table">
        <thead>
          <tr>
            <th style="width:185px">Optional <code>register_mode</code></th>
            <th style="width:155px">Badge Label</th>
            <th>Operational Meaning (non-spatial tag; clarifies linguistic mode when <code>v1: null</code>)</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(REGISTER_MODES)
            .map(
              ([key, m]) => `
                <tr>
                  <td class="rubric-score-cell">${escapeHtml(key)}</td>
                  <td>${renderRegisterModeBadge(key)}</td>
                  <td>${escapeHtml(m.desc)}</td>
                </tr>`
            )
            .join('')}
        </tbody>
      </table>`
    : '';

  body.innerHTML = `
    <p class="modal-intro">${escapeHtml(spec.subtitle)}</p>
    ${spec.axes
      .map(
        (ax, i) => `
          <table class="rubric-table">
            <thead>
              <tr>
                <th style="width:72px">Score</th>
                <th style="width:210px">Axis ${i + 1}: ${escapeHtml(ax.title)} (${ax.key})</th>
                <th>Behavioral Anchor (${escapeHtml(ax.neg)} ↔ ${escapeHtml(ax.pos)})</th>
              </tr>
            </thead>
            <tbody>
              ${ax.anchors
                .map(
                  (a) => `
                    <tr>
                      <td class="rubric-score-cell">${escapeHtml(a.score)}</td>
                      <td><strong>${escapeHtml(a.name)}</strong></td>
                      <td>${escapeHtml(a.desc)}</td>
                    </tr>`
                )
                .join('')}
            </tbody>
          </table>`
      )
      .join('')}
    ${registerModeTable}`;
}

// Modal 2: LLM Prompt Bridge
function openPromptModal() {
  $('prompt-project').value = state.dataset.project;
  const domainSel = $('prompt-domain');
  domainSel.value = [...domainSel.options].some((o) => o.value === state.dataset.domain)
    ? state.dataset.domain
    : 'custom';
  $('prompt-p1').value = state.dataset.passages[0]?.label || '';
  $('prompt-p2').value = state.dataset.passages[1]?.label || '';
  $('prompt-readers').value = state.dataset.readers
    .map((r) => `${r.name} (${r.provenance})`)
    .join('\n');
  $('prompt-secular-v1').checked = !datasetHasV1(state.dataset);
  $('copy-status').textContent = '';

  refreshPromptOutput();
  $('modal-prompt').classList.remove('hidden');
}

function refreshPromptOutput() {
  $('prompt-output').value = buildLlmPrompt({
    project: $('prompt-project').value,
    domain: $('prompt-domain').value,
    p1: $('prompt-p1').value,
    p2: $('prompt-p2').value,
    readersText: $('prompt-readers').value,
    secularNullV1: $('prompt-secular-v1').checked
  });
}

async function copyPromptToClipboard() {
  refreshPromptOutput();
  const text = $('prompt-output').value;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = $('prompt-output');
    area.focus();
    area.select();
    document.execCommand('copy');
  }
  $('copy-status').textContent = 'Copied to clipboard!';
  setTimeout(() => {
    $('copy-status').textContent = '';
  }, 2400);
}

// Modal 3: Import & Pre-Flight Validator
function openImportModal() {
  $('preflight-output').classList.add('hidden');
  $('preflight-output').innerHTML = '';
  $('modal-import').classList.remove('hidden');
}

function runPreflightImport() {
  const rawText = $('import-textarea').value;
  const result = validateDataset(rawText);
  const out = $('preflight-output');
  out.classList.remove('hidden');

  if (!result.ok) {
    out.innerHTML = `
      <h4 class="pf-error">Pre-Flight Blocked (${result.errors.length} Hard Error${result.errors.length > 1 ? 's' : ''})</h4>
      <ul class="pf-error">${result.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>
      ${
        result.repairs.length
          ? `<h4 class="pf-repair">Pending Auto-Repairs</h4><ul class="pf-repair">${result.repairs.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>`
          : ''
      }`;
    return;
  }

  state.customDataset = result.dataset;
  state.presetKey = 'custom';
  populatePresetSelect();
  applyValidatedDataset(result);
  persistWorkspaceNow();
  if (auditDrawer?.isOpen()) auditDrawer.render();

  out.innerHTML = `
    <h4 class="pf-ok">Pre-Flight Passed — Loaded "${escapeHtml(result.dataset.project)}" (${result.dataset.readers.length} readers)</h4>
    ${
      result.repairs.length
        ? `<h4 class="pf-repair">Auto-Repairs Applied (${result.repairs.length})</h4><ul class="pf-repair">${result.repairs.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>`
        : '<p class="pf-ok" style="margin:0 0 6px;">Zero repairs needed.</p>'
    }
    ${
      result.warnings.length
        ? `<h4 class="pf-warn">Epistemic Advisories (${result.warnings.length})</h4><ul class="pf-warn">${result.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>`
        : ''
    }`;
}

function exportActiveJson() {
  const slug = state.dataset.project
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'hermeneutics-study';
  const blob = new Blob([JSON.stringify(state.dataset, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function bindEvents() {
  $('preset-select').addEventListener('change', (e) => loadPreset(e.target.value, true));

  $('btn-open-audit').addEventListener('click', () => {
    if (auditDrawer.isOpen()) auditDrawer.close();
    else auditDrawer.open();
  });
  $('btn-card-audit').addEventListener('click', () => auditDrawer.open(state.activeEvidencePassage));

  document.querySelectorAll('.tab-btn[data-model]').forEach((btn) => {
    btn.addEventListener('click', () => switchModel(btn.dataset.model, false));
  });

  $('btn-jump-v2').addEventListener('click', () => switchModel('v2', false));
  $('btn-jump-v3').addEventListener('click', () => switchModel('v3', false));

  $('btn-toggle-key').addEventListener('click', () => {
    state.keyCollapsed = !state.keyCollapsed;
    $('axis-key-body').classList.toggle('hidden', state.keyCollapsed);
    $('btn-toggle-key').textContent = state.keyCollapsed ? 'Show' : 'Hide';
    $('btn-toggle-key').setAttribute('aria-expanded', String(!state.keyCollapsed));
  });

  $('btn-open-rubric').addEventListener('click', () => openRubricModal(state.activeModel));
  $('btn-key-rubric').addEventListener('click', () => openRubricModal(state.activeModel));

  document.querySelectorAll('#rubric-tabs [data-rubric-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeRubricTab = btn.dataset.rubricTab;
      renderRubricModal();
    });
  });

  $('morph-slider').addEventListener('input', (e) => {
    if (state.morphAnimId) {
      cancelAnimationFrame(state.morphAnimId);
      state.morphAnimId = null;
    }
    state.morphT = Number(e.target.value) / 100;
    renderSceneAndInspector();
  });

  $('btn-play-morph').addEventListener('click', replayMorph);

  $('reader-select').addEventListener('change', (e) => {
    state.selectedId = e.target.value;
    renderSceneAndInspector();
    if (auditDrawer?.isOpen()) auditDrawer.render();
  });

  $('compare-select').addEventListener('change', (e) => {
    state.compareId = e.target.value;
    renderSceneAndInspector();
  });

  document.querySelectorAll('.evidence-tabs [data-passage]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeEvidencePassage = btn.dataset.passage;
      renderInspector();
    });
  });

  // Prompt Bridge modal
  $('btn-prompt-bridge').addEventListener('click', openPromptModal);
  $('btn-generate-prompt').addEventListener('click', refreshPromptOutput);
  $('btn-copy-prompt').addEventListener('click', copyPromptToClipboard);
  ['prompt-project', 'prompt-domain', 'prompt-p1', 'prompt-p2', 'prompt-readers', 'prompt-secular-v1'].forEach((id) => {
    $(id).addEventListener('input', refreshPromptOutput);
    $(id).addEventListener('change', refreshPromptOutput);
  });

  // Import modal
  $('btn-import-json').addEventListener('click', openImportModal);
  $('btn-run-validate').addEventListener('click', runPreflightImport);
  $('btn-load-current-json').addEventListener('click', () => {
    $('import-textarea').value = JSON.stringify(state.dataset, null, 2);
  });
  $('import-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $('import-textarea').value = await file.text();
  });

  // Export
  $('btn-export-json').addEventListener('click', exportActiveJson);

  // Close modals (or Audit Drawer if no modal is open)
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => $(btn.dataset.closeModal).classList.add('hidden'));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openModals = [...document.querySelectorAll('.modal-backdrop:not(.hidden)')];
    if (openModals.length > 0) {
      openModals.forEach((m) => m.classList.add('hidden'));
    } else if (auditDrawer?.isOpen()) {
      auditDrawer.close();
    }
  });
}

init();
