import {
  DEFAULT_MODELS,
  EXPLORATORY_UNCERTAINTY_FLOOR,
  MAX_PASSAGES,
  PROVENANCE_TIERS,
  REGISTER_MODES
} from './presets.js';

const SQRT3 = Math.sqrt(3);

export function stripCodeFences(rawText) {
  if (typeof rawText !== 'string') return '';
  let s = rawText.trim();
  const fenceMatch = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    s = fenceMatch[1].trim();
  }
  return s;
}

export function sanitizeJsonText(rawText) {
  let out = '';
  let inString = false;
  let openedWithSmartQuote = false;
  let escaped = false;
  let fixedControlChars = 0;
  let fixedSmartQuotes = 0;

  const isSmartDouble = (ch) =>
    ch === '\u201C' || ch === '\u201D' || ch === '\u201E' || ch === '\u201F';

  // Pass 1: repair smart double quotes and raw control characters inside strings
  for (let i = 0; i < rawText.length; i++) {
    const ch = rawText[i];
    const code = rawText.charCodeAt(i);

    if (!inString) {
      if (ch === '"') {
        inString = true;
        openedWithSmartQuote = false;
        out += ch;
      } else if (isSmartDouble(ch)) {
        inString = true;
        openedWithSmartQuote = true;
        fixedSmartQuotes++;
        out += '"';
      } else {
        out += ch;
      }
      continue;
    }

    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }

    if (ch === '\\') {
      out += ch;
      escaped = true;
      continue;
    }

    if (ch === '"' && !openedWithSmartQuote) {
      inString = false;
      out += ch;
      continue;
    }

    if (isSmartDouble(ch)) {
      fixedSmartQuotes++;
      if (openedWithSmartQuote) {
        inString = false;
        openedWithSmartQuote = false;
        out += '"';
      } else {
        out += '\\"';
      }
      continue;
    }

    if (code < 0x20) {
      fixedControlChars++;
      if (ch === '\r' && rawText[i + 1] === '\n') i++;
      if ((ch === '\n' || ch === '\r' || ch === '\t') && out.length > 0 && !out.endsWith(' ')) {
        out += ' ';
      }
      continue;
    }

    out += ch;
  }

  // Pass 2: strip trailing commas before } or ] outside strings
  let cleaned = '';
  let fixedTrailingCommas = 0;
  inString = false;
  escaped = false;

  for (let i = 0; i < out.length; i++) {
    const ch = out[i];
    if (inString) {
      cleaned += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      cleaned += ch;
      continue;
    }

    if (ch === ',') {
      let j = i + 1;
      while (j < out.length && /\s/.test(out[j])) j++;
      if (out[j] === '}' || out[j] === ']') {
        fixedTrailingCommas++;
        continue;
      }
    }

    cleaned += ch;
  }

  return {
    text: cleaned,
    fixedControlChars,
    fixedSmartQuotes,
    fixedTrailingCommas
  };
}

function buildSyntaxSnippet(text, errMsg) {
  const posMatch = errMsg.match(/position\s+(\d+)/i);
  if (!posMatch) return '';
  const pos = Number(posMatch[1]);
  if (!Number.isFinite(pos)) return '';
  const start = Math.max(0, pos - 40);
  const end = Math.min(text.length, pos + 40);
  const before = text.slice(start, pos).replace(/\r?\n/g, '↵');
  const after = text.slice(pos, end).replace(/\r?\n/g, '↵');
  return ` Near: "...${before} → ${after}..."`;
}

