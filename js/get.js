// The address of a file of this site. index.html gives every update its own addresses ("?v="), and this does the same for what the
// scripts load, so a browser never mixes old files that it kept with new ones
const VERSION = new URL(import.meta.url).searchParams.get('v') ?? '';

export const address = path => (VERSION ? `${path}?v=${VERSION}` : path);
export const fetchFile = path => fetch(address(path));
