// src/pages/ChristmasSongPlayer.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiX, FiPlay, FiPause, FiRotateCcw, FiVolume2, FiVolumeX } from "react-icons/fi";

const AUDIO_SRC = "/this-is-our-christmas.mp3"; // ✅ keep file in /public
const SONG_TITLE = "This Is Our Song";
const SUBTITLE = "A little surprise from John";

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function ChristmasSongPlayer() {
  const navigate = useNavigate();

  const audioRef = useRef(null);
  const progressRef = useRef(null);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);

  const [duration, setDuration] = useState(0);
  const [t, setT] = useState(0);

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);

  const percent = useMemo(() => {
    if (!duration) return 0;
    return clamp((t / duration) * 100, 0, 100);
  }, [t, duration]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;

    a.volume = volume;
    a.muted = muted;

    const onLoaded = () => {
      setDuration(a.duration || 0);
      setReady(true);
    };

    const onTime = () => setT(a.currentTime || 0);

    const onPlay = () => {
      setPlaying(true);
      setEnded(false);
    };

    const onPause = () => setPlaying(false);

    const onEnded = () => {
      setPlaying(false);
      setEnded(true);
    };

    a.addEventListener("loadedmetadata", onLoaded);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("ended", onEnded);

    return () => {
      a.removeEventListener("loadedmetadata", onLoaded);
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("ended", onEnded);
    };
  }, [muted, volume]);

  function close() {
    try {
      const a = audioRef.current;
      if (a) {
        a.pause();
        a.currentTime = 0;
      }
    } catch {}
    navigate("/", { replace: true });
  }

  async function togglePlay() {
    const a = audioRef.current;
    if (!a) return;

    try {
      if (playing) a.pause();
      else await a.play(); // ✅ requires user click
    } catch (err) {
      console.error(err);
    }
  }

  function restart() {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = 0;
    setEnded(false);
    a.play?.().catch(() => {});
  }

  function seekFromEvent(e) {
    const a = audioRef.current;
    const bar = progressRef.current;
    if (!a || !bar || !duration) return;

    const rect = bar.getBoundingClientRect();
    const x = clamp(e.clientX - rect.left, 0, rect.width);
    const nextT = (x / rect.width) * duration;
    a.currentTime = nextT;
    setT(nextT);
  }

  function onScrubMouseDown(e) {
    seekFromEvent(e);
    const onMove = (ev) => seekFromEvent(ev);
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function toggleMute() {
    setMuted((m) => !m);
  }

  return (
    <div className="cd-song-fullscreen">
      <div className="cd-song-topbar">
        <div className="cd-song-titleblock">
          <div className="cd-song-eyebrow">MIXTAPE • SIDE A</div>
          <div className="cd-song-title">{SONG_TITLE}</div>
          <div className="cd-song-sub">{SUBTITLE}</div>
        </div>

        <button className="cd-song-close" onClick={close} title="Close">
          <FiX />
        </button>
      </div>

      <div className="cd-walkman">
        <div className="cd-walkman-shell">
          <div className="cd-walkman-header">
            <div className="cd-walkman-brand">CHEESEDRAWER PLAYER</div>
            <div className="cd-walkman-status">
              {playing ? "PLAY" : ended ? "ENDED" : ready ? "READY" : "LOADING"}
            </div>
          </div>

          {/* Cassette */}
          <div className="cd-cassette">
            <div className="cd-cassette-label">
              <div className="cd-cassette-name">{SONG_TITLE}</div>
              <div className="cd-cassette-mini">Limited Edition</div>
            </div>

            <div className="cd-cassette-window">
              <div className={"reel left " + (playing ? "spin" : "")}>
                <div className="hub" />
              </div>
              <div className={"reel right " + (playing ? "spin" : "")}>
                <div className="hub" />
              </div>
              <div className={"tape " + (playing ? "tape-move" : "")} />
            </div>

            <div className="cd-cassette-footer">
              <span>{fmtTime(t)}</span>
              <span>•</span>
              <span>{fmtTime(duration)}</span>
            </div>
          </div>

          {/* Progress */}
          <div className="cd-progress">
            <div
              className="cd-progress-bar"
              ref={progressRef}
              onMouseDown={onScrubMouseDown}
              role="slider"
              aria-label="Song progress"
            >
              <div className="cd-progress-fill" style={{ width: `${percent}%` }} />
              <div className="cd-progress-knob" style={{ left: `${percent}%` }} />
            </div>
            <div className="cd-progress-hint">Tip: click/drag the bar to scrub.</div>
          </div>

          {/* Controls */}
          <div className="cd-controls">
            <button className="cd-btn cd-btn-secondary" onClick={restart} title="Restart">
              <FiRotateCcw />
              Restart
            </button>

            <button className="cd-btn cd-btn-primary" onClick={togglePlay} title="Play/Pause">
              {playing ? <FiPause /> : <FiPlay />}
              {playing ? "Pause" : "Play"}
            </button>

            <button className="cd-btn cd-btn-secondary" onClick={toggleMute} title="Mute">
              {muted ? <FiVolumeX /> : <FiVolume2 />}
              {muted ? "Muted" : "Sound"}
            </button>
          </div>

          <div className="cd-volume">
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMuted(v === 0);
                setVolume(v);
              }}
              aria-label="Volume"
            />
          </div>

          {/* Audio element */}
          <audio ref={audioRef} src={AUDIO_SRC} preload="metadata" />

          <div className="cd-song-footer-note">
            Tap <strong>Play</strong> to start. (Browsers require a click for audio.)
          </div>
        </div>
      </div>

      {/* Inline styles so it works immediately */}
      <style>{`
        .cd-song-fullscreen{
          position:fixed; inset:0;
          z-index:9999;
          background: radial-gradient(circle at 20% 0%, #ffffff, #f3ffe9 45%, #fff7cf 100%);
          display:flex;
          flex-direction:column;
        }

        .cd-song-topbar{
          display:flex;
          align-items:center;
          justify-content:space-between;
          padding:14px 16px;
          background: linear-gradient(90deg, rgba(179,138,245,.55), rgba(126,198,255,.55), rgba(242,175,0,.30));
          color:#1b102c;
          border-bottom: 1px solid rgba(0,0,0,.08);
        }
        .cd-song-eyebrow{
          font-size:12px;
          letter-spacing:.14em;
          font-weight:900;
          opacity:.85;
        }
        .cd-song-title{
          font-size:20px;
          font-weight:900;
          margin-top:2px;
        }
        .cd-song-sub{
          font-size:13px;
          opacity:.85;
        }
        .cd-song-close{
          width:42px; height:42px;
          border-radius:12px;
          border: 1px solid rgba(0,0,0,.10);
          background: rgba(255,255,255,.70);
          color:#1b102c;
          cursor:pointer;
          display:grid;
          place-items:center;
        }

        .cd-walkman{
          flex:1;
          display:flex;
          align-items:center;
          justify-content:center;
          padding:18px;
        }
        .cd-walkman-shell{
          width:min(860px, 100%);
          background: linear-gradient(180deg, rgba(255,255,255,.95), rgba(255,255,255,1));
          border-radius:22px;
          box-shadow: 0 25px 60px rgba(0,0,0,.18);
          border: 1px solid rgba(0,0,0,.06);
          padding:18px;
        }
        .cd-walkman-header{
          display:flex;
          justify-content:space-between;
          align-items:center;
          margin-bottom:12px;
        }
        .cd-walkman-brand{
          font-weight:900;
          letter-spacing:.12em;
          font-size:12px;
          color:#2b2b2b;
        }
        .cd-walkman-status{
          font-weight:900;
          padding:6px 10px;
          border-radius:999px;
          background:#1b102c;
          color:#fff;
          font-size:12px;
        }

        .cd-cassette{
          background:
            radial-gradient(circle at 15% 20%, rgba(179,138,245,.25), transparent 55%),
            radial-gradient(circle at 85% 10%, rgba(126,198,255,.22), transparent 55%),
            linear-gradient(180deg, #1a1a1a, #2b2b2b);
          border-radius:18px;
          padding:14px;
          color:#fff;
          border: 2px solid rgba(255,255,255,.08);
        }
        .cd-cassette-label{
          display:flex;
          justify-content:space-between;
          align-items:flex-end;
          gap:10px;
          margin-bottom:10px;
        }
        .cd-cassette-name{
          font-size:16px;
          font-weight:900;
        }
        .cd-cassette-mini{
          font-size:12px;
          opacity:.85;
          white-space:nowrap;
        }
        .cd-cassette-window{
          position:relative;
          height:220px;
          border-radius:14px;
          background: linear-gradient(180deg, rgba(255,255,255,.08), rgba(255,255,255,.02));
          border: 1px solid rgba(255,255,255,.12);
          display:flex;
          align-items:center;
          justify-content:space-between;
          padding:18px 28px;
          overflow:hidden;
        }
        .reel{
          width:120px;
          height:120px;
          border-radius:50%;
          border: 8px solid rgba(255,255,255,.18);
          background: radial-gradient(circle at 30% 30%, rgba(255,255,255,.18), rgba(0,0,0,.55));
          display:grid;
          place-items:center;
          position:relative;
        }
        .reel .hub{
          width:22px;
          height:22px;
          border-radius:50%;
          background:#eee;
          box-shadow: inset 0 0 0 6px rgba(0,0,0,.25);
        }
        .reel::before, .reel::after{
          content:"";
          position:absolute;
          inset:18px;
          border-radius:50%;
          border: 3px dashed rgba(255,255,255,.22);
        }
        .spin{ animation: spin 1.05s linear infinite; }
        @keyframes spin{
          from{ transform: rotate(0deg); }
          to{ transform: rotate(360deg); }
        }
        .tape{
          position:absolute;
          left:0; right:0;
          top:50%;
          height:6px;
          background: linear-gradient(90deg, transparent, rgba(242,175,0,.75), transparent);
          transform: translateY(-50%);
          opacity:.55;
        }
        .tape-move{ animation: tapeMove 1.1s ease-in-out infinite; }
        @keyframes tapeMove{
          0%,100%{ opacity:.35; transform: translateY(-50%) scaleX(1); }
          50%{ opacity:.7; transform: translateY(-50%) scaleX(1.08); }
        }
        .cd-cassette-footer{
          display:flex;
          gap:10px;
          justify-content:center;
          margin-top:10px;
          font-weight:800;
          opacity:.9;
        }

        .cd-progress{ margin-top:14px; }
        .cd-progress-bar{
          height:14px;
          background:#ededed;
          border-radius:999px;
          position:relative;
          cursor:pointer;
          border: 1px solid rgba(0,0,0,.08);
          overflow:hidden;
        }
        .cd-progress-fill{
          height:100%;
          background: linear-gradient(90deg, rgba(179,138,245,.85), rgba(126,198,255,.85), rgba(242,175,0,.70));
        }
        .cd-progress-knob{
          position:absolute;
          top:50%;
          width:18px;
          height:18px;
          border-radius:50%;
          background:#fff;
          border: 2px solid rgba(0,0,0,.18);
          transform: translate(-50%, -50%);
          box-shadow: 0 8px 20px rgba(0,0,0,.18);
        }
        .cd-progress-hint{
          margin-top:6px;
          font-size:12px;
          color:#555;
          opacity:.85;
        }

        .cd-controls{
          display:flex;
          gap:10px;
          justify-content:center;
          flex-wrap:wrap;
          margin-top:16px;
        }
        .cd-btn{
          display:flex;
          align-items:center;
          gap:8px;
          padding:10px 14px;
          border-radius:14px;
          border: 1px solid rgba(0,0,0,.08);
          cursor:pointer;
          font-weight:900;
          background:#fff;
        }
        .cd-btn-primary{
          background: linear-gradient(90deg, rgba(179,138,245,.95), rgba(126,198,255,.92), rgba(242,175,0,.78));
          color:#1b102c;
          border: 1px solid rgba(0,0,0,.08);
        }
        .cd-btn-secondary{ background:#fff; }

        .cd-volume{
          margin-top:12px;
          display:flex;
          justify-content:center;
        }
        .cd-volume input[type="range"]{
          width:min(520px, 92%);
        }

        .cd-song-footer-note{
          margin-top:12px;
          text-align:center;
          font-size:13px;
          color:#444;
        }
      `}</style>
    </div>
  );
}