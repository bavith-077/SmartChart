// use server'

/**
 * @fileOverview Generates reply suggestions for the active user based on the analyzed chat.
 *
 * - generateReplySuggestions - A function that handles the reply suggestion generation process.
 * - GenerateReplySuggestionsInput - The input type for the generateReplySuggestions function.
 * - GenerateReplySuggestionsOutput - The return type for the generateReplySuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateReplySuggestionsInputSchema = z.object({
  conversationHistory: z.string().describe('The complete conversation history between the two users.'),
  userMessage: z.string().describe('The latest message sent by the user.'),
  otherUserMessage: z.string().describe('The latest message sent by the other user.'),
});
export type GenerateReplySuggestionsInput = z.infer<typeof GenerateReplySuggestionsInputSchema>;

const GenerateReplySuggestionsOutputSchema = z.object({
  suggestions: z.array(z.string()).describe('An array of suggested replies for the user.'),
});
export type GenerateReplySuggestionsOutput = z.infer<typeof GenerateReplySuggestionsOutputSchema>;

export async function generateReplySuggestions(input: GenerateReplySuggestionsInput): Promise<GenerateReplySuggestionsOutput> {
  return generateReplySuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateReplySuggestionsPrompt',
  input: {schema: GenerateReplySuggestionsInputSchema},
  output: {schema: GenerateReplySuggestionsOutputSchema},
  prompt: `You are an AI assistant designed to provide smart reply suggestions for chat applications.

  Given the conversation history, the user's last message, and the other user's last message, generate 3 relevant and context-aware reply suggestions for the user.
  Consider the tone, intent, and content of the messages when generating suggestions.  Keep responses short and to the point.

  Conversation History:
  {{conversationHistory}}

  User's Last Message:
  {{userMessage}}

  Other User's Last Message:
  {{otherUserMessage}}

  Reply Suggestions:`, 
});

const generateReplySuggestionsFlow = ai.defineFlow(
  {
    name: 'generateReplySuggestionsFlow',
    inputSchema: GenerateReplySuggestionsInputSchema,
    outputSchema: GenerateReplySuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
