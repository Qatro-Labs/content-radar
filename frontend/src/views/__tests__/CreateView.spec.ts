import { render } from '@testing-library/vue'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import CreateView from '../CreateView.vue'

const Blank = defineComponent({ render: () => h('div') })

async function renderAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/semana', name: 'week', component: Blank },
      { path: '/create', name: 'create', component: CreateView },
    ],
  })
  await router.push(path)
  await router.isReady()
  render(() => h(RouterView), {
    global: {
      plugins: [router],
      stubs: {
        CreateStudio: true,
        CreateTopicPicker: true,
        MyBriefs: true,
        SavedBriefStudio: true,
      },
    },
  })
  return router
}

describe('CreateView', () => {
  it('sends a bare /create reached inside the view to the week', async () => {
    const router = await renderAt('/create?opportunity=opp_1')

    await router.push('/create')
    await new Promise((resolve) => setTimeout(resolve))

    expect(router.currentRoute.value.name).toBe('week')
  })

  it('keeps a saved brief open', async () => {
    const router = await renderAt('/create?brief=3')

    expect(router.currentRoute.value.name).toBe('create')
  })
})
