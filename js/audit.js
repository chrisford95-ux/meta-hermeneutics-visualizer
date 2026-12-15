import {
  AXIS_COLORS,
  EXPLORATORY_UNCERTAINTY_FLOOR,
  PROVENANCE_TIERS
} from './presets.js';

export const WORKBENCH_VERSION = 'v0.2.0';
const STORAGE_KEY = 'chw_workbench_autosave_v1';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtSigned(n) {
  return (n >= 0 ? '+' : '') + Number(n).toFixed(2);
}

export function loadSavedWorkspace() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      activePresetKey: typeof parsed.activePresetKey === 'string' ? parsed.activePresetKey : 'genesis',
      customDataset: parsed.customDataset || null,
      overrides: parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null
    };
  } catch {
    return null;
  }
}

export function saveWorkspace({ activePresetKey, customDataset, overrides }) {
  const savedAt = new Date().toISOString();
  try {
    const payload = {
      activePresetKey,
      customDataset: customDataset || null,
      overrides: overrides || {},
      savedAt
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, savedAt };
  } catch (err) {
    return { ok: false, error: err?.message || 'Storage unavailable' };
  }
}

export function clearWorkspace() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function formatSavedTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function rebalanceSimplex(v3, changedIdx, rawVal) {
  const next = v3.slice();
  const val = Math.max(0, Math.min(1, Math.round(rawVal * 100) / 100));
  const others = [0, 1, 2].filter((i) => i !== changedIdx);
  const rem = Math.max(0, Math.round((1 - val) * 100) / 100);
  const sumOthers = v3[others[0]] + v3[others[1]];

  let o0;
  if (sumOthers > 0.0001) {
    o0 = Math.round(rem * (v3[others[0]] / sumOthers) * 100) / 100;
    o0 = Math.min(rem, Math.max(0, o0));
  } else {
    o0 = Math.round((rem / 2) * 100) / 100;
  }
  const o1 = Math.max(0, Math.round((1 - val - o0) * 100) / 100);

  next[changedIdx] = val;
  next[others[0]] = o0;
  next[others[1]] = o1;
  return next;
}

export function computeLiveAdvisories(dataset) {
  const warnings = [];
  if (!dataset || !Array.isArray(dataset.readers)) return warnings;

  let canonicalCount = 0;
  let exploratoryCount = 0;
  let unauditedCount = 0;
  let missingP2Count = 0;
  let v1PresentCount = 0;
  let v1NullCount = 0;

  const hasTwoPassages = Array.isArray(dataset.passages) && dataset.passages.length > 1;

  for (const r of dataset.readers) {
    if (r.provenance === 'canonical') canonicalCount++;
    if (r.provenance === 'exploratory') exploratoryCount++;
    if (!r.human_audited) unauditedCount++;
    if (hasTwoPassages && !r.passages?.P2) missingP2Count++;

    const p1v1 = r.passages?.P1?.v1;
    if (Array.isArray(p1v1)) v1PresentCount++;
    else v1NullCount++;
  }

  if (exploratoryCount > 0 && canonicalCount < 2) {
    warnings.push(
      `Exploratory stance detected with only ${canonicalCount} canonical anchor(s). Include at least 2 canonical benchmark readers for reliable relative calibration.`
    );
  }
  if (unauditedCount > 0) {
    warnings.push(
      `${unauditedCount} reader(s) marked unaudited (human_audited: false). Review their textual evidence before treating coordinates as finalized.`
    );
  }
  if (missingP2Count > 0) {
    warnings.push(
      `${missingP2Count} reader(s) lack a P2 entry and will render statically at P1 without a shift vector.`
    );
  }
  if (v1PresentCount > 0 && v1NullCount > 0) {
    warnings.push(
      `Mixed V1 availability: ${v1NullCount} reader(s) set v1: null and will be hidden in the V1 Cognitive PCA tab.`
    );
  }

  return warnings;
}

