'use server';
/**
 * @fileOverview This file implements a Genkit flow that suggests campaign parameters
 * (pricing in ZAR and engagement benchmarks) based on a past campaign post.
 *
 * - aiSuggestedCampaignParameters - A function that handles the suggestion process.
 * - AiSuggestedCampaignParametersInput - The input type for the aiSuggestedCampaignParameters function.
 * - AiSuggestedCampaignParametersOutput - The return type for the aiSuggestedCampaignParameters function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AiSuggestedCampaignParametersInputSchema = z.object({
  platform: z.string().describe('The social media platform of the past campaign post (e.g., TikTok, Instagram, YouTube).'),
  contentType: z.string().describe('The type of content (e.g., video, image, story).'),
  caption: z.string().describe('The caption of the past campaign post.'),
  brand: z.string().describe('The brand associated with the past campaign post.'),
  engagementMetrics: z.object({
    views: z.number().describe('The number of views the past campaign post received.'),
    likes: z.number().describe('The number of likes the past campaign post received.'),
    comments: z.number().describe('The number of comments the past campaign post received.'),
    engagementRate: z.number().describe('The engagement rate of the past campaign post (as a percentage, e.g., 5.2 for 5.2%).'),
  }).describe('Engagement metrics for the past campaign post.'),
}).describe('Input for suggesting campaign parameters based on a past campaign post.');

export type AiSuggestedCampaignParametersInput = z.infer<typeof AiSuggestedCampaignParametersInputSchema>;

const AiSuggestedCampaignParametersOutputSchema = z.object({
  suggestedPricing: z.string().describe('The suggested pricing range for a similar new campaign in South African Rand (e.g., "R5,000 - R15,000").'),
  estimatedEngagementBenchmarks: z.string().describe('Estimated engagement benchmarks for a similar new campaign (e.g., "Expect 50k-100k views, 5k-10k likes, 200-500 comments, and an engagement rate of 5-10%").'),
}).describe('Output containing suggested campaign parameters.');

export type AiSuggestedCampaignParametersOutput = z.infer<typeof AiSuggestedCampaignParametersOutputSchema>;

export async function aiSuggestedCampaignParameters(input: AiSuggestedCampaignParametersInput): Promise<AiSuggestedCampaignParametersOutput> {
  return aiSuggestedCampaignParametersFlow(input);
}

const aiSuggestedCampaignParametersPrompt = ai.definePrompt({
  name: 'aiSuggestedCampaignParametersPrompt',
  input: { schema: AiSuggestedCampaignParametersInputSchema },
  output: { schema: AiSuggestedCampaignParametersOutputSchema },
  prompt: `You are an expert influencer marketing strategist specialized in the South African market. Your task is to analyze a past campaign post's performance and provide data-driven recommendations for a new, similar campaign.

Analyze the following past campaign post details:

Platform: {{{platform}}}
Content Type: {{{contentType}}}
Brand: {{{brand}}}
Caption: """{{{caption}}}"""

Engagement Metrics:
  - Views: {{{engagementMetrics.views}}}
  - Likes: {{{engagementMetrics.likes}}}
  - Comments: {{{engagementMetrics.comments}}}
  - Engagement Rate: {{{engagementMetrics.engagementRate}}}%

Based on this information, provide a suggested pricing range in South African Rand (R / ZAR) for a similar new campaign and estimated engagement benchmarks. Consider South African market rates and local engagement trends. Ensure your response adheres strictly to the specified JSON output schema.
`,
});

const aiSuggestedCampaignParametersFlow = ai.defineFlow(
  {
    name: 'aiSuggestedCampaignParametersFlow',
    inputSchema: AiSuggestedCampaignParametersInputSchema,
    outputSchema: AiSuggestedCampaignParametersOutputSchema,
  },
  async (input) => {
    const { output } = await aiSuggestedCampaignParametersPrompt(input);
    if (!output) {
      throw new Error('Failed to generate campaign parameters.');
    }
    return output;
  }
);
