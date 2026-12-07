export const escapeLike = (s: string | undefined) => {
  if (s) {
    return s.replace(/[\\%_]/g, (m) => `\\${m}`);
  } else {
    return '';
  }
};