export class AuditDrawerController {
  constructor({
    drawerEl,
    subtitleEl,
    readerSelectEl,
    tabP1El,
    tabP2El,
    bodyEl,
    saveStatusEl,
    closeBtnEl,
    resetBtnEl,
    getState,
    onSelectReader,
    onSelectPassage,
    onMutate,
    onResetStudy
  }) {
    this.drawerEl = drawerEl;
    this.subtitleEl = subtitleEl;
    this.readerSelectEl = readerSelectEl;
    this.tabP1El = tabP1El;
    this.tabP2El = tabP2El;
    this.bodyEl = bodyEl;
    this.saveStatusEl = saveStatusEl;
    this.getState = getState;
    this.onSelectReader = onSelectReader;
    this.onSelectPassage = onSelectPassage;
    this.onMutate = onMutate;
    this.onResetStudy = onResetStudy;

    this.activePassage = 'P1';
    this.openState = false;

    closeBtnEl.addEventListener('click', () => this.close());
    resetBtnEl.addEventListener('click', () => this.onResetStudy?.());

    readerSelectEl.addEventListener('change', (e) => {
      this.onSelectReader?.(e.target.value);
    });

    tabP1El.addEventListener('click', () => this.setPassage('P1'));
    tabP2El.addEventListener('click', () => this.setPassage('P2'));
  }

  isOpen() {
    return this.openState;
  }

  open(passageId = null) {
    const st = this.getState();
    const hasP2 = st.dataset?.passages?.length > 1;
    if (passageId === 'P2' && hasP2) {
      this.activePassage = 'P2';
    } else if (passageId === 'P1') {
      this.activePassage = 'P1';
    } else {
      this.activePassage = hasP2 && st.morphT >= 0.5 ? 'P2' : 'P1';
    }

    this.openState = true;
    this.drawerEl.classList.remove('hidden');
    this.onSelectPassage?.(this.activePassage);
    this.render();
  }

  close() {
    this.openState = false;
    this.drawerEl.classList.add('hidden');
  }

  setPassage(pid) {
    const st = this.getState();
    const hasP2 = st.dataset?.passages?.length > 1;
    this.activePassage = pid === 'P2' && hasP2 ? 'P2' : 'P1';
    this.onSelectPassage?.(this.activePassage);
    this.render();
  }

  setSaveStatus(text) {
    this.saveStatusEl.textContent = text;
  }

