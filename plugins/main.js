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

function isVimeoUrl(url) {
  return /vimeo\.com\/\d+/.test(url || '');
}

// 動画の情報を書く。登録のとき・右クリックの「メタデータを再取得」・右パネルのボタンから同じ処理を呼ぶ（T191）。
// Vimeo は再生数などを公開していないので、書くのはサイト名だけ（前の版で登録したブックマークにも、取り直すと付く）
function fetchDetails(mediaId, url) {
  app.metadata.set(mediaId, '_web_content_type', 'video');
  // site: の絞り込みで引けるよう、バッジと同じ名前をキー site に書く（youtube.adapter と同じキー。T188）
  app.metadata.set(mediaId, 'site', SITE_NAME);
  app.metadata.set(mediaId, 'refresh', REFRESH_BUTTON, { isHtml: true });
}

// 右パネルの自分の欄に「情報を取り直す」のボタンを置く。保存する HTML なので文言は日英の両方を入れ、
// panel.css が表示言語（<html lang>）に合わせて片方を隠す。押すと preview-action が来る（T191）
var REFRESH_BUTTON = '<button type="button" class="vimeo-refresh" data-action="refresh">'
  + '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  + '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>'
  + '<span class="vimeo-refresh__ja">情報を取り直す</span><span class="vimeo-refresh__en">Refresh info</span></button>';

app.hooks.register('web-bookmark:registered', function (payload) {
  if (!isVimeoUrl(payload.sourceUrl)) return;
  fetchDetails(payload.mediaId, payload.sourceUrl);
});

// 右クリック「メタデータを再取得」（web-bookmark が Web ブックマークに出す）。タイトル・サムネイルは web-bookmark が
// 取り直すので、ここでは自分の情報だけ。Web ブックマークの media-indexed はこれでしか来ない（スキャンは対象にしない）
app.hooks.register('media-indexed', function (payload) {
  if (payload.mediaType !== 'web_bookmark') return;
  var item = app.media.get(payload.mediaId);
  if (!item || !isVimeoUrl(item.source_url)) return;
  fetchDetails(payload.mediaId, item.source_url);
});

// 右パネルのボタン。右クリックと同じく、タイトル・サムネイルも取り直す
app.hooks.register('preview-action', function (payload) {
  if (payload.extensionId !== 'vimeo.adapter' || payload.action !== 'refresh' || !payload.mediaId) return;
  var item = app.media.get(payload.mediaId);
  if (!item || !isVimeoUrl(item.source_url)) return;
  fetchDetails(payload.mediaId, item.source_url);
  try {
    app.webBookmark.refetchMeta(payload.mediaId);
  } catch (e) {
    console.error('[vimeo.adapter] refetchMeta error: ' + e);
  }
});

