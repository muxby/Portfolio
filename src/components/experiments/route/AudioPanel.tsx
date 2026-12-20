import type { Levels } from "./road-audio";
import { MobileDisclosure } from "./MobileDisclosure";
export function AudioPanel({
  levels,
  onLevel,
  onToggle,
  sound,
}: {
  levels: Levels;
  onLevel: (name: keyof Levels, v: number) => void;
  onToggle: () => void;
  sound: boolean;
}) {
  return (
    <>
      <p className="ff-micro">FIELD RADIO / STEREO</p>
      <h2 id="ff-dialog-title">Sound mix</h2>
      <p className="ff-desktop-only">
        Keep the score low, turn up the road, or travel in silence. Try
        headphones to hear the car move across the map.
      </p>
      <button
        type="button"
        className="ff-gold"
        data-primary
        aria-pressed={sound}
        onClick={onToggle}
      >
        {sound ? "Mute all sound" : "Enable sound"}
      </button>
      <MobileDisclosure label="Volume controls">
        <div className="ff-audio-levels">
          {(
            [
              ["master", "Overall volume"],
              ["music", "Road music"],
              ["effects", "Engine, ambience & effects"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              <span>{label}</span>
              <span aria-hidden="true">{Math.round(levels[key] * 100)}%</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(levels[key] * 100)}
                onChange={(e) =>
                  onLevel(key, Number(e.currentTarget.value) / 100)
                }
              />
            </label>
          ))}
        </div>
        <AudioCredits />
      </MobileDisclosure>
    </>
  );
}
export function AudioCredits() {
  return (
    <details className="ff-audio-credits">
      <summary>Audio credits & licenses</summary>
      <p>
        “Folded Horizon” is an original instrumental. The van, SUV and
        convertible each have an original synthesized engine voice. The credited
        recordings add mechanical texture and shoreline ambience.
      </p>
      <ul>
        <li>
          <a href="https://commons.wikimedia.org/wiki/File:WWS_CITROEN2CV6Charlestonengine.ogg">
            Air-cooled boxer excerpts (van and convertible textures)
          </a>
          : Work With Sounds / Technical Museum of Slovenia (
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).
        </li>
        <li>
          <a href="https://commons.wikimedia.org/wiki/File:WWS_FSRTarpan239Dvandriving.ogg">
            Tarpan diesel
          </a>
          : Work With Sounds / Museum of Municipal Engineering, recorded by
          Monika Widzicka (
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).
        </li>
        <li>
          <a href="https://commons.wikimedia.org/wiki/File:Waves.ogg">
            Lake Ontario shoreline
          </a>
          : Dsw4 (public domain).
        </li>
      </ul>
      <p>
        <a href="/experiments/route/audio/credits.txt">
          Full source and adaptation notes
        </a>
        .
      </p>
    </details>
  );
}
