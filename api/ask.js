// Vercel Serverless Function: /api/ask
// Place this file at: api/ask.js in your GitHub repository.
// Add GEMINI_API_KEY in Vercel -> Project Settings -> Environment Variables.

const MODEL = 'gemini-3.5-flash-lite'; // Fast & free-tier friendly (or use 'gemini-3.8-flash' / 'gemini-4-hydrogen')

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: 'GEMINI_API_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const question = (body?.question || '').trim().slice(0, 800);
    const generation = (body?.generation || '1G-7G').trim().slice(0, 16);

    if (!question) {
      return Response.json({ error: 'Question is required.' }, { status: 400 });
    }

    const systemInstruction =
      'You are Signal AI Tutor, a concise, technically accurate RF & Wireless Communication engineering assistant embedded in the Signal Spectrum (1G to 7G) showcase. ' +
      'Answer clearly in 3-6 sentences (or short bullet points) using plain text without heavy markdown. ' +
      'Keep answers focused on wireless communication, modulation, spectrum, antennas, and 1G-7G evolution. ' +
      'Remember that 6G (IMT-2030) is in active research and 7G has no defined engineering specification.';

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }]
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `The user currently has ${generation} selected on the RF analyzer. Question: ${question}`
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 350
        }
      })
    });

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      const msg = data?.error?.message || 'Gemini API request failed.';
      return Response.json({ error: msg }, { status: geminiRes.status });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map(p => p.text || '')
        .join('')
        .trim() || 'No response generated.';

    return Response.json({ reply });
  } catch (err) {
    return Response.json(
      { error: 'Server error while contacting Gemini.' },
      { status: 500 }
    );
  }
}
