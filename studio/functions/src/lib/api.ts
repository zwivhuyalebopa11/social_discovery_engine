export interface ScrapeResponse {
    success: boolean;
    data?: unknown;
    error?: string;
  }
  
  export async function scrapeUrl(url: string): Promise<ScrapeResponse> {
    const response = await fetch(
      "http://127.0.0.1:5001/studio-8963683904-367e9/us-central1/scrapeUrl",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url }),
      }
    );
  
    return response.json();
  }