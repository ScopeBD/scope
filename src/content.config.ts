import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const clients = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/clients' }),
  schema: z.object({
    name: z.string().min(1),
    logo: z.string().min(1),
    order: z.number().int(),
    placeholder: z.boolean().default(false),
  }),
});

export const collections = { clients };
