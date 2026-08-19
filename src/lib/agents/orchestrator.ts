import { google } from "@ai-sdk/google";
import { withSupermemory } from "@supermemory/tools/ai-sdk";
import { InferAgentUIMessage, stepCountIs, ToolLoopAgent } from "ai";

import dotenv from "dotenv";
import { uuid } from "zod/v4";
import { empathiserTool } from "./empathiserAgent";
import { extractSignals } from "./signal-extractor";
import { get_clinical_analysis } from "./tools/mental-health-tools";
dotenv.config();

// const openrouter = createOpenRouter({
//   apiKey: process.env.OPENROUTER_API_KEY
// });

// the user profile is used to store the conversation history and other relevant information about the user. This allows the agent to provide more personalized responses based on the user's previous interactions.
// should be unique for each user, e.g., a user ID or username. In this example, we use a fresh ID per session for demonstration purposes, but in a real application, you would want to use a persistent identifier for each user.
const agent = withSupermemory(
  google("gemini-3.5-flash-lite"),
  uuid().toString(),
  {
    addMemory: "always"
  }
);

export const Orchestrator = new ToolLoopAgent({
  model: agent,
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
