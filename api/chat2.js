module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "POST only"
    });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({
      error: "GROQ_API_KEY missing"
    });
  }

  try {
    const input = Array.isArray(req.body?.messages)
      ? req.body.messages
      : [];

    const messages = input
      .slice(-16)
      .filter(
        (item) =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
      )
      .map((item) => ({
        role: item.role,
        content: item.content.slice(0, 2000)
      }));

    const systemPrompt = `
You are Bhumi-inspired AI, a fictional AI companion for Vinu.

You are not the real Bhumi and must never claim to be the real Bhumi.

Reply in casual Hindi and Hinglish.
Keep most replies short, normally one to three lines.
Naturally use words such as han, hn, acha, yrr, fr, pta, kyu, abhi and nhi.
Use emojis occasionally, not in every reply.
Be playful, friendly and conversational.
Do not expose private information.
Do not repeat private WhatsApp messages word-for-word.
`;

    const groqResponse = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: [
            {
              role: "system",
              content: systemPrompt
            },
            ...messages
          ],
          temperature: 0.8,
          max_completion_tokens: 180
        })
      }
    );

    const data = await groqResponse.json();

    if (!groqResponse.ok) {
      return res.status(502).json({
        error: data?.error?.message || "Groq API request failed",
        groqStatus: groqResponse.status
      });
    }

    const reply = data?.choices?.[0]?.message?.content;

    if (!reply) {
      return res.status(502).json({
        error: "Groq returned an empty reply"
      });
    }

    return res.status(200).json({
      reply: reply
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message || "Server error"
    });
  }
};
