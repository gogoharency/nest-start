import { z } from 'zod';

export const roleQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(2147483647).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  rolename: z.string().trim().optional(),
});

export type RoleQuery = z.infer<typeof roleQuerySchema>;
