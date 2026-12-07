import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";

const PlayerContext = createContext(null);
export const usePlayer = () => useContext(PlayerContext);

let apiLoading = false;
function loadYT() {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev && prev(); resolve(window.YT); };
    if (!apiLoading) {
      apiLoading = true;
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(tag);
    }
  });
}

export function PlayerProvider({ children }) {
  const playerRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(70);

  const current = index >= 0 ? queue[index] : null;

  useEffect(() => {
    let mounted = true;
    loadYT().then((YT) => {
      if (!mounted) return;
      playerRef.current = new YT.Player("yt-audio-player", {
        height: "100%", width: "100%",
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1 },
        events: {
          onReady: () => { playerRef.current.setVolume(volume); setReady(true); },
          onStateChange: (e) => {
            setIsPlaying(e.data === 1);
            if (e.data === 0) nextRef.current();
          },
        },
      });
    });
    return () => { mounted = false; };
  }, []); // eslint-disable-line

  // progression
  useEffect(() => {
    const t = setInterval(() => {
      const p = playerRef.current;
      if (p && p.getCurrentTime) {
        setProgress(p.getCurrentTime() || 0);
        setDuration(p.getDuration() || 0);
      }
    }, 500);
    return () => clearInterval(t);
  }, []);

  const playAt = useCallback((i, q) => {
    const list = q || queue;
    if (i < 0 || i >= list.length) return;
    setIndex(i);
    const track = list[i];
    if (playerRef.current && track?.videoId) {
      playerRef.current.loadVideoById(track.videoId);
      playerRef.current.playVideo();
    }
  }, [queue]);

  const playTrack = useCallback((track, list) => {
    const q = list || [track];
    setQueue(q);
    const i = q.findIndex((t) => t.videoId === track.videoId);
    playAt(i === -1 ? 0 : i, q);
  }, [playAt]);

  const next = useCallback(() => {
    if (index + 1 < queue.length) playAt(index + 1);
    else if (queue.length) playAt(0);
  }, [index, queue, playAt]);

  const nextRef = useRef(next);
  useEffect(() => { nextRef.current = next; }, [next]);

  const prev = useCallback(() => {
    if (progress > 3 && playerRef.current) { playerRef.current.seekTo(0); return; }
    if (index - 1 >= 0) playAt(index - 1);
  }, [index, progress, playAt]);

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (isPlaying) p.pauseVideo(); else p.playVideo();
  }, [isPlaying]);

  const seek = useCallback((sec) => { playerRef.current?.seekTo(sec, true); setProgress(sec); }, []);
  const setVolume = useCallback((v) => { setVolumeState(v); playerRef.current?.setVolume(v); }, []);

  return (
    <PlayerContext.Provider value={{ ready, current, queue, index, isPlaying, progress, duration, volume, playTrack, next, prev, toggle, seek, setVolume }}>
      {children}
      {/* Lecteur audio persistant (caché, monté une seule fois) */}
      <div style={{ position: "fixed", width: 1, height: 1, left: -9999, top: -9999, overflow: "hidden" }}>
        <div id="yt-audio-player" />
      </div>
    </PlayerContext.Provider>
  );
}
