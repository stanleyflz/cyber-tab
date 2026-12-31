import { z } from 'zod';

export const HackerNewsResponseSchema = z.object({
  hits: z.array(
    z.object({
      objectID: z.union([z.string(), z.number()]),
      title: z.string().nullable().optional(),
      url: z.string().nullable().optional(),
      points: z.number().nullable().optional(),
      author: z.string().nullable().optional(),
      created_at: z.string().optional(),
    }),
  ),
});

export const DevToResponseSchema = z.array(
  z.object({
    id: z.number(),
    title: z.string(),
    url: z.string(),
    positive_reactions_count: z.number().optional(),
    user: z.object({ name: z.string().optional() }).optional(),
    published_at: z.string().optional(),
  }),
);

export const GitHubResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.number(),
      full_name: z.string(),
      description: z.string().nullable().optional(),
      html_url: z.string(),
      stargazers_count: z.number().optional(),
      language: z.string().nullable().optional(),
      created_at: z.string().optional(),
    }),
  ),
});

export const SpaceflightResponseSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      url: z.string(),
      news_site: z.string().optional(),
      published_at: z.string().optional(),
    }),
  ),
});

export const DailyHotResponseSchema = z.object({
  code: z.number(),
  data: z.array(
    z.object({
      id: z.union([z.string(), z.number()]).optional(),
      title: z.string().min(1),
      url: z.string().optional(),
      mobileUrl: z.string().optional(),
      hot: z.union([z.number(), z.string()]).optional(),
      timestamp: z.union([z.number(), z.string()]).optional(),
    }),
  ),
});
