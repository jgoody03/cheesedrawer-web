import { useEffect, useMemo, useState } from "react";

const FULL_MESSAGE = "built by dad.. with love!";

export default function TerminalSplash({ onDone }) {
  const [displayed, setDisplayed] = useState("");
  const [showHeart, setShowHeart] = useState(false);
  const [fading, setFading] = useState(false);

  const heartLines = useMemo(
    () => [
      "  .##..##.  ",
      " ########## ",
      " ########## ",
      "  ########  ",
      "   ######   ",
      "    ####    ",
      "     ##     ",
    ],
    []
  );

  useEffect(() => {
    let index = 0;
    let typingTimer;
    let heartTimer;
    let fadeTimer;
    let doneTimer;

    typingTimer = setInterval(() => {
      index += 1;
      setDisplayed(FULL_MESSAGE.slice(0, index));

      if (index >= FULL_MESSAGE.length) {
        clearInterval(typingTimer);

        heartTimer = setTimeout(() => {
          setShowHeart(true);
        }, 350);

        fadeTimer = setTimeout(() => {
          setFading(true);
        }, 1600);

        doneTimer = setTimeout(() => {
          onDone?.();
        }, 2200);
      }
    }, 65);

    return () => {
      clearInterval(typingTimer);
      clearTimeout(heartTimer);
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div className={`terminal-splash ${fading ? "terminal-splash--fade" : ""}`}>
      <div className="terminal-splash__screen">
        <div className="terminal-splash__content">
          <div className="terminal-splash__line">
            <span className="terminal-splash__prompt">&gt;</span>
            <span className="terminal-splash__text">{displayed}</span>
            <span className="terminal-splash__cursor" />
          </div>

          {showHeart && (
            <pre className="terminal-splash__heart">
              {heartLines.join("\n")}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}