export function mergeModelsConfig(rawModels) {
  const merged = structuredClone(DEFAULT_MODELS);
  if (!rawModels || typeof rawModels !== 'object') return merged;

  for (const key of ['v1', 'v2']) {
    const src = rawModels[key];
    if (!src || typeof src !== 'object') continue;
    if (typeof src.label === 'string' && src.label.trim()) {
      merged[key].label = src.label.trim();
    }
    if (Array.isArray(src.axes) && src.axes.length === 3) {
      merged[key].axes = merged[key].axes.map((baseAx, i) => {
        const custom = src.axes[i] || {};
        const neg = typeof custom.neg === 'string' && custom.neg.trim() ? custom.neg.trim() : baseAx.neg;
        const pos = typeof custom.pos === 'string' && custom.pos.trim() ? custom.pos.trim() : baseAx.pos;
        const title = typeof custom.title === 'string' && custom.title.trim() ? custom.title.trim() : `${neg} ↔ ${pos}`;
        return {
          ...baseAx,
          title,
          neg,
          pos,
          shortNeg: `${neg.split(/[\s/]+/)[0]} (-)`,
          shortPos: `${pos.split(/[\s/]+/)[0]} (+)`
        };
      });
    }
  }

  if (rawModels.v3 && typeof rawModels.v3 === 'object') {
    const src = rawModels.v3;
    if (typeof src.label === 'string' && src.label.trim()) {
      merged.v3.label = src.label.trim();
    }
    if (Array.isArray(src.vertices) && src.vertices.length === 3) {
      merged.v3.vertices = merged.v3.vertices.map((baseV, i) => {
        const v = src.vertices[i];
        const label = typeof v === 'string' && v.trim()
          ? v.trim()
          : (v && typeof v.label === 'string' && v.label.trim() ? v.label.trim() : baseV.label);
        return {
          ...baseV,
          label,
          short: label.length > 20 ? `${label.slice(0, 18)}…` : label
        };
      });
    }
    if (src.vertical && typeof src.vertical === 'object') {
      const neg = typeof src.vertical.neg === 'string' && src.vertical.neg.trim()
        ? src.vertical.neg.trim()
        : merged.v3.vertical.neg;
      const pos = typeof src.vertical.pos === 'string' && src.vertical.pos.trim()
        ? src.vertical.pos.trim()
        : merged.v3.vertical.pos;
      merged.v3.vertical = {
        ...merged.v3.vertical,
        neg,
        pos,
        shortNeg: `${neg.split(/[\s/]+/)[0]} (-)`,
        shortPos: `${pos.split(/[\s/]+/)[0]} (+)`
      };
    }
  }

  return merged;
}

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

