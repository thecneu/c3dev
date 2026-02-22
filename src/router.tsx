import { createBrowserRouter } from 'react-router-dom'

import { DesignV0Page } from '@/pages/design-v0-page'
import { HomePage } from '@/pages/home-page'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/design-v0',
    element: <DesignV0Page />,
  },
])
