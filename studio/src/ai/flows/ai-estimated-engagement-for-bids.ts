'use server';
/**
 * @fileOverview This file provides an AI flow for estimating the engagement range of a creator's bid,
 * particularly when referencing a past campaign. It helps marketers assess potential performance.
 *
 * - estimatedEngagementForBids - A function that handles the engagement estimation process.
 * - EstimatedEngagementForBidsInput - The input type for the estimatedEngagementForBids function.
 * - EstimatedEngagementForBidsOutput - The return type for the estimatedEngagementForBids function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const EstimatedEngagementForBidsInputSchema = z.object({
  creatorProfileSummary: z.string().describe(
    'A summary of the creator\'s profile, including their niche, current follower count, primary platform, and location. Example: "Fashion creator based in Johannesburg with 50k followers on Instagram, specializing in sustainable style."'
  ),
  referencedCampaignSummary: z.string().describe(
    'A summary of the past campaign being referenced for the bid, including the platform, type of content, brand involved, and key past engagement metrics (views, likes, comments, engagement rate). Example: "An Instagram reel for a local brand featuring a product review, achieving 100k views, 5k likes, 200 comments, and a 5% engagement rate."'
  ),
  newCampaignContext: z.string().describe(
    'A brief description of the new campaign for which the bid is being made, including its objective, content requirements, and target audience. Example: "New campaign for a local clothing brand, focusing on brand awareness with a series of Instagram stories targeting Gen Z."'
  ),
});
export type EstimatedEngagementForBidsInput = z.infer<typeof EstimatedEngagementForBidsInputSchema>;

const EstimatedEngagementForBidsOutputSchema = z.object({
  estimatedEngagement: z.object({
    minLikes: z.number().int().optional().describe('Estimated minimum number of likes.'),
    maxLikes: z.number().int().optional().describe('Estimated maximum number of likes.'),
    minComments: z.number().int().optional().describe('Estimated minimum number of comments.'),
    maxComments: z.number().int().optional().describe('Estimated maximum number of comments.'),
    minViews: z.number().int().optional().describe('Estimated minimum number of views (applicable for video content).'),
    maxViews: z.number().int().optional().describe('Estimated maximum number of views (applicable for video content).'),
    estimatedEngagementRate: z.number().optional().describe('Estimated engagement rate as a decimal (e.g., 0.05 for 5%).'),
  }).describe('The estimated engagement metrics for the new campaign.'),
  confidenceScore: z.number().min(0).max(100).describe('A confidence score (0-100) for the estimation.'),
  rationale: z.string().describe('A brief explanation of the factors influencing the engagement estimate.'),
});
export type EstimatedEngagementForBidsOutput = z.infer<typeof EstimatedEngagementForBidsOutputSchema>;

export async function estimatedEngagementForBids(input: EstimatedEngagementForBidsInput): Promise<EstimatedEngagementForBidsOutput> {
  return estimatedEngagementForBidsFlow(input);
}

const engagementEstimationPrompt = ai.definePrompt({
  name: 'engagementEstimationPrompt',
  input: { schema: EstimatedEngagementForBidsInputSchema },
  output: { schema: EstimatedEngagementForBidsOutputSchema },
  prompt: `You are an expert influencer marketing analytics specialist. Your task is to estimate the potential engagement for a new campaign bid, given details about a creator and their past campaign performance.

Analyze the provided creator profile summary, the performance of the referenced past campaign, and the context of the new campaign to provide a realistic estimation of future engagement.

Creator Profile: {{{creatorProfileSummary}}}
Referenced Past Campaign: {{{referencedCampaignSummary}}}
New Campaign Context: {{{newCampaignContext}}}

Based on this information, provide an estimated engagement range (likes, comments, and views if applicable), an overall engagement rate, a confidence score (0-100) for your estimate, and a brief rationale.`,
});

const estimatedEngagementForBidsFlow = ai.defineFlow(
  {
    name: 'estimatedEngagementForBidsFlow',
    inputSchema: EstimatedEngagementForBidsInputSchema,
    outputSchema: EstimatedEngagementForBidsOutputSchema,
  },
  async (input) => {
    const { output } = await engagementEstimationPrompt(input);
    if (!output) {
      throw new Error('Failed to get engagement estimation from the AI model.');
    }
    return output;
  }
);
