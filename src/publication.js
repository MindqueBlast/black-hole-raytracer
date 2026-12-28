// Add links here once the corresponding publication record is public.
const publication = Object.freeze({
  arxiv: null,
  doi: null,
});

const metrics = document.getElementById('publication-records');

for (const [key, label] of [['arxiv', 'arXiv record'], ['doi', 'DOI record']]) {
  if (!publication[key]) continue;
  const url = new URL(publication[key]);
  const host = key === 'arxiv' ? 'arxiv.org' : 'doi.org';
  if (url.protocol !== 'https:' || url.hostname !== host) continue;
  const link = document.createElement('a');
  link.href = url.href;
  link.textContent = label;
  link.className = 'action';
  metrics.append(link);
  metrics.hidden = false;
}
