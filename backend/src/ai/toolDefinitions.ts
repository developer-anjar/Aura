import type { ChatCompletionTool } from 'groq-sdk/resources/chat/completions';

export const toolDefinitions: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'get_project_tasks',
      description: 'Retrieve tasks in an authorized project. Use this for task status or task lookup.',
      parameters: {
        type: 'object',
        properties: {
          projectId: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['todo', 'in_progress', 'review', 'completed'] },
          assignedTo: { type: 'string', format: 'uuid' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
        required: ['projectId'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_team_members',
      description: 'List the members of an authorized project without private authentication details.',
      parameters: {
        type: 'object',
        properties: { projectId: { type: 'string', format: 'uuid' } },
        required: ['projectId'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_task',
      description: 'Create a task in an authorized project after required details are clear.',
      parameters: {
        type: 'object',
        properties: {
          projectId: { type: 'string', format: 'uuid' },
          title: { type: 'string', minLength: 1, maxLength: 160 },
          description: { type: 'string', maxLength: 4000 },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          assignedTo: { type: ['string', 'null'], format: 'uuid' },
          dueDate: { type: ['string', 'null'], format: 'date' },
        },
        required: ['projectId', 'title', 'priority'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_task',
      description: 'Update a task after resolving its exact ID from project task data.',
      parameters: {
        type: 'object',
        properties: {
          taskId: { type: 'string', format: 'uuid' },
          title: { type: 'string', minLength: 1, maxLength: 160 },
          description: { type: 'string', maxLength: 4000 },
          status: { type: 'string', enum: ['todo', 'in_progress', 'review', 'completed'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          assignedTo: { type: ['string', 'null'], format: 'uuid' },
          dueDate: { type: ['string', 'null'], format: 'date' },
        },
        required: ['taskId'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_project_report',
      description: 'Calculate task status metrics from actual authorized project records.',
      parameters: {
        type: 'object',
        properties: { projectId: { type: 'string', format: 'uuid' } },
        required: ['projectId'],
        additionalProperties: false,
      },
    },
  },
];