export function validateDataset(rawInput) {
  const errors = [];
  const repairs = [];
  const warnings = [];

  let data;
  if (typeof rawInput === 'string') {
    const cleaned = stripCodeFences(rawInput);
    if (!cleaned) {
      return { ok: false, dataset: null, errors: ['Input is empty.'], repairs, warnings };
    }
    const sanitized = sanitizeJsonText(cleaned);
    if (sanitized.fixedControlChars > 0) {
      repairs.push(
        `Repaired ${sanitized.fixedControlChars} raw line break/control character(s) inside JSON strings.`
      );
    }
    if (sanitized.fixedSmartQuotes > 0) {
      repairs.push(
        `Converted ${sanitized.fixedSmartQuotes} smart/curly double quote(s) into valid JSON quotes.`
      );
    }
    if (sanitized.fixedTrailingCommas > 0) {
      repairs.push(
        `Removed ${sanitized.fixedTrailingCommas} trailing comma(s) before closing braces/brackets.`
      );
    }
    try {
      data = JSON.parse(sanitized.text);
    } catch (err) {
      const snippet = buildSyntaxSnippet(sanitized.text, err.message);
      return {
        ok: false,
        dataset: null,
        errors: [`Malformed JSON syntax: ${err.message}${snippet}`],
        repairs,
        warnings
      };
    }
  } else if (rawInput && typeof rawInput === 'object') {
    data = structuredClone(rawInput);
  } else {
    return { ok: false, dataset: null, errors: ['Invalid dataset payload.'], repairs, warnings };
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, dataset: null, errors: ['Root JSON value must be an object.'], repairs, warnings };
  }

  // Passages validation (1 or 2 passages max)
  if (!Array.isArray(data.passages) || data.passages.length === 0) {
    errors.push('Missing or empty "passages" array (at least P1 is required).');
  } else if (data.passages.length > MAX_PASSAGES) {
    errors.push(`Maximum ${MAX_PASSAGES} passages supported for shift vectors (found ${data.passages.length}).`);
  }

  const normalizedPassages = [];
  if (Array.isArray(data.passages) && data.passages.length >= 1 && data.passages.length <= MAX_PASSAGES) {
    data.passages.forEach((p, idx) => {
      const expectedId = idx === 0 ? 'P1' : 'P2';
      if (!p || typeof p !== 'object') {
        errors.push(`passages[${idx}] must be an object with id and label.`);
        return;
      }
      let pid = typeof p.id === 'string' ? p.id.trim() : '';
      if (pid !== expectedId) {
        repairs.push(`passages[${idx}].id normalized from "${pid || 'missing'}" to "${expectedId}".`);
        pid = expectedId;
      }
      const label = typeof p.label === 'string' && p.label.trim() ? p.label.trim() : expectedId;
      normalizedPassages.push({ id: pid, label });
    });
  }

  // Readers validation
  if (!Array.isArray(data.readers) || data.readers.length === 0) {
    errors.push('Missing or empty "readers" array (at least 1 reader is required).');
  }

  const seenIds = new Set();
  const normalizedReaders = [];
  let canonicalCount = 0;
  let exploratoryCount = 0;
  let unauditedCount = 0;
  let missingP2Count = 0;
  let v1PresentCount = 0;
  let v1NullCount = 0;

  if (Array.isArray(data.readers)) {
    data.readers.forEach((r, idx) => {
      const tag = `readers[${idx}]`;
      if (!r || typeof r !== 'object') {
        errors.push(`${tag} must be an object.`);
        return;
      }

      const name = typeof r.name === 'string' && r.name.trim() ? r.name.trim() : `Reader ${idx + 1}`;
      let id = typeof r.id === 'string' && r.id.trim()
        ? r.id.trim()
        : name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `reader_${idx + 1}`;

      if (seenIds.has(id)) {
        let suffix = 2;
        while (seenIds.has(`${id}_${suffix}`)) suffix++;
        const nextId = `${id}_${suffix}`;
        repairs.push(`Duplicate reader id "${id}" renamed to "${nextId}".`);
        id = nextId;
      }
      seenIds.add(id);

      let provenance = typeof r.provenance === 'string' ? r.provenance.trim().toLowerCase() : '';
      if (!PROVENANCE_TIERS[provenance]) {
        repairs.push(`${id}: missing or invalid provenance "${r.provenance ?? ''}" defaulted to "exploratory".`);
        provenance = 'exploratory';
      }
      if (provenance === 'canonical') canonicalCount++;
      if (provenance === 'exploratory') exploratoryCount++;

      let uncertainty = r.uncertainty;
      if (!isFiniteNum(uncertainty)) {
        uncertainty = PROVENANCE_TIERS[provenance].defaultUncertainty;
        repairs.push(`${id}: missing uncertainty defaulted to ${uncertainty.toFixed(2)} (${provenance}).`);
      }
      if (provenance === 'exploratory' && uncertainty < EXPLORATORY_UNCERTAINTY_FLOOR) {
        repairs.push(
          `${id}: exploratory uncertainty (${uncertainty.toFixed(2)}) raised to mandatory ${EXPLORATORY_UNCERTAINTY_FLOOR.toFixed(2)} floor.`
        );
        uncertainty = EXPLORATORY_UNCERTAINTY_FLOOR;
      }
      if (uncertainty < 0.02 || uncertainty > 0.5) {
        const clamped = Math.max(0.02, Math.min(0.5, uncertainty));
        repairs.push(`${id}: uncertainty (${uncertainty.toFixed(2)}) clamped to ${clamped.toFixed(2)}.`);
        uncertainty = clamped;
      }

      let humanAudited = r.human_audited;
      if (typeof humanAudited !== 'boolean') {
        humanAudited = false;
        repairs.push(`${id}: missing human_audited flag defaulted to false.`);
      }
      if (!humanAudited) unauditedCount++;

      if (!r.passages || typeof r.passages !== 'object') {
        errors.push(`${id}: missing "passages" object.`);
        return;
      }

      if (!r.passages.P1) {
        errors.push(`${id}: missing required "P1" passage entry.`);
        return;
      }

      const normReaderPassages = {};
      const expectedPassageIds = normalizedPassages.map((p) => p.id);

      for (const pid of expectedPassageIds) {
        const entry = r.passages[pid];
        if (!entry) {
          if (pid === 'P2') {
            missingP2Count++;
          }
          continue;
        }
        if (typeof entry !== 'object') {
          errors.push(`${id}.${pid}: passage entry must be an object.`);
          continue;
        }

        const evidence = typeof entry.evidence === 'string' ? entry.evidence.trim() : '';
        if (!evidence) {
          errors.push(`${id}.${pid}.evidence: non-empty textual evidence string is required.`);
        }

        const axisRationale = typeof entry.axis_rationale === 'string' ? entry.axis_rationale.trim() : '';

        // Optional register_mode (100% backward compatible when omitted or null)
        let registerMode = null;
        if (entry.register_mode !== undefined && entry.register_mode !== null && entry.register_mode !== '') {
          if (typeof entry.register_mode === 'string') {
            const candidate = entry.register_mode.trim().toLowerCase();
            if (REGISTER_MODES[candidate]) {
              registerMode = candidate;
            } else {
              repairs.push(
                `${id}.${pid}.register_mode: unrecognized value "${entry.register_mode}" ignored (valid: ${Object.keys(REGISTER_MODES).join(', ')}).`
              );
            }
          } else {
            repairs.push(`${id}.${pid}.register_mode: non-string value ignored.`);
          }
        }

        // V1 (nullable for secular texts)
        let v1 = entry.v1;
        if (v1 === undefined) {
          v1 = null;
          repairs.push(`${id}.${pid}.v1: omitted v1 normalized to null (secular mode).`);
        }
        if (v1 === null) {
          if (pid === 'P1') v1NullCount++;
        } else if (!Array.isArray(v1) || v1.length !== 3 || !v1.every(isFiniteNum)) {
          errors.push(`${id}.${pid}.v1: must be null or an array of 3 numbers in [-1, 1].`);
        } else if (v1.some((n) => n < -1 || n > 1)) {
          errors.push(`${id}.${pid}.v1: all coordinates must stay within [-1.0, +1.0].`);
        } else {
          v1 = v1.map(round4);
          if (pid === 'P1') v1PresentCount++;
        }

        // V2 (required 3-vector)
        let v2 = entry.v2;
        if (!Array.isArray(v2) || v2.length !== 3 || !v2.every(isFiniteNum)) {
          errors.push(`${id}.${pid}.v2: required array of 3 numbers in [-1, 1].`);
        } else if (v2.some((n) => n < -1 || n > 1)) {
          errors.push(`${id}.${pid}.v2: all coordinates must stay within [-1.0, +1.0].`);
        } else {
          v2 = v2.map(round4);
        }

        // V3 (required [pB, pI, pF, s])
        let v3 = entry.v3;
        if (!Array.isArray(v3) || v3.length !== 4 || !v3.every(isFiniteNum)) {
          errors.push(`${id}.${pid}.v3: required array of 4 numbers [pB, pI, pF, s].`);
        } else {
          let [pB, pI, pF, s] = v3;
          if (s < -1 || s > 1) {
            errors.push(`${id}.${pid}.v3[3] (stance s): must be within [-1.0, +1.0].`);
          }
          if (pB < 0 || pI < 0 || pF < 0) {
            errors.push(`${id}.${pid}.v3: locus weights [pB, pI, pF] cannot be negative.`);
          } else {
            const sum = pB + pI + pF;
            if (sum <= 0 || Math.abs(sum - 1) > 0.10) {
              errors.push(
                `${id}.${pid}.v3: locus weights sum to ${sum.toFixed(3)} (must be within ±0.10 of 1.00).`
              );
            } else if (Math.abs(sum - 1) > 0.0005) {
              pB = round4(pB / sum);
              pI = round4(pI / sum);
              pF = round4(1 - pB - pI);
              repairs.push(
                `${id}.${pid}.v3: locus sum (${sum.toFixed(3)}) auto-normalized to 1.000.`
              );
            } else {
              pB = round4(pB);
              pI = round4(pI);
              pF = round4(pF);
            }
            v3 = [pB, pI, pF, round4(s)];
          }
        }

        normReaderPassages[pid] = {
          ...(registerMode ? { register_mode: registerMode } : {}),
          evidence,
          axis_rationale: axisRationale,
          v1,
          v2,
          v3
        };
      }

      normalizedReaders.push({
        id,
        name,
        school: typeof r.school === 'string' ? r.school.trim() : '',
        provenance,
        uncertainty: round4(uncertainty),
        human_audited: humanAudited,
        passages: normReaderPassages
      });
    });
  }

  if (errors.length > 0) {
    return { ok: false, dataset: null, errors, repairs, warnings };
  }

  // Epistemic Advisories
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

  const normalizedDataset = {
    schema_version: '1.0',
    project: typeof data.project === 'string' && data.project.trim() ? data.project.trim() : 'Untitled Hermeneutics Study',
    domain: typeof data.domain === 'string' && data.domain.trim() ? data.domain.trim() : 'custom',
    ...(data.models && typeof data.models === 'object' ? { models: data.models } : {}),
    passages: normalizedPassages,
    readers: normalizedReaders
  };

  return {
    ok: true,
    dataset: normalizedDataset,
    errors,
    repairs,
    warnings
  };
}

