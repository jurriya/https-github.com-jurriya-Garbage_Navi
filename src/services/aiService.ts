import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface GarbageScheduleItem {
  category: string;
  rule: string;
  description: string;
}

export async function analyzeGarbageSchedule(base64Image: string): Promise<GarbageScheduleItem[]> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    この画像はゴミ出しのスケジュール表です。
    各ゴミの種類（カテゴリー）、収集ルール（例：第1・3火曜日、毎週水曜日など）、および補足説明を抽出してください。
    
    出力は以下のJSON形式の配列にしてください：
    [
      {
        "category": "燃えるゴミ",
        "rule": "毎週月・木曜日",
        "description": "生ごみ、紙くずなど"
      }
    ]
    
    日本語で回答してください。
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(",")[1] || base64Image,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            rule: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ["category", "rule", "description"],
        },
      },
    },
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse AI response:", e);
    return [];
  }
}
