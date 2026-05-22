import { ai } from "@/lib/ai";

export async function POST(req: Request) {
  const { prompt } = await req.json();

  const response = await ai.generate({
    model: "googleai/gemini-2.5-flash",
    prompt,
  });

  return Response.json({
    text: response.text,
  });
}