  render() {
    if (!this.openState) return;
    const { dataset, modelsConfig, selectedId, activeModel } = this.getState();
    if (!dataset) return;

    const hasP2 = dataset.passages.length > 1;
    if (!hasP2) this.activePassage = 'P1';

    this.tabP1El.classList.toggle('active', this.activePassage === 'P1');
    this.tabP2El.classList.toggle('active', this.activePassage === 'P2');
    this.tabP2El.classList.toggle('hidden', !hasP2);

    this.readerSelectEl.innerHTML = '';
    for (const r of dataset.readers) {
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.name;
      this.readerSelectEl.appendChild(opt);
    }
    this.readerSelectEl.value = selectedId || dataset.readers[0]?.id || '';

    const reader = dataset.readers.find((r) => r.id === this.readerSelectEl.value);
    if (!reader) {
      this.bodyEl.innerHTML = '<p class="audit-note">No reader available to edit.</p>';
      return;
    }

    const passageObj = dataset.passages.find((p) => p.id === this.activePassage);
    this.subtitleEl.textContent = `${reader.name} · ${this.activePassage}: ${passageObj?.label || ''}`;

    const entry = reader.passages?.[this.activePassage];
    const minU = reader.provenance === 'exploratory' ? EXPLORATORY_UNCERTAINTY_FLOOR : 0.03;

    let html = `
      <div class="audit-section">
        <div class="audit-section-head">
          <h3>Provenance &amp; Audit Status</h3>
        </div>
        <div class="audit-meta-grid">
          <label class="stack-field">
            <span class="field-label">Provenance Tier</span>
            <select id="aud-provenance">
              ${Object.entries(PROVENANCE_TIERS)
                .map(
                  ([key, meta]) =>
                    `<option value="${key}" ${reader.provenance === key ? 'selected' : ''}>${escapeHtml(meta.label)}</option>`
                )
                .join('')}
            </select>
          </label>
          <div class="audit-slider-row">
            <div class="audit-slider-head">
              <span class="field-label">Uncertainty (u)</span>
              <span id="aud-u-val" class="audit-val-chip">${reader.uncertainty.toFixed(2)}</span>
            </div>
            <input
              id="aud-uncertainty"
              class="audit-range"
              type="range"
              min="${minU.toFixed(2)}"
              max="0.50"
              step="0.01"
              value="${Math.max(minU, reader.uncertainty).toFixed(2)}"
            />
            <div class="audit-poles-micro">
              <span>Min ${minU.toFixed(2)}${reader.provenance === 'exploratory' ? ' (floor)' : ''}</span>
              <span>0.50</span>
            </div>
          </div>
        </div>

        <label class="audit-toggle-card">
          <span><strong>Human Audited</strong> (mark scores verified against primary text)</span>
          <input id="aud-human-audited" type="checkbox" ${reader.human_audited ? 'checked' : ''} />
        </label>
      </div>
    `;

    if (!entry) {
      html += `
        <div class="audit-section">
          <p class="audit-note">${escapeHtml(reader.name)} has no ${this.activePassage} entry yet.</p>
          <button id="aud-create-p2" class="btn btn-primary btn-sm" type="button">
            Initialize ${this.activePassage} from P1 Coordinates
          </button>
        </div>
      `;
      this.bodyEl.innerHTML = html;
      this._bindMetaHandlers(reader);
      const createBtn = this.bodyEl.querySelector('#aud-create-p2');
      if (createBtn) {
        createBtn.addEventListener('click', () => {
          const p1 = reader.passages.P1;
          reader.passages[this.activePassage] = {
            evidence: p1.evidence,
            axis_rationale: p1.axis_rationale || '',
            v1: Array.isArray(p1.v1) ? p1.v1.slice() : null,
            v2: p1.v2.slice(),
            v3: p1.v3.slice()
          };
          this.onMutate?.({ v1Changed: true });
          this.render();
        });
      }
      return;
    }

    // V1 Section (supports null toggle for secular texts)
    const hasV1 = Array.isArray(entry.v1);
    html += `
      <div class="audit-section ${activeModel === 'v1' ? 'active-model-section' : ''}">
        <div class="audit-section-head">
          <h3>${escapeHtml(modelsConfig.v1.label)}</h3>
          <label class="checkbox-field" style="font-size:0.74rem;">
            <input id="aud-v1-enabled" type="checkbox" ${hasV1 ? 'checked' : ''} />
            <span>Enable V1</span>
          </label>
        </div>
        ${
          hasV1
            ? modelsConfig.v1.axes
                .map(
                  (ax, i) => `
                    <div class="audit-slider-row">
                      <div class="audit-slider-head">
                        <span class="audit-axis-label">
                          <span class="audit-dot" style="background:${AXIS_COLORS.cube[i]}"></span>
                          ${escapeHtml(ax.title)} (${ax.key})
                        </span>
                        <span id="aud-v1-${i}-val" class="audit-val-chip">${fmtSigned(entry.v1[i])}</span>
                      </div>
                      <input
                        class="audit-range"
                        data-cube-model="v1"
                        data-axis-idx="${i}"
                        type="range"
                        min="-1"
                        max="1"
                        step="0.05"
                        value="${entry.v1[i].toFixed(2)}"
                      />
                      <div class="audit-poles-micro">
                        <span>-1.0 ${escapeHtml(ax.shortNeg)}</span>
                        <span>+1.0 ${escapeHtml(ax.shortPos)}</span>
                      </div>
                    </div>`
                )
                .join('')
            : '<p class="audit-note">Set to <code>v1: null</code> (secular mode). Check "Enable V1" to score Transcendent Alignment.</p>'
        }
      </div>
    `;

    // V2 Section
    html += `
      <div class="audit-section ${activeModel === 'v2' ? 'active-model-section' : ''}">
        <div class="audit-section-head">
          <h3>${escapeHtml(modelsConfig.v2.label)}</h3>
        </div>
        ${modelsConfig.v2.axes
          .map(
            (ax, i) => `
              <div class="audit-slider-row">
                <div class="audit-slider-head">
                  <span class="audit-axis-label">
                    <span class="audit-dot" style="background:${AXIS_COLORS.cube[i]}"></span>
                    ${escapeHtml(ax.title)} (${ax.key})
                  </span>
                  <span id="aud-v2-${i}-val" class="audit-val-chip">${fmtSigned(entry.v2[i])}</span>
                </div>
                <input
                  class="audit-range"
                  data-cube-model="v2"
                  data-axis-idx="${i}"
                  type="range"
                  min="-1"
                  max="1"
                  step="0.05"
                  value="${entry.v2[i].toFixed(2)}"
                />
                <div class="audit-poles-micro">
                  <span>-1.0 ${escapeHtml(ax.shortNeg)}</span>
                  <span>+1.0 ${escapeHtml(ax.shortPos)}</span>
                </div>
              </div>`
          )
          .join('')}
      </div>
    `;

    // V3 Prism Section (auto-balanced simplex + vertical stance)
    const v3Colors = [AXIS_COLORS.prism.pB, AXIS_COLORS.prism.pI, AXIS_COLORS.prism.pF];
    const [pB, pI, pF, sVal] = entry.v3;
    html += `
      <div class="audit-section ${activeModel === 'v3' ? 'active-model-section' : ''}">
        <div class="audit-section-head">
          <h3>${escapeHtml(modelsConfig.v3.label)}</h3>
          <span class="audit-val-chip" id="aud-v3-sum">Sum: 100%</span>
        </div>

        <div class="audit-simplex-bar" aria-hidden="true">
          <div id="aud-bar-0" class="audit-simplex-seg" style="width:${(pB * 100).toFixed(1)}%; background:${v3Colors[0]}"></div>
          <div id="aud-bar-1" class="audit-simplex-seg" style="width:${(pI * 100).toFixed(1)}%; background:${v3Colors[1]}"></div>
          <div id="aud-bar-2" class="audit-simplex-seg" style="width:${(pF * 100).toFixed(1)}%; background:${v3Colors[2]}"></div>
        </div>

        ${modelsConfig.v3.vertices
          .map(
            (v, i) => `
              <div class="audit-slider-row">
                <div class="audit-slider-head">
                  <span class="audit-axis-label">
                    <span class="audit-dot" style="background:${v3Colors[i]}"></span>
                    ${escapeHtml(v.label)} (${v.key})
                  </span>
                  <span id="aud-v3-${i}-val" class="audit-val-chip">${Math.round(entry.v3[i] * 100)}% (${entry.v3[i].toFixed(2)})</span>
                </div>
                <input
                  id="aud-v3-range-${i}"
                  class="audit-range"
                  data-simplex-idx="${i}"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value="${entry.v3[i].toFixed(2)}"
                />
              </div>`
          )
          .join('')}

        <div class="audit-slider-row" style="border-top:1px solid var(--border); padding-top:8px;">
          <div class="audit-slider-head">
            <span class="audit-axis-label">
              <span class="audit-dot" style="background:${AXIS_COLORS.prism.s}"></span>
              ${escapeHtml(modelsConfig.v3.vertical.title)} (s)
            </span>
            <span id="aud-v3-s-val" class="audit-val-chip">${fmtSigned(sVal)}</span>
          </div>
          <input
            id="aud-v3-s"
            class="audit-range"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            value="${sVal.toFixed(2)}"
          />
          <div class="audit-poles-micro">
            <span>-1.0 ${escapeHtml(modelsConfig.v3.vertical.shortNeg)}</span>
            <span>+1.0 ${escapeHtml(modelsConfig.v3.vertical.shortPos)}</span>
          </div>
        </div>
      </div>
    `;

    // Evidence & Axis Rationale Section
    html += `
      <div class="audit-section">
        <div class="audit-section-head">
          <h3>Evidence &amp; Axis Rationale (${this.activePassage})</h3>
        </div>
        <label class="stack-field">
          <span class="field-label">Primary Textual Evidence</span>
          <textarea id="aud-evidence" rows="3">${escapeHtml(entry.evidence)}</textarea>
          <span id="aud-evidence-err" class="audit-error-note ${entry.evidence.trim() ? 'hidden' : ''}">
            Evidence cannot be blank for valid JSON export.
          </span>
        </label>
        <label class="stack-field">
          <span class="field-label">Axis Rationale</span>
          <textarea id="aud-rationale" rows="3">${escapeHtml(entry.axis_rationale || '')}</textarea>
        </label>
      </div>
    `;

    this.bodyEl.innerHTML = html;
    this._bindMetaHandlers(reader);
    this._bindCoordinateHandlers(reader, entry);
  }

