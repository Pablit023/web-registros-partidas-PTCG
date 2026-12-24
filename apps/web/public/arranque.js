// Pone el tema y la letra antes de pintar, para que no se vea un instante el otro (ver src/theme.ts).
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('tema');
  } catch {
    // Sin localStorage se usa lo del sistema.
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  document.documentElement.dataset.theme = theme;
  // Igual con la letra (ver src/typography.ts).
  var font = null;
  var size = null;
  try {
    font = localStorage.getItem('fuente');
    size = localStorage.getItem('tamano-letra');
  } catch {
    // Sin localStorage se usa lo del sistema.
  }
  if (font !== 'atkinson' && font !== 'opendyslexic') font = 'system';
  if (size !== 'small' && size !== 'large' && size !== 'xlarge') size = 'normal';
  document.documentElement.dataset.font = font;
  document.documentElement.dataset.fontSize = size;
})();
