// The address of a file of this site. index.html gives every update its own addresses ("?v="), and this does the same for what the
// scripts load, so a browser never mixes old files that it kept with new ones
const VERSION = new URL(import.meta.url).searchParams.get('v') ?? '';

// mark is something else that changes along with the file, such as its size. Then the browser can keep a large file for longer
export const address = (path, mark = VERSION) => (mark ? `${path}?v=${mark}` : path);
export const fetchFile = (path, mark) => fetch(address(path, mark));
