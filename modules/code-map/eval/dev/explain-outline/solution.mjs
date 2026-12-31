export const solve = () => JSON.stringify({ files: ['queues/processors/NotificationsProcessor.ts', 'queues/tasks/CommentCreatedNotificationsTask.ts', 'models/Notification.ts',
  'queues/processors/EmailsProcessor.ts', 'emails/templates/CommentMentionedEmail.tsx', 'emails/templates/BaseEmail.tsx', 'queues/tasks/EmailTask.ts', 'emails/mailer.tsx'].map(f => 'server/' + f) })
