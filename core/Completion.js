function completionView({ catalogue = [], endingSeen = false, discovery = null }) {
  const cat = catalogue.map((c) => ({ ...c, found: Math.min(c.found, c.total) }));
  if (!endingSeen) return { catalogue: cat, company: null, discovery: null };
  const found = cat.reduce((t, c) => t + c.found, 0);
  const total = cat.reduce((t, c) => t + c.total, 0);
  const company = { found, total, pct: total ? Math.floor(found / total * 100) : 0 };
  let disc = null;
  if (discovery) {
    const fams = discovery.families ?? [];
    const all = fams.reduce((t, f2) => t + f2.total, 0);
    const known = fams.filter((f2) => f2.revealed).reduce((t, f2) => t + f2.total, 0);
    const f = discovery.found;
    if (discovery.fullReveal) disc = { found: f, known: all, total: all, text: `${f} / ${all}` };
    else if (known) disc = { found: f, known, total: null, text: `${f} / ${known} + ???` };
    else disc = { found: f, known: 0, total: null, text: `${f} / ???` };
  }
  return { catalogue: cat, company, discovery: disc };
}
export {
  completionView
};
