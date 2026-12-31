import { answer, check } from '../../lib.mjs'

const files = (answer().files ?? []).map(f => f.replace(/^\.\//, ''))
for (const f of ['server/queues/processors/NotificationsProcessor.ts', 'server/queues/tasks/CommentCreatedNotificationsTask.ts',
  'server/models/Notification.ts', 'server/queues/processors/EmailsProcessor.ts', 'server/emails/templates/CommentMentionedEmail.tsx',
  'server/emails/templates/BaseEmail.tsx']) check(f, files.includes(f))
check('not a dump', files.length <= 14)
