import React from "react";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { T, TRANSITION, scene } from "./theme";
import { Intro, Problem, Street, Needs, Business, Board, Roles, Privacy, Outro } from "./Scenes";

const SCENES: { id: string; name: string; C: React.FC }[] = [
  { id: "intro", name: "Intro", C: Intro },
  { id: "problem", name: "Problem", C: Problem },
  { id: "street", name: "Main Street", C: Street },
  { id: "needs", name: "What Fergie is missing", C: Needs },
  { id: "business", name: "Business pages", C: Business },
  { id: "board", name: "Community board", C: Board },
  { id: "roles", name: "Owners & admins", C: Roles },
  { id: "privacy", name: "Privacy", C: Privacy },
  { id: "outro", name: "Outro", C: Outro },
];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PRESENTATIONS: any[] = [fade(), slide({ direction: "from-right" }), wipe({ direction: "from-left" }), fade(), slide({ direction: "from-bottom" }), wipe({ direction: "from-right" }), slide({ direction: "from-right" }), fade()];

const Music: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const vol = interpolate(frame, [0, 45, durationInFrames - 90, durationInFrames - 1], [0, 0.2, 0.2, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <Audio name="Background music" src={staticFile("music.wav")} volume={vol} />;
};

const Progress: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return <div style={{ position: "absolute", top: 0, left: 0, height: 6, width: `${(frame / durationInFrames) * 100}%`, background: T.yellow, boxShadow: `0 0 16px ${T.yellow}` }} />;
};

export const LitWindowsDemo: React.FC = () => (
  <AbsoluteFill style={{ background: T.black }}>
    <TransitionSeries>
      {SCENES.flatMap(({ id, name, C }, i) => {
        const seq = (
          <TransitionSeries.Sequence key={id} name={name} durationInFrames={scene(id).durationInFrames}>
            <C />
          </TransitionSeries.Sequence>
        );
        return i < SCENES.length - 1
          ? [seq, <TransitionSeries.Transition key={`t${i}`} presentation={PRESENTATIONS[i]} timing={linearTiming({ durationInFrames: TRANSITION })} />]
          : [seq];
      })}
    </TransitionSeries>
    <Music />
    <Progress />
  </AbsoluteFill>
);
