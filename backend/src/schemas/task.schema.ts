import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../types/task.types.js';

const uuid = z.string().uuid('Please provide a valid UUID.');
const dueDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must use YYYY-MM-DD.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Due date must be a real calendar date.')
  .nullable();

export const taskCreateSchema = z.object({
  projectId: uuid,
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(4000).default(''),
  priority: z.enum(TASK_PRIORITIES).default('medium'),
  status: z.enum(TASK_STATUSES).default('todo'),
  assignedTo: uuid.nullable().optional(),
  dueDate: dueDate.optional(),
});

export const taskUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(4000).optional(),
    status: z.enum(TASK_STATUSES).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    assignedTo: uuid.nullable().optional(),
    dueDate: dueDate.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required.');

export const taskFiltersSchema = z.object({
  projectId: uuid.optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  assignedTo: uuid.optional(),
});

export const deleteTaskSchema = z.object({ confirm: z.literal(true) });
