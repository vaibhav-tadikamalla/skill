let current = () => new Date();
export const now = () => current();
export const setClock = fn => { current = fn; };
