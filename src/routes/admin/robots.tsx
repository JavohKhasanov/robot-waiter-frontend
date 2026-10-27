import { createFileRoute } from '@tanstack/react-router'
import { RobotsPage } from '@/features/admin/robots-page'

export const Route = createFileRoute('/admin/robots')({
  component: RobotsPage,
})
