import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { useMemo } from "react";
export const Test: React.FC = () => {
  const f = useCurrentFrame();
  const tone = useMemo(() => new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), []);
  return (
    <AbsoluteFill style={{ background: "#88aadd" }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 0, 5] }}>
        <ambientLight intensity={0.5} /><directionalLight position={[2, 3, 4]} intensity={2} />
        <mesh rotation={[0.4, f * 0.05, 0]}><boxGeometry args={[1, 1, 1]} /><meshLambertMaterial color="orange" /></mesh>
        <EffectComposer multisampling={4}><primitive object={tone} dispose={null} /></EffectComposer>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
