import { createFileRoute } from '@tanstack/react-router'
import { TablesPage } from '@/features/admin/tables-page'

export const Route = createFileRoute('/admin/tables')({
  component: TablesPage,
})