  _bindMetaHandlers(reader) {
    const provSel = this.bodyEl.querySelector('#aud-provenance');
    const uncRange = this.bodyEl.querySelector('#aud-uncertainty');
    const uncVal = this.bodyEl.querySelector('#aud-u-val');
    const auditChk = this.bodyEl.querySelector('#aud-human-audited');

    provSel?.addEventListener('change', (e) => {
      const nextTier = e.target.value;
      reader.provenance = nextTier;
      if (nextTier === 'exploratory' && reader.uncertainty < EXPLORATORY_UNCERTAINTY_FLOOR) {
        reader.uncertainty = EXPLORATORY_UNCERTAINTY_FLOOR;
      } else if (nextTier !== 'exploratory' && reader.uncertainty > PROVENANCE_TIERS[nextTier].max) {
        reader.uncertainty = PROVENANCE_TIERS[nextTier].defaultUncertainty;
      }
      this.onMutate?.();
      this.render();
    });

    uncRange?.addEventListener('input', (e) => {
      const minU = reader.provenance === 'exploratory' ? EXPLORATORY_UNCERTAINTY_FLOOR : 0.03;
      const val = Math.max(minU, Math.min(0.5, Number(e.target.value)));
      reader.uncertainty = Math.round(val * 100) / 100;
      if (uncVal) uncVal.textContent = reader.uncertainty.toFixed(2);
      this.onMutate?.();
    });

    auditChk?.addEventListener('change', (e) => {
      reader.human_audited = Boolean(e.target.checked);
      this.onMutate?.();
    });
  }

