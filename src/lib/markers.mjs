// README blocks are fenced with HTML comments so the prose around them can be
// edited by hand while the generator owns what is inside:
//
//   <!-- profile:products -->
//   ...generated...
//   <!-- /profile:products -->

const fence = (name) => ({
  open: `<!-- profile:${name} -->`,
  close: `<!-- /profile:${name} -->`,
});

/** Names of every block present in the document, in order. */
export function blockNames(doc) {
  return [...doc.matchAll(/<!-- profile:([a-z0-9-]+) -->/g)].map((m) => m[1]);
}

/** Replaces the body of block `name`. Throws if the block is missing or unclosed. */
export function replaceBlock(doc, name, body) {
  const { open, close } = fence(name);
  const start = doc.indexOf(open);
  if (start === -1) throw new Error(`README has no "${open}" marker`);
  const end = doc.indexOf(close, start + open.length);
  if (end === -1) throw new Error(`README marker "${open}" is never closed with "${close}"`);
  const inner = body.trim() === '' ? '\n' : `\n${body.trim()}\n`;
  return doc.slice(0, start + open.length) + inner + doc.slice(end);
}

/** Applies every block in `blocks` ({name: body}); unknown names throw. */
export function replaceBlocks(doc, blocks) {
  return Object.entries(blocks).reduce((acc, [name, body]) => replaceBlock(acc, name, body), doc);
}
