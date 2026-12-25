'use strict';

// يجيب بيانات الألبوم من GitHub بطلب واحد، وشبكة Vercel تحفظ النتيجة ساعة.
// يحتاج متغير البيئة GITHUB_TOKEN. بدونه يرجع الموقع يطلب من GitHub مباشرة.
const HOUR = 3600;
const QUICKDRAW_MS = 5 * 60 * 1000;
const LOGIN = /^[a-z\d][a-z\d_-]{0,38}$/i;

const QUERY = `query ($login: String!, $merged: String!, $yolo: String!, $closedPrs: String!, $closedIssues: String!) {
  owner: repositoryOwner(login: $login) {
    __typename
    login
    avatarUrl
    ... on User {
      name
      followers { totalCount }
      all: repositories(privacy: PUBLIC, ownerAffiliations: OWNER) { totalCount }
      repositories(first: 1, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER, orderBy: { field: STARGAZERS, direction: DESC }) {
        nodes { name stargazerCount }
      }
    }
  }
  merged: search(type: ISSUE, query: $merged, first: 1) { issueCount }
  yolo: search(type: ISSUE, query: $yolo, first: 1) { issueCount }
  closedPrs: search(type: ISSUE, query: $closedPrs, first: 100) {
    issueCount
    nodes { ... on PullRequest { createdAt closedAt } }
  }
  closedIssues: search(type: ISSUE, query: $closedIssues, first: 100) {
    issueCount
    nodes { ... on Issue { createdAt closedAt } }
  }
}`;

function send(res, status, body, seconds = 0) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', seconds ? 'public, max-age=0, must-revalidate' : 'no-store');
  if (seconds) res.setHeader('Vercel-CDN-Cache-Control', `public, max-age=${seconds}`);
  res.end(JSON.stringify(body));
}

function toStats({ owner, merged, yolo, closedPrs, closedIssues }) {
  const failed = { failed: true };
  const closed = closedPrs && closedIssues && [closedPrs, closedIssues];
  const top = owner.repositories?.nodes[0];
  return {
    'pull-shark': merged ? { count: merged.issueCount } : failed,
    starstruck: owner.repositories ? { count: top?.stargazerCount ?? 0, repo: top?.name } : failed,
    yolo: yolo ? { found: yolo.issueCount > 0 } : failed,
    quickdraw: closed ? {
      found: closed.some(({ nodes }) => nodes.some((item) => item && new Date(item.closedAt) - new Date(item.createdAt) <= QUICKDRAW_MS)),
      partial: closed.some(({ issueCount, nodes }) => issueCount > nodes.length),
    } : failed,
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method' });
  const login = new URL(req.url, 'http://localhost').searchParams.get('u') || '';
  if (!LOGIN.test(login)) return send(res, 400, { error: 'invalid' });
  const token = process.env.GITHUB_TOKEN;
  if (!token) return send(res, 503, { error: 'no-token' });

  try {
    const reply = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: QUERY,
        variables: {
          login,
          merged: `author:${login} type:pr is:merged is:public`,
          yolo: `author:${login} user:${login} type:pr is:merged review:none is:public`,
          // النوع لازم يكون محدد: بدونه التوكن المقيّد (fine-grained) ما يرجّع كل النتائج.
          closedPrs: `author:${login} type:pr is:closed is:public sort:created-desc`,
          closedIssues: `author:${login} type:issue is:closed is:public sort:created-desc`,
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
    const { data, errors = [] } = await reply.json();
    if (reply.status === 403 || reply.status === 429 || errors.some((e) => e.type === 'RATE_LIMITED')) {
      return send(res, 429, { error: 'limited' });
    }
    if (!reply.ok || !data) throw new Error(`GitHub ${reply.status}`);
    if (!data.owner) {
      // غير موجود فعلًا، أو خطأ مؤقت من GitHub؟
      const gone = !errors.some((e) => e.path?.[0] === 'owner' && e.type !== 'NOT_FOUND');
      return gone ? send(res, 404, { error: 'missing' }, 300) : send(res, 502, { error: 'github' });
    }
    if (data.owner.__typename !== 'User') return send(res, 422, { error: 'not-user' });

    const { login: name, name: fullName, avatarUrl, followers, all } = data.owner;
    if (!followers || !all) throw new Error('incomplete user');
    const stats = toStats(data);
    const complete = Object.values(stats).every((stat) => !stat.failed);
    return send(res, 200, { user: { login: name, name: fullName?.trim(), avatar: avatarUrl, followers: followers.totalCount, repos: all.totalCount }, stats }, complete ? HOUR : 0);
  } catch (err) {
    console.error('album:', err.message);
    return send(res, 502, { error: 'github' });
  }
};
