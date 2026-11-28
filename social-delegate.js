'use strict';
// Scheduled posts to Instagram, X and YouTube reuse the manual routes that already hold the real login/refresh logic.
// (The old scheduler stubs sent text to Instagram, which Instagram refuses, and skipped X and YouTube.)

function mediaOfPost(post) {
  let m = [];
  try { m = typeof post.media === 'string' ? JSON.parse(post.media || '[]') : (post.media || []); } catch (e) { m = []; }
  if (!Array.isArray(m)) m = [];
  const ok = (x) => x && /^https:\/\//.test(x.url || '');
  const image = m.find((x) => ok(x) && x.type === 'image');
  const video = m.find((x) => ok(x) && x.type === 'video');
  return { image: image ? image.url : null, video: video ? video.url : null };
}

// X allows 280 characters; a link always counts as 23. Keep the link and shorten the words before it.
function tweetText(content) {
  const text = String(content || '').replace(/\s+\n/g, '\n').trim();
  const chars = (s) => Array.from(s).length;
  if (chars(text) <= 270) return text;
  const urls = text.match(/https?:\/\/\S+/g) || [];
  const url = urls.length ? urls[urls.length - 1] : '';
  const body = (url ? text.replace(url, '') : text).replace(/\s+/g, ' ').trim();
  const budget = 270 - (url ? 24 : 0) - 1;
  let head = Array.from(body).slice(0, budget).join('');
  const sp = head.lastIndexOf(' ');
  if (sp > budget * 0.6) head = head.slice(0, sp);
  head = head.replace(/[\s,;:.\-–]+$/, '') + '…';
  return url ? head + ' ' + url : head;
}

async function ownRoute(axios, port, route, body) {
  try {
    const r = await axios.post('http://127.0.0.1:' + port + '/api/' + route, body, { timeout: 900000, maxBodyLength: Infinity, maxContentLength: Infinity });
    return r.data || {};
  } catch (e) {
    const d = e.response && e.response.data;
    throw new Error(String((d && (d.error || d.message)) || e.message).slice(0, 300));
  }
}

function makePublishers(axios, port) {
  const skipped = (platform, reason) => ({ platform, success: false, skipped: true, reason });
  return {
    instagram: async (post) => {
      const m = mediaOfPost(post);
      if (!m.image && !m.video) return skipped('instagram', 'Instagram needs a picture or a video');
      const body = m.video ? { content: post.content, videoUrl: m.video, mediaType: 'REELS' } : { content: post.content, imageUrl: m.image };
      const d = await ownRoute(axios, port, 'instagram/post', body);
      if (d.success === false || !d.postId) throw new Error(d.error || 'Instagram gave no post id');
      return { platform: 'instagram', success: true, post_id: d.postId, with_image: !!m.image };
    },
    twitter: async (post) => {
      const d = await ownRoute(axios, port, 'twitter/post', { content: tweetText(post.content) });
      if (d.success === false || !d.tweetId) throw new Error(d.error || 'X gave no post id');
      return { platform: 'twitter', success: true, post_id: d.tweetId };
    },
    youtube: async (post) => {
      const m = mediaOfPost(post);
      if (!m.video) return skipped('youtube', 'YouTube needs a video');
      const title = String(post.content || '').split('\n')[0].slice(0, 90) || 'NNIT video';
      const d = await ownRoute(axios, port, 'youtube/post', { content: post.content, videoUrl: m.video, title });
      if (d.success === false || !d.videoId) throw new Error(d.error || 'YouTube gave no video id');
      return { platform: 'youtube', success: true, post_id: d.videoId };
    }
  };
}

module.exports = { mediaOfPost, tweetText, makePublishers };