  _bindCoordinateHandlers(reader, entry) {
    // V1 Enable / Null toggle
    const v1Toggle = this.bodyEl.querySelector('#aud-v1-enabled');
    v1Toggle?.addEventListener('change', (e) => {
      entry.v1 = e.target.checked ? [0, 0, 0] : null;
      this.onMutate?.({ v1Changed: true });
      this.render();
    });

    // V1 & V2 cube sliders (live 60fps updates without rebuilding DOM)
    this.bodyEl.querySelectorAll('[data-cube-model]').forEach((input) => {
      input.addEventListener('input', (e) => {
        const modelKey = e.target.dataset.cubeModel;
        const axisIdx = Number(e.target.dataset.axisIdx);
        const val = Math.round(Number(e.target.value) * 100) / 100;
        if (!Array.isArray(entry[modelKey])) return;
        entry[modelKey][axisIdx] = val;

        const chip = this.bodyEl.querySelector(`#aud-${modelKey}-${axisIdx}-val`);
        if (chip) chip.textContent = fmtSigned(val);
        this.onMutate?.();
      });
    });

    // V3 auto-balanced simplex sliders
    this.bodyEl.querySelectorAll('[data-simplex-idx]').forEach((input) => {
      input.addEventListener('input', (e) => {
        const idx = Number(e.target.dataset.simplexIdx);
        const nextV3 = rebalanceSimplex(entry.v3, idx, Number(e.target.value));
        entry.v3 = nextV3;

        for (let i = 0; i < 3; i++) {
          const slider = this.bodyEl.querySelector(`#aud-v3-range-${i}`);
          const chip = this.bodyEl.querySelector(`#aud-v3-${i}-val`);
          const bar = this.bodyEl.querySelector(`#aud-bar-${i}`);
          if (slider && i !== idx) slider.value = nextV3[i].toFixed(2);
          if (chip) chip.textContent = `${Math.round(nextV3[i] * 100)}% (${nextV3[i].toFixed(2)})`;
          if (bar) bar.style.width = `${(nextV3[i] * 100).toFixed(1)}%`;
        }
        this.onMutate?.();
      });
    });

    // V3 vertical stance slider
    const sInput = this.bodyEl.querySelector('#aud-v3-s');
    sInput?.addEventListener('input', (e) => {
      const val = Math.round(Number(e.target.value) * 100) / 100;
      entry.v3[3] = val;
      const chip = this.bodyEl.querySelector('#aud-v3-s-val');
      if (chip) chip.textContent = fmtSigned(val);
      this.onMutate?.();
    });

    // Evidence & Rationale textareas
    const evInput = this.bodyEl.querySelector('#aud-evidence');
    const evErr = this.bodyEl.querySelector('#aud-evidence-err');
    evInput?.addEventListener('input', (e) => {
      entry.evidence = e.target.value;
      evErr?.classList.toggle('hidden', Boolean(entry.evidence.trim()));
      this.onMutate?.();
    });

    const ratInput = this.bodyEl.querySelector('#aud-rationale');
    ratInput?.addEventListener('input', (e) => {
      entry.axis_rationale = e.target.value;
      this.onMutate?.();
    });
  }
}
