import { useEffect, useState } from 'react'

import type { FaqEntry } from '@/entities/faq'
import type { NewsArticle } from '@/entities/news'
import type { Olympiad } from '@/entities/olympiad'
import {
  faqsApi,
  newsApi,
  olympiadsApi,
  siteSettingsApi,
  type AboutSetting,
  type ContactsSetting,
  type HeroSetting,
} from '@/shared/api'
import {
  DEFAULT_ABOUT_SETTING,
  DEFAULT_CONTACTS_SETTING,
  DEFAULT_HERO_SETTING,
} from '@/shared/api/site-settings'

export type HomePageData = {
  hero: HeroSetting
  about: AboutSetting
  contacts: ContactsSetting
  faqs: FaqEntry[]
  news: NewsArticle[]
  olympiads: Olympiad[] | null
}

type State = {
  data: HomePageData
  isLoading: boolean
  error: string | null
}

const EMPTY_DATA: HomePageData = {
  hero: DEFAULT_HERO_SETTING,
  about: DEFAULT_ABOUT_SETTING,
  contacts: DEFAULT_CONTACTS_SETTING,
  faqs: [],
  news: [],
  olympiads: null,
}

export function useHomeData(): State {
  const [state, setState] = useState<State>({
    data: EMPTY_DATA,
    isLoading: true,
    error: null,
  })

  useEffect(() => {
    let cancelled = false

    Promise.all([
      siteSettingsApi.fetchSiteSettings(),
      faqsApi.listFaqs(),
      newsApi.listNews({ limit: 6 }),
      olympiadsApi.listOlympiads({ includeUnpublished: false }),
    ])
      .then(([settingsRes, faqsRes, newsRes, olympiadsRes]) => {
        if (cancelled) return
        const firstError =
          settingsRes.error ??
          faqsRes.error ??
          newsRes.error ??
          olympiadsRes.error ??
          null

        setState({
          data: {
            hero: settingsRes.data?.hero ?? DEFAULT_HERO_SETTING,
            about: settingsRes.data?.about ?? DEFAULT_ABOUT_SETTING,
            contacts: settingsRes.data?.contacts ?? DEFAULT_CONTACTS_SETTING,
            faqs: faqsRes.data ?? [],
            news: newsRes.data ?? [],
            olympiads: olympiadsRes.data,
          },
          isLoading: false,
          error: firstError,
        })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const message = err instanceof Error ? err.message : String(err)
        setState((prev) => ({ ...prev, isLoading: false, error: message }))
      })

    return () => {
      cancelled = true
    }
  }, [])

  return state
}
