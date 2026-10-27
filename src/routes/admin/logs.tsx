import { createFileRoute } from '@tanstack/react-router'
import { LogsPage } from '@/features/admin/logs-page'

export const Route = createFileRoute('/admin/logs')({
  component: LogsPage,
})
