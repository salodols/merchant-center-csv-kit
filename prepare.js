// Variant Drift. Offline conversion only. The caller supplies decoded UTF-8 text.
(() => {
  'use strict';
  const limits = new Map([
    ['id', 100], ['item_group_id', 100], ['item_group_title', 300],
    ['color', 250], ['size', 250], ['pattern', 250], ['material', 250],
    ['gender', 250], ['age_group', 250]
  ]);
  const normal = s => s.trim().replace(/\s+/gu, ' ').normalize('NFC');
  const fold = s => normal(s).toLowerCase();
  const newline = c => c === '\n' || c === '\r';
  const fail = message => { throw new Error(message); };
  const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;
  const empty = () => ({ previous: [], current: [] });
  const overhead = bytes(empty());

  // The cell grammar is applied AFTER the outer CSV/TSV quoting is decoded.
  // https://support.google.com/merchants/answer/17085214?hl=en
  // https://support.google.com/merchants/answer/12158053?hl=en
  const reserved = /[:,\\]/u;
  const escapePart = s => s.replace(/[:,\\]/gu, '\\$&');
  const badText = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uD800-\uDFFF]/u;
  function optionPart(raw, field, where) {
    if (typeof raw !== 'string' || badText.test(raw)) {
      fail(where + ' needs valid text for the option ' + field + '.');
    }
    const clean = normal(raw);
    if (!clean || clean.length > 250) fail(where + ' needs an option ' + field + ' of 1–250 characters.');
    return clean;
  }
  function addPair(pairs, seen, rawName, rawValue, where) {
    if (pairs.length >= 30) fail(where + ' exceeds 30 variant options per product.');
    const name = optionPart(rawName, 'name', where);
    const value = optionPart(rawValue, 'value', where);
    const key = fold(name);
    if (seen.has(key)) fail(where + ' repeats an option name. Keep one value per name in this row.');
    seen.add(key);
    pairs.push({ name, value });
  }
  function readCell(text, where, pairs, seen, single) {
    if (typeof text !== 'string' || !text.trim()) fail(where + ' needs a name:value pair such as RAM:8GB.');
    let name = null, part = '', start = 0;
    for (let i = 0; i <= text.length; i++) {
      const ch = text[i];
      if (ch === '\\') {
        if (i + 1 >= text.length || !reserved.test(text[i + 1])) {
          fail(where + ' has an invalid escape. Use \\, for a comma, \\: for a colon or \\\\ for a backslash.');
        }
        part += text.slice(start, i) + text[++i];
        start = i + 1;
      } else if (ch === ':') {
        if (name !== null) fail(where + ' has an extra colon. Use \\: for a literal colon or a comma between pairs.');
        name = part + text.slice(start, i);
        part = '';
        start = i + 1;
      } else if (ch === ',' || i === text.length) {
        if (name === null) {
          fail(where + ' expects name:value pairs such as RAM:8GB. Use \\, for a literal comma. For plain values use an option.RAM header instead.');
        }
        if (single && ch === ',') {
          fail(where + ' needs one pair per repeated variant_option column. Put all pairs in one column instead, or use \\, for a literal comma.');
        }
        addPair(pairs, seen, name, part + text.slice(start, i), where);
        name = null;
        part = '';
        start = i + 1;
      }
    }
  }
  function parseCell(text) {
    const pairs = [];
    readCell(text, 'variant_option', pairs, new Set(), false);
    return pairs;
  }
  function formatCell(pairs) {
    if (!Array.isArray(pairs) || !pairs.length || pairs.length > 30) fail('Provide 1–30 variant option pairs.');
    const clean = [], seen = new Set();
    for (const [i, pair] of pairs.entries()) {
      const where = 'Option ' + (i + 1);
      if (!pair || typeof pair !== 'object' || Array.isArray(pair) ||
          !Object.hasOwn(pair, 'name') || !Object.hasOwn(pair, 'value') ||
          Object.keys(pair).some(k => k !== 'name' && k !== 'value')) {
        fail(where + ' needs only a name and a value.');
      }
      addPair(clean, seen, pair.name, pair.value, where);
    }
    return clean.map(({name, value}) => escapePart(name) + ':' + escapePart(value)).join(',');
  }

  // Preserve quoted newlines verbatim. Track physical lines for diagnostics.
  function* records(text, sep, label) {
    let i = 0, line = 1;
    while (i < text.length) {
      const start = line, cells = [];
      for (;;) {
        if (text[i] === '"') {
          const begin = ++i;
          for (;;) {
            const end = text.indexOf('"', i);
            if (end < 0) fail(label + ' line ' + start + ' has an unclosed quote.');
            i = end + 1;
            if (text[i] !== '"') break;
            i++;
          }
          const raw = text.slice(begin, i - 1);
          line += (raw.match(/\r\n|\r|\n/g) || []).length;
          cells.push(raw.replace(/""/g, '"'));
          if (i < text.length && text[i] !== sep && !newline(text[i])) {
            fail(label + ' line ' + line + ' has text after a closing quote.');
          }
        } else {
          const begin = i;
          while (i < text.length && !newline(text[i]) && text[i] !== sep) {
            if (text[i] === '"') fail(label + ' line ' + line + ' has a quote inside an unquoted field.');
            i++;
          }
          cells.push(text.slice(begin, i));
        }
        if (text[i] === sep) { i++; continue; }
        if (i < text.length) {
          i += text[i] === '\r' && text[i + 1] === '\n' ? 2 : 1;
          line++;
        }
        break;
      }
      yield { line: start, cells };
    }
  }

  // Detect the separator from a real header, including any quoted punctuation.
  function header(text, label) {
    const candidates = [];
    for (const sep of [',', ';', '\t']) {
      const rows = records(text, sep, label);
      let first;
      try { first = rows.next().value; } catch { continue; }
      if (!first) break;
      const names = first.cells.map(s => s.trim().toLowerCase());
      if (names.includes('id')) candidates.push({ names, rows });
    }
    if (!candidates.length) {
      fail(label + ' needs a valid header with an id column. Check quotes and use commas, semicolons or tabs.');
    }
    if (candidates.length > 1 && candidates.some(x => x.names.length !== 1)) {
      fail(label + ' has ambiguous separators. Use one delimiter and quote header names containing separators.');
    }
    return candidates[0];
  }

  function read(text, label, ignored) {
    if (typeof text !== 'string') fail(label + ' must be UTF-8 text.');
    text = text.replace(/^\uFEFF/, '');
    if (!text && label === 'Previous') return [];
    if (!text) fail('Current snapshot is empty. Select a file with at least one product.');
    if (/[\u0000\uD800-\uDFFF]/u.test(text)) fail(label + ' contains invalid text. Export as UTF-8 and retry.');
    const { names, rows } = header(text, label);
    const standard = names.filter(name => name !== 'variant_option');
    const optionCols = names.length - standard.length;
    if (new Set(standard).size !== standard.length || names.includes('')) {
      fail(label + ' needs unique, nonempty column names. Only variant_option can repeat.');
    }
    if (optionCols > 30) fail(label + ' exceeds 30 variant_option columns.');
    if (optionCols && names.some(name => name.startsWith('option.'))) {
      fail(label + ' mixes variant_option and option.* columns. Choose one option format per file.');
    }
    const options = new Set(), fields = [];
    names.forEach((name, index) => {
      if (limits.has(name)) {
        fields.push({ index, key: name, max: limits.get(name) });
      } else if (name === 'variant_option') {
        fields.push({ index, combined: true });
      } else if (name.startsWith('variant_option')) {
        fail(label + ' needs the exact header variant_option for name:value pairs. Repeat that header for separate pairs.');
      } else if (name.startsWith('option.')) {
        const option = name.slice(7).trim();
        if (!option || normal(option).length > 250 || options.has(fold(option))) {
          fail(label + ' needs unique option names of 1–250 characters after option.');
        }
        options.add(fold(option));
        if (options.size > 30) fail(label + ' exceeds the 30 custom option limit.');
        fields.push({ index, option, max: 250 });
      } else {
        ignored.add(name);
      }
    });
    const out = [];
    for (const { line, cells } of rows) {
      if (!cells.some(s => s.trim())) continue;
      const where = label + ' line ' + line;
      if (cells.length !== names.length) fail(where + ' has ' + cells.length + ' columns. Expected ' + names.length +
        (optionCols ? '. Quote the whole CSV field containing commas or export as tab-separated text.' : '. Check delimiters and quotes.'));
      if (out.length >= 5000) fail(label + ' exceeds 5,000 product rows. Keep linked variants together when splitting the file.');
      const row = {}, pairs = [];
      const seen = optionCols ? new Set() : null;
      for (const field of fields) {
        const value = cells[field.index].trim();
        if (!value) continue;
        if (field.combined) {
          readCell(value, where + ', column ' + (field.index + 1) + ' (variant_option)', pairs, seen, optionCols > 1);
        } else if (normal(value).length > field.max) {
          fail(where + ', column ' + (field.index + 1) + ' exceeds ' + field.max + ' characters.');
        } else if (field.key) row[field.key] = value; // Only keys in the allowlist.
        else pairs.push({ name: field.option, value });
      }
      if (!row.id) fail(where + ' needs a nonempty id.');
      if (pairs.length) row.variant_option = pairs;
      out.push(row);
    }
    return out;
  }


  // Compare multisets. Ignore only differences the audit already normalizes.
  function rowSignature(r) {
    const standard = [...limits.keys()].map(k => k === 'item_group_id' ? fold(r[k] || '') : normal(r[k] || ''));
    const options = (r.variant_option || []).map(o => [fold(o.name), normal(o.value)]);
    options.sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0);
    return JSON.stringify([standard, options]);
  }
  function sameLinkedSet(part) {
    if (part.previous.length !== part.current.length) return false;
    const a = part.previous.map(rowSignature).sort(), b = part.current.map(rowSignature).sort();
    return a.every((k, i) => k === b[i]);
  }

  function build(previousText, currentText, wantPlan) {
    const ignored = new Set();
    const previous = read(previousText, 'Previous', ignored);
    const current = read(currentText, 'Current', ignored);
    if (!current.length) fail('Current snapshot is empty. Check the export before comparing.');

    // A changed group joins both families. IDs are case sensitive, groups are not.
    const roots = new Map();
    function find(key) {
      if (!roots.has(key)) roots.set(key, key);
      while (roots.get(key) !== key) {
        const parent = roots.get(key);
        roots.set(key, roots.get(parent));
        key = roots.get(key);
      }
      return key;
    }
    const snapshots = { previous, current };
    for (const rows of Object.values(snapshots)) {
      for (const row of rows) {
        if (row.item_group_id) {
          roots.set(find('id:' + normal(row.id)), find('group:' + fold(row.item_group_id)));
        }
      }
    }
    const families = new Map();
    for (const [side, rows] of Object.entries(snapshots)) {
      for (const row of rows) {
        const root = find('id:' + normal(row.id));
        if (!families.has(root)) families.set(root, empty());
        families.get(root)[side].push(row);
      }
    }

    // Compact UTF-8 JSON size = skeleton + row bytes + inter-row commas.
    const fits = (p, c, payload) => p <= 150 && c <= 150 &&
      overhead + payload + Math.max(0, p - 1) + Math.max(0, c - 1) <= 98304;
    function packed(changesOnly) {
      const batches = [], previousOnlyIds = [];
      let batch = empty(), payload = 0;
      for (const part of families.values()) {
        const p = part.previous.length, c = part.current.length;
        if (!c) {
          for (const row of part.previous) previousOnlyIds.push(row.id);
          continue;
        }
        if (changesOnly && sameLinkedSet(part)) continue;
        let weight = 0;
        for (const rows of Object.values(part)) for (const row of rows) weight += bytes(row);
        if (!fits(p, c, weight)) {
          fail('One linked family exceeds 150 rows per snapshot or 96 KiB per request. Check group IDs and reduce the fields exported. Keep related variants together.');
        }
        if (!fits(batch.previous.length + p, batch.current.length + c, payload + weight)) {
          batches.push(batch);
          batch = empty();
          payload = 0;
        }
        batch.previous.push(...part.previous);
        batch.current.push(...part.current);
        payload += weight;
      }
      if (batch.current.length) batches.push(batch);
      return { batches, previousOnlyIds, previousCount: previous.length, currentCount: current.length, ignoredColumns: [...ignored] };
    }
    const full = packed(false);
    if (!wantPlan) return full;
    if (!previous.length) return { full, changed: null };
    const changed = packed(true);
    // Custom names repeat in the report for rows with missing options. Preserve
    // the original batch boundaries rather than joining two very large reports.
    if (previous.some(r => r.variant_option) || current.some(r => r.variant_option)) {
      const keep = new Set();
      for (const b of changed.batches) {
        for (const r of b.current) keep.add(r);
        for (const r of b.previous) keep.add(r);
      }
      const selected = row => keep.has(row);
      changed.batches = full.batches.map(b => ({
        previous: b.previous.filter(selected), current: b.current.filter(selected)
      })).filter(b => b.current.length);
    }
    return {full, changed};
  }
  const convert = (previousText, currentText) => build(previousText, currentText, false);
  const plan = (previousText, currentText) => build(previousText, currentText, true);

  globalThis.DriftPrep = Object.freeze({ convert, plan, parseCell, formatCell, records });
})();
