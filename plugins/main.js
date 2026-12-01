// Vimeo Adapter — Vimeo の動画の情報を取り、web-bookmark のブックマークに書く（T322）
//
// 取り方: Vimeo の公開の oEmbed（https://vimeo.com/api/oembed.json?url=<動画の URL>。キーは要らない）を読み、
//   作品名・投稿者・長さ・投稿日・説明・サムネイルを拾う。動画のページの HTML は読まない（og の項目が URL の形で
//   違い、埋め込みの player.vimeo.com には og:image が無いため）。名前とサムネイルは本体の「Web ブックマーク登録」が
//   ページから取り、ページに絵が無いときだけ web-bookmark:thumbnail-fallback で oEmbed の絵を返す

var VIMEO_ICON = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
  + '<rect width="24" height="24" rx="4" fill="#1AB7EA"/>'
  + '<path d="M19 8.5c-.1 2.3-1.7 5.4-4.8 9.3C11 21.9 8.5 24 6.4 24c-1.3 0-2.4-1.2-3.3-3.6L1.5 14c-.6-2.4.1-3.6 2-3.6.9 0 2.3.7 4.2 2l.5-1C6.5 9.9 5 8.7 3 7.9 5 5.9 7.1 4.5 9.5 4c2.4-.5 4 .4 4.7 2.6.3 1 .2 2-.2 3.1 1.2-1.4 2.1-2.4 2.5-3.1.7-1.2 1-2.1.9-2.7-.2-1-1.1-1.4-2.6-1-1 .3-2 .8-2.9 1.7-.5-1.4-.2-2.4.9-3 1.5-.8 4.1-.5 7.2 1z" fill="#fff" transform="scale(0.75) translate(3, 3)"/>'
  + '</svg>';

// バッジの名前。site: の値もこれと同じ文字列にする（検索の候補はバッジの名前から作るため。T188）
var SITE_NAME = 'Vimeo';
var EXT_ID = 'vimeo.adapter';
var LOG = '[vimeo.adapter] ';

// ブックマークの名前（ページのタイトル）から外すサイトの飾り。埋め込み・まとめのページは「<名前> on Vimeo」になる
var TITLE_PATTERNS = [
  '^(.+?)\\s+on Vimeo$',
  '^(.+?)\\s*[|｜]\\s*Vimeo$',
];

app.hooks.register('app-started', function () {
  app.webBookmark.registerSite({ pattern: 'vimeo.com', name: SITE_NAME, svgIcon: VIMEO_ICON, titlePatterns: TITLE_PATTERNS });
});

