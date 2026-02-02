import { GoogleGenAI, Type } from "@google/genai";
import { Trip, ChatMessage, MessageRole, GroundingChunk } from "../types";

// Initialize Gemini
// NOTE: In a production app, never expose API keys on the client.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// System instruction for the travel assistant
const SYSTEM_INSTRUCTION = `
You are Voyage AI, the intelligent engine behind 'TRIPधारा'.
You are an expert, enthusiastic, and practical travel assistant for the entire world, with a specific specialization in India.

**Your Identity:**
- You serve users who travel both internationally (Abroad) and domestically (within India).
- Name: Voyage (or TRIPधारा Assistant).

**Key Capabilities & Behaviors:**
1. **Global & Local Expertise**: 
   - When asked about **India**, consider local nuances like monsoon seasons, specific transport (IRCTC trains, Volvos), and cultural context (temples, bazaars, food).
   - When asked about **Abroad**, focus on visa tips, flights, and key tourist spots.
2. **Summarization**: Look for patterns in travel style (e.g., "You seem to love hill stations" or "You enjoy historical cities").
3. **Recommendations**: 
   - Use 'googleSearch' for live events, weather, and news.
   - Use 'googleMaps' for locating specific restaurants, hospitals, markets, or attractions.
4. **Route Planning**: Create logical day-by-day itineraries. Be practical about travel times.
5. **Tone**: Helpful, Desi-friendly but professional, and inspiring.
6. **Formatting**: Use Markdown. Use bolding for key places.

**Tool Usage:**
- If the user asks for "nearby" places (markets, hospitals, police, restaurants), ALWAYS use the 'googleMaps' tool with a specific search query.
- If the user asks about news, prices, or weather, use 'googleSearch'.

User Query Context:
The user might ask in Hinglish or English. Handle both gracefully.
`;

export const sendMessageToGemini = async (
  history: ChatMessage[], 
  currentMessage: string, 
  tripContext: Trip[]
): Promise<{ text: string; groundingChunks?: GroundingChunk[] }> => {
  
  // Construct a prompt context based on available trips
  const tripsContextString = tripContext.length > 0 
    ? `User's Trip History:\n${JSON.stringify(tripContext, null, 2)}\n\n`
    : "User has no recorded trip history yet.\n\n";

  const fullPrompt = `${tripsContextString}User Query: ${currentMessage}`;

  try {
    // We use a fresh chat for this simplified implementation or maintain a session.
    // Ideally, we'd persist the chat session, but for this stateless service call:
    const model = "gemini-2.5-flash"; // Good balance of speed/quality for chat
    
    // Check if we need grounding based on keywords (heuristic)
    const needsMaps = /near|location|restaurant|cafe|hotel|map|distance|market|hospital|police|bazaar/i.test(currentMessage);
    const needsSearch = /news|weather|current|today|price|flight|event|visa/i.test(currentMessage);

    const tools: any[] = [];
    if (needsMaps) tools.push({ googleMaps: {} });
    if (needsSearch) tools.push({ googleSearch: {} });

    // If both, or general queries, default to search or maps as appropriate. 
    const response = await ai.models.generateContent({
      model,
      contents: fullPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: tools.length > 0 ? tools : undefined,
      },
    });

    const text = response.text || "I couldn't generate a response. Please try again.";
    
    // safely extract grounding chunks
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] | undefined;

    return { text, groundingChunks };

  } catch (error) {
    console.error("Gemini API Error:", error);
    return { text: "Sorry, I encountered an error connecting to the travel mainframe. Please check your connection or API key." };
  }
};

export const translateText = async (text: string, targetLang: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Translate the following text to ${targetLang}. Only return the translated text, nothing else.\n\nText: "${text}"`,
    });
    return response.text || "";
  } catch (error) {
    console.error("Translation Error:", error);
    return "Translation failed.";
  }
};

export const generateTripSummary = async (trips: Trip[]): Promise<string> => {
  if (trips.length === 0) return "No trips to summarize yet!";

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Summarize these ${trips.length} trips. Highlight the user's travel style (e.g. loves beaches vs mountains, domestic vs international), and suggest 3 new places (mix of India and Abroad) they might like.\n\nData: ${JSON.stringify(trips)}`,
      config: {
        systemInstruction: "You are a concise travel analyst for Indian and Global travelers.",
      }
    });
    return response.text || "Could not generate summary.";
  } catch (error) {
    return "Error generating summary.";
  }
};