import { GoogleGenerativeAI } from "@google/generative-ai";

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const { image } = await req.json(); // Expect base64 image from frontend
  const base64Data = image.split(',')[1]; // Strip 'data:image/jpeg;base64,'

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); // Flash for speed; use 'pro' for accuracy

    const prompt = `
      Analyze this image of an egg carton. The carton has 6 rows and 5 columns, labeled from 1-1 (top-left row 1, column 1) to 6-5 (bottom-right row 6, column 5), reading left-to-right, top-to-bottom.
      - First, confirm if the egg carton is clearly visible in the image.
      - If not, respond with JSON: {"detected": false, "filled": []}
      - If yes, list all grid positions (e.g., "3-2") that contain a ping pong ball (round, white object in the slot).
      - Output only valid JSON: {"detected": true, "filled": ["1-1", "2-3", ...]}
      - Do not include any other text.
    `;

    const content = [
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Data,
        },
      },
      {
        text: prompt,
      },
    ];

    const result = await model.generateContent(content);
    const responseText = result.response.text();

    // Assume responseText is JSON; in production, add parsing/error handling
    return new Response(responseText, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: 'Analysis failed' }), { status: 500 });
  }
}