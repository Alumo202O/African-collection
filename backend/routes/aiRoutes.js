const express = require("express");
const OpenAI = require("openai");
const Product = require("../models/Product");

const router = express.Router();

const apiKey = process.env.API_KEY || process.env.OPENAI_API_KEY;
const openai = apiKey
  ? new OpenAI({ apiKey })
  : null;

router.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Please enter a question."
      });
    }

    if (message.trim().length > 2000) {
      return res.status(400).json({
        message: "Please keep your question under 2000 characters."
      });
    }

    if (!openai) {
      return res.status(503).json({
        message: "The AI assistant is not configured. Please set API_KEY."
      });
    }

    const products = await Product.find({ status: "active" })
      .sort({ createdAt: -1 })
      .limit(40)
      .select("name title description price stock category vendorName")
      .lean();

    const catalog = products.map((product) => ({
      name: product.title || product.name,
      category: product.category,
      priceKes: product.price,
      stock: product.stock,
      description: product.description,
      vendor: product.vendorName,
    }));

    const recentHistory = Array.isArray(history)
      ? history
        .filter((item) =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
        )
        .slice(-10)
        .map((item) => ({
          role: item.role,
          content: item.content.slice(0, 2000),
        }))
      : [];

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      instructions:
        "You are the African Collection shopping assistant. " +
        "Help customers with shopping questions. " +
        "Use only the provided catalog for product names, prices, stock and availability. " +
        "Do not invent order information or payment status. " +
        "Keep answers concise and useful.",
      input: [
        {
          role: "system",
          content: `Available active catalog: ${JSON.stringify(catalog)}`
        },
        ...recentHistory,
        { role: "user", content: message.trim() }
      ]
    });

    res.json({ reply: response.output_text || "I could not generate a response." });

  } catch (error) {
    console.error("AI Error:", error);

    if (
      error.status === 429 &&
      ["credit_balance_exhausted", "insufficient_quota"].includes(error.code)
    ) {
      return res.status(503).json({
        message: "The AI assistant is out of API credits. Add credits to the OpenAI account or configure a funded API key."
      });
    }

    if (error.status === 401 || error.code === "invalid_api_key") {
      return res.status(503).json({
        message: "The AI assistant is not configured correctly. Check the OpenAI API key."
      });
    }

    if (error.status === 429) {
      return res.status(503).json({
        message: "The AI assistant is busy. Please try again shortly."
      });
    }

    res.status(500).json({
      message: "AI assistant is temporarily unavailable."
    });
  }
});

module.exports = router;