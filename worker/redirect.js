/**
 * 考研资料总库 · 旧域名与短域名统一 301 重定向 Worker
 *
 * 映射规则（保留完整路径与查询参数）：
 * - kaoyan.feikntn111.us.ci -> https://kaoyan.feikntn111.com
 * - k.feikntn111.us.ci      -> https://kaoyan.feikntn111.com
 * - k.feikntn111.com        -> https://kaoyan.feikntn111.com
 * - math.feikntn111.us.ci   -> https://math.feikntn111.com
 */

const HOST_REDIRECT_MAP = {
  'kaoyan.feikntn111.us.ci': 'kaoyan.feikntn111.com',
  'k.feikntn111.us.ci': 'kaoyan.feikntn111.com',
  'k.feikntn111.com': 'kaoyan.feikntn111.com',
  'math.feikntn111.us.ci': 'math.feikntn111.com'
};

export default {
  async fetch(request) {
    const target = new URL(request.url);
    const host = target.hostname.toLowerCase();
    const targetHost = HOST_REDIRECT_MAP[host] || 'kaoyan.feikntn111.com';

    target.protocol = 'https:';
    target.hostname = targetHost;
    target.port = '';

    const method = request.method.toUpperCase();
    const status = (method === 'GET' || method === 'HEAD') ? 301 : 308;

    return new Response(null, {
      status,
      headers: {
        Location: target.toString(),
        'Cache-Control': 'public, max-age=3600'
      }
    });
  }
};
