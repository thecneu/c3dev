import { describe, expect, it } from 'vitest'

import { router } from './router'

describe('router', () => {
  it('includes the /tagging route', () => {
    expect(router.routes.some((route) => route.path === '/tagging')).toBe(true)
  })
})