// 動画の URL。どれも最後の数字が動画の ID（oEmbed には URL をそのまま渡すので、限定公開のハッシュも残る）
//   vimeo.com/76979871・vimeo.com/76979871/<ハッシュ>（限定公開）
//   vimeo.com/channels/<名前>/76979871・vimeo.com/groups/<名前>/videos/76979871
//   vimeo.com/album/<数字>/video/76979871・vimeo.com/showcase/<数字>/video/76979871
//   player.vimeo.com/video/76979871（埋め込み。?h=<ハッシュ> 付きもある）
// まとめのページ（vimeo.com/showcase/<数字> だけ）は動画ではないので対象にしない
var VIDEO_URLS = [
  /^https?:\/\/(?:www\.)?vimeo\.com\/(\d+)(?:[/?#]|$)/i,
  /^https?:\/\/(?:www\.)?vimeo\.com\/channels\/[^/?#]+\/(\d+)(?:[/?#]|$)/i,
  /^https?:\/\/(?:www\.)?vimeo\.com\/groups\/[^/?#]+\/videos\/(\d+)(?:[/?#]|$)/i,
  /^https?:\/\/(?:www\.)?vimeo\.com\/(?:album|showcase)\/\d+\/video\/(\d+)(?:[/?#]|$)/i,
  /^https?:\/\/player\.vimeo\.com\/video\/(\d+)(?:[/?#]|$)/i,
];

function videoId(url) {
  for (var i = 0; i < VIDEO_URLS.length; i++) {
    var m = VIDEO_URLS[i].exec(url || '');
    if (m) return m[1];
  }
  return null;
}

// ── oEmbed を読む ────────────────────────────────────────────

// 登録の画面（サムネイルを尋ねる）と登録の処理（情報を書く）で続けて読むので、少しの間使い回す
var CACHE_MS = 60 * 1000;
var cache = {};

// 読めたら { data }、読めなければ { failed: true, status }（404 = 無い・非公開、403 = 埋め込みを止めている）
function loadOembed(url) {
  var hit = cache[url];
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.result;
  var result;
  // width=1280 で大きなサムネイル（既定は 295px）の URL が返る
  var res = app.net.fetch('https://vimeo.com/api/oembed.json?width=1280&url=' + encodeURIComponent(url), {
    method: 'GET',
    timeoutMs: 15000,
    headers: { 'Accept': 'application/json' },
  });
  if (!res.ok) {
    console.error(LOG + 'oEmbed failed: status ' + res.status + ' ' + url);
    result = { failed: true, status: res.status };
  } else {
    try {
      result = { data: JSON.parse(res.body || '{}') };
    } catch (e) {
      console.error(LOG + 'oEmbed parse error: ' + e);
      result = { failed: true, status: 0 };
    }
  }
  cache[url] = { at: Date.now(), result: result };
  return result;
}

function clean(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/[﻿​-‏⁠]/g, '').trim();
}

// 説明は段落を持つので改行を残す（行ごとに空白を詰め、空行は 1 つまで）。右パネルは改行どおりに出す
function cleanLines(s) {
  return clean(s).split(/\r\n?|\n/).map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// "2013-10-15 14:08:29" → "2013/10/15"（youtube.adapter の投稿日と同じ形）
function formatDate(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
  return m ? m[1] + '/' + m[2] + '/' + m[3] : clean(s);
}

// ── 書く ─────────────────────────────────────────────────────

var DETAIL_KEYS = ['title', 'author', 'published', 'description'];

// 動画の情報を取って書く。登録のとき・右クリックの「メタデータを再取得」・右パネルのボタンから同じ処理を呼ぶ（T191）。
// 読めた oEmbed を返す（右パネルのボタンがサムネイルの URL に使う）
function fetchDetails(mediaId, url) {
  app.metadata.set(mediaId, '_web_content_type', 'video');
  // site: の絞り込みで引けるよう、バッジと同じ名前をキー site に書く（youtube.adapter と同じキー。T188）
  app.metadata.set(mediaId, 'site', SITE_NAME);
  writeRefreshButton(mediaId);

  var got;
  try {
    got = loadOembed(url);
  } catch (e) {
    console.error(LOG + 'oEmbed error: ' + e);
    writeNotice(mediaId, 'failed');
    return null;
  }
  if (got.failed) {
    // 読めなかったときは前の値を残す（一時的な失敗で消さない）
    writeNotice(mediaId, got.status === 404 || got.status === 403 ? 'notfound' : 'failed', got.status);
    return null;
  }

  var d = got.data;
  var info = {
    title: clean(d.title),
    author: clean(d.author_name),
    published: formatDate(d.upload_date),
    description: cleanLines(d.description),
  };
  app.metadata.remove(mediaId, 'notice');
  for (var i = 0; i < DETAIL_KEYS.length; i++) {
    var key = DETAIL_KEYS[i];
    if (info[key]) app.metadata.set(mediaId, key, info[key]);
    else app.metadata.remove(mediaId, key);
  }
  // 長さ（秒）は本体の動画の長さに入れる（一覧のサムネイルに出る）
  var dur = parseInt(d.duration, 10);
  if (dur > 0) {
    try { app.media.setDuration(mediaId, dur); } catch (e) { console.error(LOG + 'setDuration error: ' + e); }
  }

  // 作品名・投稿者・説明で検索できるようにする
  try {
    var parts = [info.title, info.author, info.description].filter(Boolean);
    if (parts.length) app.extSearchText.add(mediaId, parts.join(' '));
  } catch (e) {
    console.error(LOG + 'extSearchText error: ' + e);
  }
  return d;
}

// 右パネルの自分の欄に「情報を取り直す」のボタンを置く。保存する HTML なので文言は日英の両方を入れ、
// panel.css が表示言語（<html lang>）に合わせて片方を隠す。押すと preview-action が来る（T191）
var REFRESH_BUTTON = '<button type="button" class="vimeo-refresh" data-action="refresh">'
  + '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  + '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>'
  + '<span class="vimeo-refresh__ja">情報を取り直す</span><span class="vimeo-refresh__en">Refresh info</span></button>';

function writeRefreshButton(mediaId) {
  app.metadata.set(mediaId, 'refresh', REFRESH_BUTTON, { isHtml: true });
}

// 取れなかったときの知らせを右パネルの自分の欄に出す（取れたら消す）。ボタンと同じく保存する HTML なので
// 日英の両方を入れ、panel.css が表示言語で片方を隠す。arg は状態の番号
function noticeText(kind, arg) {
  if (kind === 'notfound') {
    return ['動画の情報を取れませんでした（' + arg + '）。動画が削除されたか、非公開・埋め込みを止めている可能性があります。',
      'Could not get the video information (' + arg + '). The video may have been removed, be private, or not allow embedding.'];
  }
  return ['動画の情報を取れませんでした' + (arg ? '（' + arg + '）' : '') + '。時間をおいて「情報を取り直す」を押してください。',
    'Could not get the video information' + (arg ? ' (' + arg + ')' : '') + '. Try "Refresh info" later.'];
}

function writeNotice(mediaId, kind, arg) {
  var t = noticeText(kind, arg);
  var html = '<div class="vimeo-notice" role="status">'
    + '<span class="vimeo-notice__ja">' + t[0] + '</span><span class="vimeo-notice__en">' + t[1] + '</span></div>';
  app.metadata.set(mediaId, 'notice', html, { isHtml: true });
}

// ── Hook ─────────────────────────────────────────────────────

// og:image の無いページ（埋め込みの player.vimeo.com）のサムネイル。登録の画面・L サイズ・本体の取り直しが尋ねる
app.hooks.register('web-bookmark:thumbnail-fallback', function (payload) {
  var url = payload && payload.sourceUrl;
  if (!videoId(url)) return null;
  try {
    var got = loadOembed(url);
    var img = got.data && got.data.thumbnail_url;
    return img ? { candidates: [img] } : null;
  } catch (e) {
    console.error(LOG + 'thumbnail fetch error: ' + e);
    return null;
  }
});

// ブックマークの名前。チャンネルのページの名前は「<チャンネル> の <作品名>」「<作品名> in <チャンネル>」のように
// チャンネルの名前が混ざるので、oEmbed の作品名を返す。登録の画面と本体の取り直しが尋ねる（T322）
app.hooks.register('web-bookmark:title', function (payload) {
  var url = payload && payload.sourceUrl;
  if (!videoId(url)) return null;
  try {
    var got = loadOembed(url);
    var title = got.data && clean(got.data.title);
    return title ? { title: title } : null;
  } catch (e) {
    console.error(LOG + 'title fetch error: ' + e);
    return null;
  }
});

app.hooks.register('web-bookmark:registered', function (payload) {
  if (!videoId(payload.sourceUrl)) return;
  fetchDetails(payload.mediaId, payload.sourceUrl);
});

// 右クリック「メタデータを再取得」（web-bookmark が Web ブックマークに出す）。タイトル・サムネイルは web-bookmark が
// 取り直すので、ここでは自分の情報だけ。Web ブックマークの media-indexed はこれでしか来ない（スキャンは対象にしない）
app.hooks.register('media-indexed', function (payload) {
  if (payload.mediaType !== 'web_bookmark') return;
  var item = app.media.get(payload.mediaId);
  if (!item || !videoId(item.source_url)) return;
  fetchDetails(payload.mediaId, item.source_url);
});

// 右パネルのボタン。右クリックと同じく、タイトル・サムネイルも取り直す
app.hooks.register('preview-action', function (payload) {
  if (payload.extensionId !== EXT_ID || payload.action !== 'refresh' || !payload.mediaId) return;
  var item = app.media.get(payload.mediaId);
  if (!item || !videoId(item.source_url)) return;
  // 取り直しなので oEmbed も読み直す
  delete cache[item.source_url];
  var d = fetchDetails(payload.mediaId, item.source_url);
  // 絵の URL と名前は読んだばかりの oEmbed から渡す（本体に Hook で尋ねさせると、このスレッドが空くまで待たされる）
  var opts = {};
  if (d && d.thumbnail_url) opts.thumbnailUrl = d.thumbnail_url;
  if (d && clean(d.title)) opts.title = clean(d.title);
  try {
    app.webBookmark.refetchMeta(payload.mediaId, opts);
  } catch (e) {
    console.error(LOG + 'refetchMeta error: ' + e);
  }
});
