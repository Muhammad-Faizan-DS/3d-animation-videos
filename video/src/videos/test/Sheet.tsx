import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen, bodyFront, bodySide, bikeRider, phoneScreen, BILAL, RIDER, UNCLE, AUNTY, GUY, KARACHI_FOLK, Outfit, FrontOpts } from "../parcel/toon";
const cells: [Outfit, FrontOpts | "side" | "bike" | "phone"][] = [
  [BILAL, { mode: "stand", expr: "smile", facing: 0 }], [BILAL, { mode: "stand", expr: "grin", prop: "phone", facing: 1 }],
  [BILAL, { mode: "stand", expr: "nervous", prop: "cashOut" }], [BILAL, { mode: "stand", expr: "dazed", prop: "parcel" }],
  [BILAL, "side"], [RIDER, { mode: "stand", expr: "neutral", prop: ["knock", 0.5], facing: 1 }],
  [UNCLE, { mode: "stand", expr: "stern", prop: "no", wave: 0.6 }], [AUNTY, { mode: "stand", expr: "smile", prop: "shrug" }],
  [GUY, { mode: "stand", expr: "grin", prop: "thumb" }], [KARACHI_FOLK[1], { mode: "stand", expr: "smile_closed" }],
  [RIDER, "bike"], [BILAL, "phone"],
];
export const Sheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.fillStyle = "#cfe3f2"; g.fillRect(0, 0, 1080, 1920);
    cells.forEach(([o, op], i) => {
      const x = (i % 4) * 270, y = Math.floor(i / 4) * 640;
      g.save(); g.translate(x, y);
      if (op === "bike") { g.scale(0.19, 0.19); g.translate(0, 1200); bikeRider(new Pen(g), o, { parcel: 2, expr: "grin" }); }
      else if (op === "phone") { g.scale(0.4, 0.4); g.translate(30, 80); phoneScreen(new Pen(g), 3); }
      else { g.scale(0.45, 0.6); op === "side" ? bodySide(new Pen(g), o, { mode: "march", phase: 0.2, expr: "smile" }) : bodyFront(new Pen(g), o, op); }
      g.restore();
    });
  }, []);
  return <AbsoluteFill><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
