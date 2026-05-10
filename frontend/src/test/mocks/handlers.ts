/**
 * MSW (Mock Service Worker) 服务端模拟配置
 *
 * 在单元测试中拦截 API 请求，返回预设的 mock 数据。
 */
import { http, HttpResponse } from 'msw';

export const handlers = [
  // Health check
  http.get('/api/v1/health', () =>
    HttpResponse.json({ status: 'healthy' })
  ),

  http.get('/api/v1/health/minimax', () =>
    HttpResponse.json({ status: 'healthy' })
  ),

  // Projects
  http.get('/api/v1/projects', () =>
    HttpResponse.json({
      items: [
        {
          id: 1,
          name: '测试项目',
          description: '这是一个测试项目',
          genre: 'fantasy',
          theme: '黑暗奇幻',
          initial_concept: '测试概念',
          target_audience: '青少年',
          status: 'draft',
          created_at: '2026-01-01T00:00:00',
          updated_at: '2026-01-01T00:00:00',
        },
      ],
      total: 1,
    })
  ),

  http.get('/api/v1/projects/1', () =>
    HttpResponse.json({
      id: 1,
      name: '测试项目',
      description: '这是一个测试项目',
      genre: 'fantasy',
      theme: '黑暗奇幻',
      initial_concept: '测试概念',
      target_audience: '青少年',
      status: 'draft',
      created_at: '2026-01-01T00:00:00',
      updated_at: '2026-01-01T00:00:00',
    })
  ),

  http.post('/api/v1/projects', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>;
    return HttpResponse.json({
      id: 2,
      ...body,
      status: 'draft',
      created_at: '2026-01-02T00:00:00',
      updated_at: '2026-01-02T00:00:00',
    });
  }),

  // Chapters
  http.get('/api/v1/projects/1/chapters', () =>
    HttpResponse.json([
      { id: 1, project_id: 1, title: '第一章', content: '测试内容', order: 0, word_count: 100, status: 'draft' },
      { id: 2, project_id: 1, title: '第二章', content: '更多内容', order: 1, word_count: 200, status: 'draft' },
    ])
  ),

  // Characters
  http.get('/api/v1/projects/1/characters', () =>
    HttpResponse.json([
      { id: 1, project_id: 1, name: '张三', role: 'protagonist', description: '主角', traits: ['勇敢'] },
    ])
  ),

  // Outlines
  http.get('/api/v1/projects/1/outlines', () =>
    HttpResponse.json([
      { id: 1, project_id: 1, title: '大纲1', content: '大纲内容', order: 0, level: 1 },
    ])
  ),
];
