'use client'

import Link from 'next/link'
import React, { createContext, use, useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, X } from 'lucide-react'

export type AudioTrack = {
  src: string
  title: string
  href?: string | null
}

type AudioContextValue = {
  track: AudioTrack | null
  playing: boolean
  current: number
  duration: number
  dockHeight: number
  play: (track: AudioTrack) => void
  seek: (value: number) => void
  close: () => void
}

const AudioContext = createContext<AudioContextValue | null>(null)

export function useAudio(): AudioContextValue {
  const value = use(AudioContext)
  if (!value) {
    throw new Error('useAudio must be used within AudioProvider')
  }
  return value
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const minutes = Math.floor(seconds / 60)
  const rest = Math.floor(seconds % 60)
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export const AudioSeek: React.FC<{
  current: number
  duration: number
  onSeek: (value: number) => void
  disabled?: boolean
}> = ({ current, duration, onSeek, disabled = false }) => {
  const progress = duration > 0 ? (current / duration) * 100 : 0

  return (
    <div className="flex items-center gap-3">
      <span className="w-10 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
        {formatTime(current)}
      </span>
      <input
        type="range"
        min={0}
        max={duration || 0}
        step={0.1}
        dir="rtl"
        disabled={disabled || duration <= 0}
        value={Math.min(current, duration || 0)}
        onChange={(event) => onSeek(Number(event.target.value))}
        aria-label="موضع التشغيل"
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-[#6a0000] disabled:cursor-default"
        style={{
          direction: 'rtl',
          background: `linear-gradient(to left, #6a0000 ${progress}%, var(--muted) ${progress}%)`,
        }}
      />
      <span className="w-10 shrink-0 text-end font-mono text-[11px] tabular-nums text-muted-foreground">
        {formatTime(duration)}
      </span>
    </div>
  )
}

const NowPlayingBar: React.FC<{ onHeight: (height: number) => void }> = ({ onHeight }) => {
  const barRef = useRef<HTMLDivElement>(null)
  const { track, playing, current, duration, play, seek, close } = useAudio()

  useEffect(() => {
    const el = barRef.current
    if (!el) return
    const apply = () => onHeight(el.offsetHeight)
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => observer.disconnect()
  }, [onHeight, track?.title])

  if (!track) return null

  return (
    <div
      ref={barRef}
      dir="rtl"
      lang="ar"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#6a0000]/20 bg-card/95 shadow-[0_-12px_40px_rgba(106,0,0,0.12)] backdrop-blur-md"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:gap-4">
        <button
          type="button"
          onClick={() => play(track)}
          aria-label={playing ? 'إيقاف' : 'تشغيل'}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#6a0000] text-white shadow-sm transition-transform hover:scale-105 hover:bg-[#990000]"
        >
          {playing ? <Pause className="h-5 w-5" /> : <Play className="ms-0.5 h-5 w-5 fill-current" />}
        </button>

        <div className="min-w-0 flex-1">
          {track.href ? (
            <Link
              href={track.href}
              className="block text-sm font-bold leading-snug text-foreground hover:text-[#6a0000] dark:hover:text-red-400"
            >
              {track.title}
            </Link>
          ) : (
            <p className="text-sm font-bold leading-snug text-foreground">{track.title}</p>
          )}
          <div className="mt-2">
            <AudioSeek current={current} duration={duration} onSeek={seek} />
          </div>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="إغلاق المشغل"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/80 text-muted-foreground transition-colors hover:border-[#6a0000]/40 hover:text-[#6a0000]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const audioRef = useRef<HTMLAudioElement>(null)
  const srcRef = useRef<string | null>(null)
  const [track, setTrack] = useState<AudioTrack | null>(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [dockHeight, setDockHeight] = useState(0)

  const play = useCallback((next: AudioTrack) => {
    const audio = audioRef.current
    if (!audio) return
    if (srcRef.current === next.src) {
      setTrack(next)
      if (audio.paused) void audio.play().catch(() => setPlaying(false))
      else audio.pause()
      return
    }
    srcRef.current = next.src
    setTrack(next)
    setCurrent(0)
    setDuration(0)
    audio.src = next.src
    void audio.play().catch(() => setPlaying(false))
  }, [])

  const seek = useCallback((value: number) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = value
    setCurrent(value)
  }, [])

  const close = useCallback(() => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
    srcRef.current = null
    setTrack(null)
    setPlaying(false)
    setCurrent(0)
    setDuration(0)
    setDockHeight(0)
  }, [])

  useEffect(() => {
    if (!track) return
    const previous = document.body.style.paddingBottom
    document.body.style.paddingBottom = `${dockHeight + 12}px`
    return () => {
      document.body.style.paddingBottom = previous
    }
  }, [track, dockHeight])

  const value: AudioContextValue = {
    track,
    playing,
    current,
    duration,
    dockHeight,
    play,
    seek,
    close,
  }

  return (
    <AudioContext value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          setCurrent(0)
        }}
        onTimeUpdate={() => setCurrent(audioRef.current?.currentTime || 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
      />
      {track ? <NowPlayingBar onHeight={setDockHeight} /> : null}
    </AudioContext>
  )
}
