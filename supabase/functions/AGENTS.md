
- App emails are sent only through `_shared/transactional-email-templates/send-and-log.ts` (managed email API + `email_send_log` audit row); screens call `send-app-email`, which accepts only its allowlisted templates, and no code may reintroduce a queue, cron dispatcher or unsubscribe handling, because Lovable owns delivery, retries and suppression.
