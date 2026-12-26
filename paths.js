// Keep saved URLs independent of the hosting directory so backups travel with the learner.
export const base=new URL('.',import.meta.url).pathname.slice(0,-1);
export const sitePath=path=>base+path;
