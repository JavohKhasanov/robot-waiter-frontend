import { Outlet, createRootRoute } from '@tanstack/react-router'
import { Toaster } from '@/components/ui/sonner'
import { useApplyTheme } from '@/hooks/use-theme'

export const Route = createRootRoute({
  component: Root,
})

function Root() {
  useApplyTheme()
  return (
    <>
      <Outlet />
      <Toaster position="top-center" />
    </>
  )
}
