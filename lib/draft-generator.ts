import type { BrickDecision } from "./creative-intelligence";

/**
 * Creates a new producer-facing direction from the new topic and structural
 * decisions only. It never copies source title, hook, transcript, or wording.
 */
export function buildOriginalDraft(topic: string, decisions: Record<string, BrickDecision>) {
  const cleanTopic = topic.trim().replace(/\s+/g, " ") || "the new production idea";
  const held = Object.entries(decisions).filter(([, decision]) => decision === "Hold").map(([brick]) => brick.replaceAll("-", " "));
  const tested = Object.entries(decisions).filter(([, decision]) => decision === "Test").map(([brick]) => brick.replaceAll("-", " "));
  const testPlan = tested.length ? tested.join(", ") : "the opening proof";
  const guardrail = held.length ? `Keep the selected ${held.join(" and ").toLowerCase()} choices as structure, never as copied expression.` : "Make every example, line, and image original to this brief.";

  return {
    hook: `What does ${cleanTopic} look like when the proof arrives before the explanation?`,
    scriptDirection: `Open on an original, concrete problem from ${cleanTopic}. Name the trade-off, show a producer-shot proof moment, then turn that proof into a rule the viewer can use. Test ${testPlan} while changing the source expression completely. ${guardrail}`,
  };
}
