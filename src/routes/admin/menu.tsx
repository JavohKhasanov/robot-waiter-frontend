import { createFileRoute } from '@tanstack/react-router'
import { MenuPage } from '@/features/admin/menu-page'

export const Route = createFileRoute('/admin/menu')({
  component: MenuPage,
})
