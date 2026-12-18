import React from "react";
import { Composition } from "remotion";
import { Test } from "./videos/test/Test";
import { Sheet } from "./videos/test/Sheet";
import { ParcelShort, PARCEL_FRAMES } from "./videos/parcel/Short";
import { ScreenshotShort, SHOT_FRAMES } from "./videos/shot/Short";
import { PhoneShort, PHONE_FRAMES } from "./videos/phone/Short";
import { DmShort, DM_FRAMES } from "./videos/dm/Short";
export const Root: React.FC = () => (
  <>
    <Composition id="ParcelShort" component={ParcelShort} durationInFrames={PARCEL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ScreenshotShort" component={ScreenshotShort} durationInFrames={SHOT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PhoneShort" component={PhoneShort} durationInFrames={PHONE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DmShort" component={DmShort} durationInFrames={DM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Test" component={Test} durationInFrames={30} fps={30} width={1080} height={1920} />
    <Composition id="Sheet" component={Sheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
