'use client'
// Marks the "On this page" link for the section being read (aria-current="location"):
// the last section whose top has passed the upper third of the screen, or the last
// section once the reader hits the end. Progressive enhancement only: the list works
// as plain anchors without it. Listens in the capture phase because the app shell
// scrolls an inner <main>, whose scroll events do not bubble to the document.
import { useEffect, useRef } from 'react'

export function TocSpy({ ids }: { ids: string[] }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const nav = ref.current?.closest('nav')
    if (!nav) return
    const links = new Map<string, HTMLAnchorElement>()
    nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => links.set(a.hash.slice(1), a))
    const sections = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null)
    if (sections.length === 0) return

    let frame = 0
    let current: string | null = null
    const update = (scroller: Element | null) => {
      frame = 0
      const line = window.innerHeight / 3
      let next: string | null = null
      for (const s of sections) if (s.getBoundingClientRect().top <= line) next = s.id
      if (scroller && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) {
        next = sections[sections.length - 1].id
      }
      if (next === current) return
      current = next
      links.forEach((a, id) => {
        if (id === current) a.setAttribute('aria-current', 'location')
        else a.removeAttribute('aria-current')
      })
    }
    const onScroll = (e: Event) => {
      if (frame) return
      const target = e.target instanceof Element ? e.target : document.scrollingElement
      frame = requestAnimationFrame(() => update(target))
    }
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    update(null)
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true })
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ids])

  return <span ref={ref} hidden />
}
