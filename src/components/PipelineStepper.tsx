import React from "react";
import { Check } from "lucide-react";

interface PipelineStepperProps {
  currentStep: number;
  maxUnlockedStep: number;
  onSelectStep: (step: number) => void;
}

const STEPS = [
  { num: 1, label: "Title" },
  { num: 2, label: "Outline" },
  { num: 3, label: "Article" },
  { num: 4, label: "SEO & Meta" },
];

export const PipelineStepper: React.FC<PipelineStepperProps> = ({
  currentStep,
  maxUnlockedStep,
  onSelectStep,
}) => {
  return (
    <nav
      aria-label="Article Pipeline Steps"
      className="bg-white rounded-2xl border border-stone-200/90 p-2 grid grid-cols-4 gap-1.5"
    >
      {STEPS.map((step) => {
        const isUnlocked = step.num <= maxUnlockedStep;
        const isCurrent = step.num === currentStep;
        const isCompleted = step.num < currentStep && isUnlocked;

        return (
          <button
            key={step.num}
            type="button"
            disabled={!isUnlocked}
            onClick={() => onSelectStep(step.num)}
            className={`flex items-center justify-center sm:justify-start gap-2.5 px-3 py-2.5 rounded-xl text-xs transition-colors whitespace-nowrap ${
              isCurrent
                ? "bg-indigo-50 text-indigo-900 font-bold border border-indigo-200 cursor-pointer"
                : isCompleted
                ? "bg-stone-50 text-zinc-800 font-semibold hover:bg-stone-100 border border-transparent cursor-pointer"
                : isUnlocked
                ? "bg-white text-zinc-700 font-semibold hover:bg-stone-50 border border-transparent cursor-pointer"
                : "bg-transparent text-zinc-400 font-medium opacity-60 cursor-not-allowed border border-transparent"
            }`}
          >
            <span
              className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 ${
                isCurrent
                  ? "bg-indigo-700 text-white font-bold"
                  : isCompleted
                  ? "bg-emerald-700 text-white"
                  : isUnlocked
                  ? "bg-zinc-800 text-white"
                  : "bg-stone-200 text-zinc-500"
              }`}
            >
              {isCompleted ? <Check className="w-3 h-3 stroke-[2.5]" /> : step.num}
            </span>
            <span className="truncate">{step.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
