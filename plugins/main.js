// Vimeo Adapter — web-video にサイト情報を登録する

var VIMEO_ICON = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
  + '<rect width="24" height="24" rx="4" fill="#1AB7EA"/>'
  + '<path d="M19 8.5c-.1 2.3-1.7 5.4-4.8 9.3C11 21.9 8.5 24 6.4 24c-1.3 0-2.4-1.2-3.3-3.6L1.5 14c-.6-2.4.1-3.6 2-3.6.9 0 2.3.7 4.2 2l.5-1C6.5 9.9 5 8.7 3 7.9 5 5.9 7.1 4.5 9.5 4c2.4-.5 4 .4 4.7 2.6.3 1 .2 2-.2 3.1 1.2-1.4 2.1-2.4 2.5-3.1.7-1.2 1-2.1.9-2.7-.2-1-1.1-1.4-2.6-1-1 .3-2 .8-2.9 1.7-.5-1.4-.2-2.4.9-3 1.5-.8 4.1-.5 7.2 1z" fill="#fff" transform="scale(0.75) translate(3, 3)"/>'
  + '</svg>';

var SITE_NAME = 'Vimeo';

app.hooks.register('app-started', function () {
  app.webBookmark.registerSite({
    pattern: 'vimeo.com',
    name: SITE_NAME,
    svgIcon: VIMEO_ICON,
  });
});

app.hooks.register('web-bookmark:registered', function (payload) {
  if (!payload.sourceUrl) return;
  var isVimeo = /vimeo\.com\/\d+/.test(payload.sourceUrl);
  if (!isVimeo) return;
  app.metadata.set(payload.mediaId, '_web_content_type', 'video');
  // site: の絞り込みで引けるよう、バッジと同じ名前をキー site に書く（youtube.adapter と同じキー。T188）
  app.metadata.set(payload.mediaId, 'site', SITE_NAME);
  console.log('[vimeo.adapter] registered: ' + payload.mediaId);
});
