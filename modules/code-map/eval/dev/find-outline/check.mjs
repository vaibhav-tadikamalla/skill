import { answer, check } from '../../lib.mjs'

const a = answer()
check('method', /(^|\.)checkAndDisableSubscription(\(|$)/.test(a.method ?? ''))
check('file', a.file?.endsWith('plugins/webhooks/server/tasks/DeliverWebhookTask.ts'))
check('settings', JSON.stringify([...(a.settings ?? [])].sort()) === JSON.stringify(['WEBHOOK_FAILURE_RATE_THRESHOLD', 'WEBHOOK_FAILURE_TIME_WINDOW']))
