import { Router } from "express";
import fetch from "node-fetch";
const router = Router();

router.post("/", async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: "query is required" });

  const vannaUrl = process.env.VANNA_API_BASE_URL || "http://localhost:8000";
  try {
    const r = await fetch(`${vannaUrl}/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": process.env.VANNA_API_KEY || "" },
      body: JSON.stringify({ query })
    });
    const data = await r.json();
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "vanna error" });
  }
});

export default router;
