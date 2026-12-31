import { describe, expect, it } from 'vitest';
import { getNewsEndpoint, mapNewsResponse, type NewsFallbacks } from '../fetchers';
import type { NewsSource } from '../schema';

const fallbacks: NewsFallbacks = { untitled: 'Untitled', repo: 'Repo', sourceLabel: 'Hot' };

describe('news source adapters', () => {
  it('maps Hacker News and filters unsafe links', () => {
    const items = mapNewsResponse(
      'hackernews',
      {
        hits: [
          { objectID: '1', title: 'Safe', url: 'https://example.com/a', points: 20, author: 'alice' },
          { objectID: '2', title: 'Unsafe', url: 'javascript:alert(1)', points: 30 },
        ],
      },
      10,
      fallbacks,
    );
    expect(items).toEqual([
      {
        id: '1',
        title: 'Safe',
        url: 'https://example.com/a',
        meta: '@alice',
        metric: 20,
        publishedAt: undefined,
      },
    ]);
  });

  it('maps DEV.to articles', () => {
    const items = mapNewsResponse(
      'devto',
      [{ id: 1, title: 'DEV', url: 'https://dev.to/article', positive_reactions_count: 8, user: { name: 'Bob' } }],
      10,
      fallbacks,
    );
    expect(items[0]).toMatchObject({ id: '1', title: 'DEV', meta: 'Bob', metric: 8 });
  });

  it('maps GitHub repository trends', () => {
    const items = mapNewsResponse(
      'github',
      {
        items: [
          {
            id: 2,
            full_name: 'owner/repo',
            description: 'Description',
            html_url: 'https://github.com/owner/repo',
            stargazers_count: 100,
            language: 'TypeScript',
          },
        ],
      },
      10,
      fallbacks,
    );
    expect(items[0]).toMatchObject({
      title: 'owner/repo — Description',
      meta: 'TypeScript',
      metric: 100,
    });
  });

  it('maps Spaceflight articles', () => {
    const items = mapNewsResponse(
      'spaceflight',
      { results: [{ id: 3, title: 'Launch', url: 'https://example.com/launch', news_site: 'Space News' }] },
      10,
      fallbacks,
    );
    expect(items[0]).toMatchObject({ id: '3', title: 'Launch', meta: 'Space News' });
  });

  it.each(['baidu', 'weibo', 'zhihu'] as NewsSource[])('maps %s DailyHot responses', (source) => {
    const items = mapNewsResponse(
      source,
      {
        code: 200,
        data: [
          { id: 9, title: 'Trending topic', url: 'https://example.com/hot', hot: '1,234', timestamp: 1_700_000_000_000 },
          { id: 10, title: 'Blocked', url: 'javascript:alert(1)' },
        ],
      },
      10,
      fallbacks,
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: '9',
      title: 'Trending topic',
      meta: 'Hot',
      metric: 1234,
    });
    expect(getNewsEndpoint(source, 12)).toBe(`https://api-hot.imsyy.top/${source}`);
  });

  it('uses mobileUrl when the desktop URL is missing and supports empty lists', () => {
    const items = mapNewsResponse(
      'baidu',
      { code: 200, data: [{ title: 'Mobile', mobileUrl: 'https://m.example.com' }] },
      10,
      fallbacks,
    );
    expect(items[0]).toMatchObject({ id: 'baidu-0', url: 'https://m.example.com' });
    expect(mapNewsResponse('weibo', { code: 200, data: [] }, 10, fallbacks)).toEqual([]);
  });

  it('rejects business errors and malformed responses', () => {
    expect(() => mapNewsResponse('zhihu', { code: 500, data: [] }, 10, fallbacks)).toThrow(
      'DailyHot status 500',
    );
    expect(() => mapNewsResponse('baidu', { code: 200 }, 10, fallbacks)).toThrow();
    expect(() => mapNewsResponse('github', { items: [{ id: 1 }] }, 10, fallbacks)).toThrow();
  });
});
