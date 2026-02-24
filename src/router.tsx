import { createBrowserRouter } from 'react-router-dom'

import { DesignV0Page } from '@/design-v0-page'
import { HomePage } from '@/holdings'
import { TaggingPage } from '@/tagging'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/design-v0',
    element: <DesignV0Page />,
  },
  {
    path: '/tagging',
    element: <TaggingPage />,
  },
])
