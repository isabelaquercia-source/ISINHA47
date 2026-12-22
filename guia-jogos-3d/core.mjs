export const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const escapeHTML = value => String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function filterRows(rows, query = '', field = '', category = '') {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return rows.filter(row => words.every(word => normalize(Object.values(row).join(' ')).includes(word)) && (!category || normalize(row[field]).split(/[–—]/).some(level=>level.trim().startsWith(normalize(category)))));
}
export function toggleSelection(selected, id, limit = 3) {
  if (selected.includes(id)) return selected.filter(item => item !== id);
  return selected.length < limit ? [...selected,id] : selected;
}
export function safeRead(storage, key, fallback) {try {return JSON.parse((typeof storage==='function'?storage():storage).getItem(key)) ?? fallback;} catch {return fallback;}}
