const STORAGE_KEY = 'proble_german_notebook_v1';

export function getSavedWords() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistWords(list) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function isWordSaved(wordId) {
  return getSavedWords().some((item) => item.id === wordId);
}

export function toggleSaveWord(entry) {
  const current = getSavedWords();
  const exists = current.some((item) => item.id === entry.id);
  const next = exists
    ? current.filter((item) => item.id !== entry.id)
    : [
        {
          id: entry.id,
          german: entry.german,
          english: entry.english,
          speakText: entry.speakText || entry.german,
          moduleId: entry.moduleId,
          moduleTitle: entry.moduleTitle,
          level: entry.level || 'A1',
          savedAt: Date.now(),
        },
        ...current,
      ];
  persistWords(next);
  return { saved: !exists, list: next };
}

export function removeSavedWord(wordId) {
  const next = getSavedWords().filter((item) => item.id !== wordId);
  persistWords(next);
  return next;
}

export function clearSavedWords() {
  persistWords([]);
  return [];
}

export function exportNotebookToAnkiTsv(words) {
  if (!words || words.length === 0) return;

  const sanitize = (val) =>
    String(val || '')
      .replace(/\t/g, ' ')
      .replace(/\r?\n/g, ' ')
      .trim();

  const rows = words.map(
    (w) =>
      `${sanitize(w.german)}\t${sanitize(w.english)}\t${sanitize(
        `${w.moduleTitle || ''} (${w.level || 'A1'})`
      )}`
  );

  const blob = new Blob([rows.join('\n')], {
    type: 'text/tab-separated-values;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'proble-german-wordlist.tsv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
