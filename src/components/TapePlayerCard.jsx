import { useEffect, useRef, useState } from "react";

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function TapePlayerCard({
  title = "Tape Deck",
  subtitle = "Press play",
  audioSrc,
  theme = "bloomboard",
  label = "Side A",
  sticker = "",
}) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    function handleLoaded() {
      setDuration(audio.duration || 0);
    }

    function handleTimeUpdate() {
      setCurrentTime(audio.currentTime || 0);
    }

    function handleEnded() {
      setIsPlaying(false);
      setCurrentTime(0);
    }

    audio.addEventListener("loadedmetadata", handleLoaded);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoaded);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, []);

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      console.error("Audio play failed:", err);
    }
  }

  function handleSeek(e) {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const value = Number(e.target.value);
    audio.currentTime = value;
    setCurrentTime(value);
  }

  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`tape-player tape-player--${theme}`}>
      <audio ref={audioRef} src={audioSrc} preload="metadata" />

      <div className="tape-player__deck">
        <div className="tape-player__label">
          <div className="tape-player__title">{title}</div>
          <div className="tape-player__subtitle">{subtitle}</div>
        </div>

        <div className="tape-player__cassette">
          <div className="tape-player__cassette-top">
            <div className="tape-player__cassette-label">{label}</div>
            {sticker ? <div className="tape-player__cassette-sticker">{sticker}</div> : null}
          </div>

          <div className="tape-player__window">
            <div className={`tape-player__reel ${isPlaying ? "is-spinning" : ""}`} />
            <div className={`tape-player__reel ${isPlaying ? "is-spinning" : ""}`} />
          </div>

          <div className="tape-player__middle-band" />
          <div className="tape-player__strip" />
        </div>

        <div className="tape-player__controls">
          <button
            type="button"
            className="tape-player__play"
            onClick={togglePlay}
          >
            {isPlaying ? "Pause" : "Play"}
          </button>

          <div className="tape-player__time">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>

          <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            className="tape-player__range"
          />

          <div className="tape-player__progress">
            <div
              className="tape-player__progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}