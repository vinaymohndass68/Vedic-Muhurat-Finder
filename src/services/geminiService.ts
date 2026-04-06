import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface BirthDetails {
  date: string;
  time: string;
  place: string;
}

export interface MuhuratRequest {
  occasion: string;
  startDate: string;
  endDate: string;
}

export interface MuhuratResult {
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
  tithi: string;
  nakshatra: string;
  yoga: string;
}

export async function getMuhurat(birthDetails: BirthDetails, request: MuhuratRequest): Promise<MuhuratResult[]> {
  const prompt = `
    You are an expert Vedic Astrologer (Jyotish). 
    Calculate the most auspicious Muhurats for the following occasion: "${request.occasion}"
    between ${request.startDate} and ${request.endDate}.
    
    User's Birth Details:
    - Date of Birth: ${birthDetails.date}
    - Time of Birth: ${birthDetails.time}
    - Place of Birth: ${birthDetails.place}
    
    Consider the user's birth details to personalize the Muhurat (e.g., avoiding their Janma Nakshatra if applicable for certain rituals, or finding favorable planetary alignments relative to their birth chart).
    
    Return a list of the 3 best Muhurats within the given date range. 
    For each Muhurat, provide:
    - Date
    - Start Time
    - End Time
    - A detailed reason why this is auspicious. In this reason, EXPLAIN the astrological significance of the specific Tithi, Nakshatra, and Yoga for this occasion. 
    - Crucially, explain how these elements relate to the user's birth details (e.g., 'This Nakshatra is favorable for you because it is the 4th from your Janma Nakshatra' or 'The Yoga aligns well with your birth Rashi').
    - The specific Tithi, Nakshatra, and Yoga for that time.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING },
            startTime: { type: Type.STRING },
            endTime: { type: Type.STRING },
            reason: { type: Type.STRING },
            tithi: { type: Type.STRING },
            nakshatra: { type: Type.STRING },
            yoga: { type: Type.STRING },
          },
          required: ["date", "startTime", "endTime", "reason", "tithi", "nakshatra", "yoga"],
        },
      },
    },
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    return [];
  }
}
