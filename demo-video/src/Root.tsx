import { Composition } from "remotion";
import { LitWindowsDemo } from "./Video";
import { FPS, totalFrames } from "./theme";

export const RemotionRoot = () => (
  <Composition
    id="LitWindowsDemo"
    component={LitWindowsDemo}
    durationInFrames={totalFrames}
    fps={FPS}
    width={1920}
    height={1080}
  />
);
