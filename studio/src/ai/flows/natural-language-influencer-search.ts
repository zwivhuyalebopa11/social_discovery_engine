'use server';
/**
 * @fileOverview A Genkit flow for parsing natural language influencer search queries into a structured format, 
 * specialized for the South African market across all provinces, cities, and villages.
 *
 * - naturalLanguageInfluencerSearch - A function that handles the natural language query parsing process.
 * - NaturalLanguageInfluencerSearchInput - The input type for the naturalLanguageInfluencerSearch function.
 * - NaturalLanguageInfluencerSearchOutput - The return type for the naturalLanguageInfluencerSearch function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const NaturalLanguageInfluencerSearchInputSchema = z.object({
  query: z.string().describe('The natural language search query for influencers.'),
});
export type NaturalLanguageInfluencerSearchInput = z.infer<typeof NaturalLanguageInfluencerSearchInputSchema>;

const NaturalLanguageInfluencerSearchOutputSchema = z.object({
  location: z.string().optional().describe('Geographic location of the influencer (e.g., "Johannesburg", "Giyani", "Mthatha", "Bloemfontein", "Mbombela").'),
  platform: z.string().optional().describe('Social media platform (e.g., "TikTok", "Instagram", "YouTube").'),
  followerRange: z.object({
    min: z.number().int().optional().describe('Minimum number of followers.'),
    max: z.number().int().optional().describe('Maximum number of followers.'),
  }).optional().describe('Follower count range.'),
  niche: z.string().optional().describe('Industry or content niche (e.g., "Finance", "Beauty", "Skincare", "Food", "Agriculture").'),
  pastBrandCollaborations: z.string().optional().describe('Brands or industries the influencer has collaborated with in the past (e.g., "Woolworths", "MTN", "Nedbank", "Checkers").'),
  keywords: z.array(z.string()).optional().describe('General keywords extracted from the query that dont fit into other categories.')
});
export type NaturalLanguageInfluencerSearchOutput = z.infer<typeof NaturalLanguageInfluencerSearchOutputSchema>;

export async function naturalLanguageInfluencerSearch(
  input: NaturalLanguageInfluencerSearchInput
): Promise<NaturalLanguageInfluencerSearchOutput> {
  return naturalLanguageInfluencerSearchFlow(input);
}

const prompt = ai.definePrompt({
  name: 'parseInfluencerSearchQuery',
  input: { schema: NaturalLanguageInfluencerSearchInputSchema },
  output: { schema: NaturalLanguageInfluencerSearchOutputSchema },
  prompt: `You are an expert natural language query parser for influencer marketing, specializing in the South African market.
Your task is to extract structured information from a user's natural language search query about South African influencers.
Extract details regardless of whether the location is a major city, a town, or a village across any of the 9 provinces.

Parse the following query and return the extracted details in JSON format according to the output schema.
If a piece of information is not explicitly mentioned, omit that field from the output.

Examples:
Query: "Finance influencer in Johannesburg"
Output: { "location": "Johannesburg", "niche": "Finance" }

Query: "TikTok creators in Giyani or Limpopo"
Output: { "location": "Giyani, Limpopo", "platform": "TikTok" }

Query: "Lifestyle creators in Mthatha with 10k–100k followers"
Output: { "location": "Mthatha", "niche": "Lifestyle", "followerRange": { "min": 10000, "max": 100000 } }

Query: "Creators who worked with Woolworths or MTN"
Output: { "pastBrandCollaborations": "Woolworths or MTN" }

Query: "South African influencers with over 50k followers for agriculture in Free State"
Output: { "location": "Free State", "followerRange": { "min": 50000 }, "niche": "agriculture" }

Query: {{{query}}}`,
});

const naturalLanguageInfluencerSearchFlow = ai.defineFlow(
  {
    name: 'naturalLanguageInfluencerSearchFlow',
    inputSchema: NaturalLanguageInfluencerSearchInputSchema,
    outputSchema: NaturalLanguageInfluencerSearchOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Failed to parse the influencer search query.');
    }
    return output;
  }
);
