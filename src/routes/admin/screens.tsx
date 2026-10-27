import { createFileRoute } from '@tanstack/react-router'
import { ScreensPage } from '@/features/admin/screens-page'

export const Route = createFileRoute('/admin/screens')({
  component: ScreensPage,
})