export function datasetHasV1(dataset) {
  if (!dataset || !Array.isArray(dataset.readers)) return false;
  return dataset.readers.some((r) => Array.isArray(r.passages?.P1?.v1));
}

export function getReaderVec(reader, passageId, modelId) {
  if (!reader || !reader.passages || !reader.passages[passageId]) return null;
  const vec = reader.passages[passageId][modelId];
  return Array.isArray(vec) ? vec : null;
}

export function interpolateVec(modelId, vec1, vec2, t) {
  if (!vec1) return null;
  if (!vec2) return vec1.slice();
  const clamped = Math.max(0, Math.min(1, t));
  return vec1.map((v, i) => v + (vec2[i] - v) * clamped);
}

export function projectPoint(modelId, vec) {
  if (!vec) return null;
  if (modelId === 'v3') {
    const [pB, pI, pF, s] = vec;
    return {
      x: pI - pB,
      y: s,
      z: (3 * pF - 1) / SQRT3
    };
  }
  return {
    x: vec[0],
    y: vec[1],
    z: vec[2]
  };
}

export function computeDistance(modelId, vecA, vecB) {
  if (!vecA || !vecB) return null;
  if (modelId === 'v3') {
    const dpB = vecA[0] - vecB[0];
    const dpI = vecA[1] - vecB[1];
    const dpF = vecA[2] - vecB[2];
    const ds = vecA[3] - vecB[3];
    const locus = Math.sqrt(2 * (dpB * dpB + dpI * dpI + dpF * dpF));
    const stance = Math.abs(ds);
    const total = Math.sqrt(locus * locus + stance * stance);
    return {
      total,
      locus,
      stance,
      components: [Math.abs(dpB), Math.abs(dpI), Math.abs(dpF), stance]
    };
  }
  const d0 = Math.abs(vecA[0] - vecB[0]);
  const d1 = Math.abs(vecA[1] - vecB[1]);
  const d2 = Math.abs(vecA[2] - vecB[2]);
  return {
    total: Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2),
    locus: null,
    stance: null,
    components: [d0, d1, d2]
  };
}

export function computeShiftMagnitude(modelId, reader) {
  const v1 = getReaderVec(reader, 'P1', modelId);
  const v2 = getReaderVec(reader, 'P2', modelId);
  if (!v1 || !v2) return null;
  const dist = computeDistance(modelId, v1, v2);
  return dist ? dist.total : null;
}
