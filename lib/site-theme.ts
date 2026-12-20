export const THEME_KEY = 'ziyun-theme';
export const LIGHT_THEME_COLOR = '#23372e';
export const DARK_THEME_COLOR = '#19211e';

// Apply the stored preference before the browser paints the page, including
// the browser-chrome colour so a dark-theme user never sees a light toolbar.
export const THEME_INIT = `(() => {
  let theme;
  try { theme = localStorage.getItem('${THEME_KEY}'); }
  catch (error) { console.debug('无法读取主题偏好', error); }
  theme = theme === 'dark' || theme === 'light'
    ? theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '${DARK_THEME_COLOR}' : '${LIGHT_THEME_COLOR}');
})();`;
