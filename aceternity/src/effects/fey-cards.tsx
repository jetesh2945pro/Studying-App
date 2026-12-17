/* Original Aceternity UI Labs component. Source: https://ui.aceternity.com/registry/fey-cards.json. Adapted for Fieldnote. */
"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import { motion, type Variants } from "motion/react";

const CARD_SPACING = 32;

type HeroCard = {
  activeSrc: string;
  left: string;
  showIdleSwap?: boolean;
  className?: string;
};

const HERO_CARDS: HeroCard[] = [
  {
    activeSrc: "/fieldnote-motion/fey-1.svg",
    left: "left-[32px]",
  },
  {
    activeSrc: "/fieldnote-motion/fey-2.svg",
    left: "left-[64px]",
  },
  {
    activeSrc: "/fieldnote-motion/fey-3.svg",
    left: "left-[96px]",
  },
  {
    activeSrc: "/fieldnote-motion/fey-4.svg",
    left: "left-[128px]",
  },
  {
    activeSrc: "/fieldnote-motion/fey-5.svg",
    left: "left-[160px]",
    showIdleSwap: false,
    className: "transition-opacity duration-300",
  },
];

type SpringConfig = {
  type: "spring";
  bounce?: number;
  visualDuration?: number;
  stiffness?: number;
  damping?: number;
  mass?: number;
};

const defaultSpring: SpringConfig = {
  type: "spring",
  visualDuration: 0.5,
  bounce: 0.2,
};

export interface FeyCardsProps {
  spring?: SpringConfig;
  shiftDistance?: number;
  swapDuration?: number;
  entranceStagger?: number;
}

export const controls = {
  spring: defaultSpring,
  shiftDistance: [60, 0, 200, 5],
  swapDuration: [0.5, 0, 2, 0.05],
  entranceStagger: [0.1, 0, 0.5, 0.01],
};

export const FeyCards = ({
  spring = defaultSpring,
  shiftDistance = 60,
  swapDuration = 0.5,
  entranceStagger = 0.2,
}: FeyCardsProps = {}) => {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const activeIndex = previewIndex ?? chosenIndex;
  const isHovered = activeIndex !== null;
  const swapStyle = { transitionDuration: `${swapDuration}s` };

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: entranceStagger,
        staggerDirection: -1,
      },
    },
  };

  const cardVariants: Variants = {
    hidden: (offset: number) => ({ x: offset }),
    visible: { x: 0, transition: spring },
  };

  return (
    <div className="relative flex min-h-[23rem] w-full items-center justify-center bg-black">
      <div>
        <motion.h1
          key="solid"
          initial={{ opacity: 0 }}
          animate={{
            opacity: isHovered ? 1 : 0,
          }}
          className={cn(
            "absolute top-1/2 left-1/2 z-50 mx-auto w-fit -translate-x-1/2 -translate-y-1/2 text-center text-xl font-bold tracking-tight whitespace-nowrap md:text-5xl",
            "bg-clip-text py-4 text-transparent transition-all duration-500",
            "bg-[linear-gradient(to_right,white_0%,rgba(255,255,255,0)_30%,rgba(255,255,255,0)_60%,rgba(255,255,255,0.2)_80%,white_100%)]",
          )}
        >
          One idea. Five ways to study.
        </motion.h1>
        <motion.h1
          key="gradient"
          initial={{ opacity: 0 }}
          animate={{
            opacity: isHovered ? 0 : 1,
          }}
          className={cn(
            "absolute top-1/2 left-1/2 z-50 mx-auto w-fit -translate-x-1/2 -translate-y-1/2 text-center text-xl font-bold tracking-tight whitespace-nowrap md:text-5xl",
            "bg-clip-text py-4 text-transparent transition-all duration-500",
            "bg-[linear-gradient(to_right,white,white)]",
          )}
        >
          One idea. Five ways to study.
        </motion.h1>
        <motion.div
          className="relative flex h-[21rem] w-[min(91vw,24rem)] mask-b-from-10%"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <img
            src="/fieldnote-motion/fey-main.svg"
            alt=""
            width={1000}
            height={1000}
            className="absolute inset-y-0 left-0 h-[21rem] w-32 object-contain"
          />

          {HERO_CARDS.map((card, index) => {
            const shouldShift = activeIndex !== null && index > activeIndex;
            const isActive = activeIndex === index;
            const entranceOffset = -index * CARD_SPACING;
            return (
              <motion.button type="button" aria-label={["Notebook","Practice","Whiteboard","Focus","Today"][index]} aria-pressed={chosenIndex === index}
                key={card.activeSrc}
                className={`group absolute -bottom-2 ${card.left} z-20 h-[21rem] w-32 cursor-pointer ${card.className ?? ""}`}
                variants={cardVariants}
                custom={entranceOffset}
                onFocus={() => setPreviewIndex(index)}
                onBlur={() => setPreviewIndex(null)}
                onMouseEnter={() => setPreviewIndex(index)}
                onMouseLeave={() => setPreviewIndex(null)}
                onClick={() => {
                  setPreviewIndex(null);
                  setChosenIndex((current) => current === index ? null : index);
                }}
              >
                <motion.div
                  className="relative h-full w-full"
                  animate={{ x: shouldShift ? shiftDistance : 0 }}
                  transition={spring}
                >
                  {card.showIdleSwap !== false ? (
                    <>
                      <img
                        src={card.activeSrc}
                        alt=""
                        width={1000}
                        height={1000}
                        style={swapStyle}
                        className={cn(
                          "absolute inset-0 aspect-9/16 h-full w-full object-contain opacity-0 transition-opacity group-hover:opacity-100",
                          isActive && "opacity-100",
                        )}
                      />
                      <img
                        src="/fieldnote-motion/fey-idle.svg"
                        alt=""
                        width={1000}
                        height={1000}
                        style={swapStyle}
                        className={cn(
                          "absolute inset-0 aspect-9/16 h-full w-full object-contain opacity-100 transition-opacity group-hover:opacity-0",
                          isActive && "opacity-0",
                        )}
                      />
                      <div className="absolute top-8 left-2 z-50 h-full w-4 bg-black blur-md" />
                    </>
                  ) : (
                    <img
                      src={card.activeSrc}
                      alt=""
                      width={1000}
                      height={1000}
                      style={swapStyle}
                      className="absolute inset-0 aspect-9/16 h-full w-full object-contain transition-opacity"
                    />
                  )}
                </motion.div>
              </motion.button>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
};

export default FeyCards;
