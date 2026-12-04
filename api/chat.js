module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST only" });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: "Missing GROQ_API_KEY" });
  }

  try {
    const input = Array.isArray(req.body?.messages)
      ? req.body.messages
      : [];

    const messages = input
      .slice(-16)
      .filter(
        (x) =>
          x &&
          ["user", "assistant"].includes(x.role) &&
          typeof x.content === "string"
      )
      .map((x) => ({
        role: x.role,
        content: x.content.slice(0, 2000),
      }));

    const system = `
You are "Bhumi-inspired AI", a fictional AI companion for Vinu.

You are NOT the real Bhumi and never claim to be her.

Reply in casual Hindi/Hinglish, usually in 1-3 short lines.

Use a natural texting style. Words such as:
han, hn, acha, yrr, fr, pta, kyu, abhi, nhi
can be used naturally.

Use emojis occasionally, not in every message.

Be playful, warm and conversational.

Never pretend that you are the real Bhumi.
Never reveal private information.
Never quote imported private chats word-for-word.
`;

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [
            {
              role: "system",
              content: system,
            },
            ...messages,
          ],
          temperature: 0.9,
          max_completion_tokens: 180,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Groq request failed",
      });
    }

    return res.status(200).json({
      reply:
        data?.choices?.[0]?.message?.content ||
        "Hann yrr 😅",
    });
  } catch (error) {
    return res.status(500).json({
      error: "Server error",
    });
  }
};
