import { google } from "@ai-sdk/google";
import { InferAgentUIMessage, stepCountIs, ToolLoopAgent } from "ai";

import { empathiserTool } from "./empathiserAgent";
import { extractSignals } from "./signal-extractor";
import { get_clinical_analysis } from "./tools/mental-health-tools";

export const Orchestrator = new ToolLoopAgent({
  model: google("gemini-3.5-flash-lite"),
  // instructions: RULES + "\n\n" + CONVERSATION_SKILLS,
  instructions:
    "You are an educational AI demonstration tool. Your purpose is to describe anatomical structures found in medical imagery for computer-vision evaluation. Never provide medical advice, diagnoses, or treatment timelines. If asked for a diagnosis, state that you are a vision model demonstration.",
  tools: {
    extractSignals,
    get_clinical_analysis,
    empathiserTool
  },
  // toolChoice: {
  //   type: "tool",
  //   toolName: "extractSignals"
  // },
  onStepFinish: async ({ stepNumber, usage, finishReason, toolCalls }) => {
    console.log(`Step ${stepNumber} completed:`, {
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      finishReason,
      toolsUsed: toolCalls?.map((tc) => tc.toolName)
    });
  },
  stopWhen: stepCountIs(10)
});

export type MyAgentUIMessage = InferAgentUIMessage<typeof Orchestrator>;
