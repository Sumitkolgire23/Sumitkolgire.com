"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { NeuralSkeleton } from "./NeuralSkeleton";
import { NeuralSVGFallback } from "./NeuralSVGFallback";
import { getFeatureFlags } from "@/lib/features";

// Lazy-load NeuralScene with SSR disabled to prevent hydration errors
const NeuralScene = dynamic(() => import("./NeuralScene"), {
  ssr: false,
  loading: () => <NeuralSkeleton />,
});

// Lazy-load CanvasNeuralNet with SSR disabled for optimal performance
const CanvasNeuralNet = dynamic(() => import("./CanvasNeuralNet"), {
  ssr: false,
  loading: () => <NeuralSkeleton />,
});

export function NeuralHero3D() {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  const [useThree, setUseThree] = useState<boolean>(true);

  useEffect(() => {
    const checkMobile = () => {
      const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
      const smallScreen = window.innerWidth < 768;
      setIsMobile(coarsePointer || smallScreen);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    
    // Check if R3F Three.js is enabled in feature flags
    setUseThree(getFeatureFlags().threeHero);

    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Display the shimmer skeleton until layout capability is detected
  if (isMobile === null) {
    return <NeuralSkeleton />;
  }

  if (isMobile) {
    return <NeuralSVGFallback />;
  }

  return useThree ? <NeuralScene /> : <CanvasNeuralNet />;
}
