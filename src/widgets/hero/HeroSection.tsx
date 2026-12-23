import { useEffect, useRef, useState } from 'react'
import { Container } from '@/shared/ui/container/Container'
import { season } from '@/shared/config/home-season'
import type { HeroSetting } from '@/shared/api'
import styles from './HeroSection.module.css'

const slideDelay = 6000

const slides = [
  {
    label: 'Олимпиада',
    image: '/season-v7/season.webp',
    target: '#about-season',
    alt: 'Финатлон для старшеклассников. Об олимпиаде',
  },
  {
    label: 'Профили',
    image: '/season-v7/profiles.webp',
    target: '#season-profiles',
    alt: 'Финансовая грамотность и информатика. Выбрать профиль',
  },
  {
    label: 'Поддержка',
    image: '/season-v7/support.webp',
    target: '#home-partners',
    alt: 'Олимпиаду поддерживает национальный благотворительный фонд «Финатлон». Организаторы и партнёры',
  },
  {
    label: 'MeetUp',
    image: '/materials/meetup-group.jpg',
    target: '/events/meetup',
    alt: 'Финатлон MeetUp. Проектная встреча участников олимпиады',
  },
]

function SeasonSlider() {
  const [active, setActive] = useState(0)
  const [revision, resetTimer] = useState(0)
  const [touching, setTouching] = useState(false)
  const [focused, setFocused] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)

  function select(index: number) {
    setActive((index + slides.length) % slides.length)
    resetTimer((value) => value + 1)
  }

  useEffect(() => {
    if (touching || focused) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer: number | undefined
    function schedule() {
      window.clearTimeout(timer)
      if (!document.hidden && !motion.matches) {
        timer = window.setTimeout(
          () => setActive((index) => (index + 1) % slides.length),
          slideDelay,
        )
      }
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    motion.addEventListener('change', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
      motion.removeEventListener('change', schedule)
    }
  }, [active, revision, touching, focused])

  return (
    <aside
      className={styles.calendar}
      aria-label="События сезона"
      aria-roledescription="Карусель"
      data-season-slider=""
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      onTouchCancel={() => {
        start.current = null
        setTouching(false)
      }}
      onTouchStart={({ touches }) => {
        setTouching(true)
        start.current =
          touches.length === 1
            ? { x: touches[0].clientX, y: touches[0].clientY }
            : null
      }}
      onTouchEnd={({ changedTouches }) => {
        setTouching(false)
        if (!start.current || !changedTouches.length) return
        const dx = changedTouches[0].clientX - start.current.x
        const dy = changedTouches[0].clientY - start.current.y
        start.current = null
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy))
          select(active + (dx < 0 ? 1 : -1))
      }}
    >
      <button
        type="button"
        className={styles.prev}
        aria-label="Предыдущий слайд"
        onClick={() => select(active - 1)}
      />
      <div className={styles.slides} aria-live="off">
        {slides.map(({ alt, target, image }, index) => (
          <a
            key={target}
            className={styles.slide}
            aria-hidden={active !== index}
            inert={active !== index}
            data-slide={index}
            href={target}
          >
            <picture>
              {index === 0 && (
                <source
                  media="(prefers-reduced-motion: reduce)"
                  srcSet="/season-v7/poster.webp"
                />
              )}
              <img src={image} alt={alt} width="1280" height="512" />
            </picture>
            {target === '/events/meetup' && (
              <span className={styles.meetup} aria-hidden="true">
                Финатлон MeetUp
              </span>
            )}
          </a>
        ))}
      </div>
      <button
        type="button"
        className={styles.next}
        aria-label="Следующий слайд"
        onClick={() => select(active + 1)}
      />
      <div className={styles.dots} role="group" aria-label="Выбор слайда">
        {slides.map(({ label }, index) => (
          <button
            type="button"
            className={styles.dot}
            key={label}
            aria-label={label}
            aria-pressed={active === index}
            onClick={() => select(index)}
          />
        ))}
      </div>
    </aside>
  )
}

export function HeroSection({ hero }: { hero: HeroSetting }) {
  return (
    <section className={styles.hero}>
      <Container className={styles.inner}>
        <div>
          <p className={styles.eyebrow}>
            Всероссийская олимпиада · {season.grades}
          </p>
          <h1 className={styles.title}>
            {hero.title.replace(
              'для старшеклассников',
              'для\u00a0старшеклассников',
            )}
          </h1>
          <p className={styles.subtitle}>{hero.subtitle}</p>
          <div className={styles.actions}>
            <a href="#season-guide">Как участвовать</a>
            <a href="#demo-test">Демо-тест</a>
          </div>
          <p className={styles.deadline}>
            Регистрация и отбор до{' '}
            <a href="#season-stages">{season.deadline}</a>
          </p>
        </div>
        <SeasonSlider />
      </Container>
    </section>
  )
}
