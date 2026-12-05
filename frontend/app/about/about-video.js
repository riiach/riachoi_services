"use client";

import { useEffect, useRef, useState } from "react";
import { Ellipsis, Maximize2, Minimize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import styles from "./about.module.css";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
const speeds = [0.5, 1, 1.5, 2];

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  const minutes = String(Math.floor(whole / 60)).padStart(2, "0");
  return minutes + ":" + String(whole % 60).padStart(2, "0");
}

export default function AboutVideo() {
  const frame = useRef(null);
  const video = useRef(null);
  const options = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);

  useEffect(() => {
    const media = video.current;
    const syncTime = () => {
      setTime(media.currentTime);
      setDuration(Number.isFinite(media.duration) ? media.duration : 0);
    };
    const syncFullscreen = () => setFullscreen(document.fullscreenElement === frame.current);
    media.addEventListener("durationchange", syncTime);
    media.addEventListener("timeupdate", syncTime);
    document.addEventListener("fullscreenchange", syncFullscreen);
    syncTime();
    return () => {
      media.removeEventListener("durationchange", syncTime);
      media.removeEventListener("timeupdate", syncTime);
      document.removeEventListener("fullscreenchange", syncFullscreen);
    };
  }, []);

  async function togglePlayback() {
    const media = video.current;
    setPlaybackError(false);
    if (!media.paused) {
      media.pause();
      return;
    }
    try {
      await media.play();
    } catch (error) {
      if (error.name !== "AbortError") setPlaybackError(true);
    }
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement === frame.current) {
      await document.exitFullscreen();
      return;
    }
    if (frame.current.requestFullscreen) {
      try {
        await frame.current.requestFullscreen();
        return;
      } catch {
        // Safari on iPhone can enter native fullscreen on the video element.
      }
    }
    video.current.webkitEnterFullscreen?.();
  }

  function closeOptions() {
    options.current.open = false;
    options.current.querySelector("summary").focus();
  }

  return (
    <div className={styles.videoFrame} ref={frame}>
      <video
        ref={video}
        src={base + "/videos/about-studio.mp4"}
        poster={base + "/videos/about-studio-poster.jpg"}
        aria-label="Studio introduction"
        preload="metadata"
        playsInline
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onVolumeChange={event => setMuted(event.currentTarget.muted)}
        onRateChange={event => setRate(event.currentTarget.playbackRate)}
        onError={() => setPlaybackError(true)}
      />
      {playbackError && <p className={styles.videoError} role="alert">The video couldn’t be played.</p>}
      <div className={styles.videoControls} role="group" aria-label="Video controls">
        <button type="button" aria-label={playing ? "Pause video" : "Play video"} onClick={togglePlayback}>
          {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
        <span className={styles.videoTime}>{formatTime(time)} <span aria-hidden="true">|</span> {formatTime(duration)}</span>
        <input
          className={styles.videoProgress}
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={time}
          disabled={!duration}
          style={{ "--video-progress": duration ? (time / duration * 100) + "%" : "0%" }}
          aria-label="Video progress"
          aria-valuetext={formatTime(time) + " of " + formatTime(duration)}
          onChange={event => {
            video.current.currentTime = event.target.valueAsNumber;
            setTime(video.current.currentTime);
          }}
        />
        <button type="button" aria-label={muted ? "Unmute video" : "Mute video"}
          onClick={() => { video.current.muted = !video.current.muted; }}>
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button type="button" aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"} onClick={toggleFullscreen}>
          {fullscreen ? <Minimize2 /> : <Maximize2 />}
        </button>
        <details className={styles.videoOptions} ref={options}
          onKeyDown={event => { if (event.key === "Escape" && options.current.open) closeOptions(); }}>
          <summary aria-label="Playback speed"><Ellipsis /></summary>
          <div className={styles.videoSpeeds} role="group" aria-label="Playback speed">
            {speeds.map(speed => (
              <button type="button" key={speed} aria-pressed={speed === rate} onClick={() => {
                video.current.playbackRate = speed;
                closeOptions();
              }}>{speed}×</button>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}
