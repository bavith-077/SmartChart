'use server';

/**
 * @fileOverview Analyzes the context of a chat conversation using the Gemini API.
 *
 * - analyzeChatContext - A function that analyzes the chat context.
 * - AnalyzeChatContextInput - The input type for the analyzeChatContext function.
 * - AnalyzeChatContextOutput - The return type for the analyzeChatContext function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeChatContextInputSchema = z.object({
  conversationHistory: z
    .string()
    .describe('The complete history of the chat conversation.'),
});

export type AnalyzeChatContextInput = z.infer<typeof AnalyzeChatContextInputSchema>;

const AnalyzeChatContextOutputSchema = z.object({
  context: z.string().describe('A summary of the current chat context.'),
  emotion: z.string().describe('The predominant emotion expressed in the chat.'),
  replyOpportunities: z
    .string()
    .describe('Potential opportunities for the user to reply.'),
});

export type AnalyzeChatContextOutput = z.infer<typeof AnalyzeChatContextOutputSchema>;

export async function analyzeChatContext(
  input: AnalyzeChatContextInput
): Promise<AnalyzeChatContextOutput> {
  return analyzeChatContextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeChatContextPrompt',
  input: {schema: AnalyzeChatContextInputSchema},
  output: {schema: AnalyzeChatContextOutputSchema},
  prompt: `You are an AI assistant specializing in analyzing chat conversations.

  Given the following conversation history, identify the current context, the predominant emotion expressed, and potential opportunities for the user to reply.

  Conversation History:
  {{conversationHistory}}

  Context:
  {{context}}

  Emotion:
  {{emotion}}

  Reply Opportunities:
  {{replyOpportunities}}`,
});

const analyzeChatContextFlow = ai.defineFlow(
  {
    name: 'analyzeChatContextFlow',
    inputSchema: AnalyzeChatContextInputSchema,
    outputSchema: AnalyzeChatContextOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
