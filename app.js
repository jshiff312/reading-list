(() => {
  'use strict';
  const KEY = 'readingChecklistDone';
  const toDate = (iso) => new Date(iso + 'T12:00:00');
  const dayName = (iso) => toDate(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  // Weeks run Monday to Sunday and are named by their Monday.
  function weekOf(iso) {
    const d = toDate(iso);
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  }
  const $ = (id) => document.getElementById(id);
  const weekEl = $('week'), dayEl = $('day'), bookEl = $('book'), doneEl = $('done');

  const idOf = (r) => [r.date, r.title, r.pages].join('|');
  const sorted = [...READINGS].sort((a, b) => a.date.localeCompare(b.date));

  // Checkmarks are saved only in this browser.
  let done = load();
  function load() {
    try { return new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch (e) { return new Set(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch (e) { /* lasts until the page closes */ }
  }

  function fill(select, allText, values, text = (v) => v) {
    const old = select.value;
    select.replaceChildren(new Option(allText, ''), ...values.map((v) => new Option(text(v), v)));
    select.value = values.map(String).includes(old) ? old : '';
  }
  const unique = (list) => [...new Set(list)];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function render() {
    // Day and book menus only offer what exists in the choices above them.
    const inWeek = sorted.filter((r) => !weekEl.value || weekOf(r.date) === weekEl.value);
    fill(dayEl, 'All days', unique(inWeek.map((r) => r.date)), dayName);
    const inDay = inWeek.filter((r) => !dayEl.value || r.date === dayEl.value);
    fill(bookEl, dayEl.value ? 'All books for this day' : 'All books', unique(inDay.map((r) => r.title)).sort());

    const chosen = inDay.filter((r) => !bookEl.value || r.title === bookEl.value);
    const shown = chosen.filter((r) => !doneEl.value || done.has(idOf(r)) === (doneEl.value === 'yes'));

    const results = $('results');
    results.replaceChildren();
    let heading = '';
    for (const r of shown) {
      const group = dayName(r.date);
      if (group !== heading) { heading = group; results.append(el('h2', '', group)); }

      const id = idOf(r);
      const row = el('label', done.has(id) ? 'item read' : 'item');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = done.has(id);
      box.dataset.id = id;
      box.addEventListener('change', () => {
        done = load().size ? load() : done; // keep marks made in other tabs
        if (box.checked) done.add(id); else done.delete(id);
        save();
        render();
        [...results.querySelectorAll('input')].find((b) => b.dataset.id === id)?.focus();
      });
      const text = el('span', '');
      text.append(el('span', 'title', r.title), el('span', 'pages', r.pages));
      row.append(box, text);
      results.append(row);
    }

    const read = chosen.filter((r) => done.has(idOf(r))).length;
    $('status').textContent = shown.length ? `${read} of ${chosen.length} read` : 'Nothing to show. Try clearing the filters.';
    const total = sorted.filter((r) => done.has(idOf(r))).length;
    $('progress').textContent = `${total} of ${sorted.length} readings finished`;
  }

  fill(weekEl, 'All weeks', unique(sorted.map((r) => weekOf(r.date))), (w) => `Week of ${toDate(w).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`);
  for (const s of [weekEl, dayEl, bookEl, doneEl]) s.addEventListener('change', render);
  $('clear').addEventListener('click', () => {
    for (const s of [weekEl, dayEl, bookEl, doneEl]) s.value = '';
    render();
  });
  addEventListener('storage', () => { done = load(); render(); });
  render();
})();
