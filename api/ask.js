const { answerQuestion, isIgnoredPrompt } = require("../server");

function sendError(res, error) {
  console.error(`[Mission AI] ${error.message}`);
  console.error(`[Mission AI] error.fix: ${error.fix || "No fix was provided."}`);
  return res.status(error.status || 500).json({ error: { message: error.message } });
}

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(204).end();
  }
  if (req.method !== "POST") return res.status(405).json({ error: { message: "Method not allowed." } });

  try {
    let input = req.body || {};
    if (typeof input === "string") input = JSON.parse(input || "{}");
    const question = typeof input.question === "string" ? input.question.trim() : "";
    if (!question) {
      const error = new Error("Ask a space question first.");
      error.fix = "Send a non-empty question.";
      error.status = 400;
      throw error;
    }
    if (question.length > 600) {
      const error = new Error("That question is too long.");
      error.fix = "Keep the question under 600 characters.";
      error.status = 413;
      throw error;
    }
    if (isIgnoredPrompt(question)) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json({ ignored: true });
    }
    const answer = await answerQuestion(question);
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ answer });
  } catch (error) {
    return sendError(res, error);
  }
};
