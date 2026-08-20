// Vercel サーバーレス関数。APIキーはここでだけ使い、ブラウザには渡さない。
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST のみ受け付けます" });
  }

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY が設定されていません" });
  }

  const { prompt } = req.body || {};
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "prompt がありません" });
  }
  if (prompt.length > 40000) {
    return res.status(413).json({ error: "本文が長すぎます" });
  }

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1200,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || "APIエラー" });
    }

    const text = (data.content || [])
      .map((i) => (i.type === "text" ? i.text : ""))
      .join("\n");
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ error: "Claude に接続できませんでした" });
  }
}
