import { GoogleGenAI } from "@google/genai";

async function callGenerateContent(prompt: string, imageBase64WithPrefix?: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const parts: any[] = [{ text: prompt }];

  if (imageBase64WithPrefix) {
    const [prefix, base64Data] = imageBase64WithPrefix.split(',');
    if (!base64Data) {
        throw new Error("Invalid base64 image string provided.");
    }
    const mimeType = prefix.match(/:(.*?);/)?.[1] || 'image/png';

    parts.unshift({
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: parts,
    },
  });

  // Check for explicit blocking from prompt feedback
  if (response?.promptFeedback?.blockReason) {
    const reason = response.promptFeedback.blockReason;
    const message = response.promptFeedback.blockReasonMessage ? ` Message: ${response.promptFeedback.blockReasonMessage}` : '';
    throw new Error(`Request was blocked. Reason: ${reason}.${message} Please adjust your prompt or image.`);
  }
  
  const candidate = response?.candidates?.[0];

  // If there's no candidate or the candidate has no content, the generation failed.
  if (!candidate || !candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
    // Check for a finish reason on the candidate, which might exist even if content is empty.
    if (candidate?.finishReason && candidate.finishReason !== 'STOP') {
      throw new Error(`Generation failed. The model stopped for reason: ${candidate.finishReason}.`);
    }
    // If we're here, the response is empty for an unknown reason.
    console.error("Unexpected API Response:", JSON.stringify(response, null, 2));
    throw new Error("The model did not return any content. This could be due to safety filters or an internal error.");
  }

  // We have a candidate with parts, now find the image data.
  for (const part of candidate.content.parts) {
    if (part.inlineData) {
      const base64EncodeString: string = part.inlineData.data;
      return `data:image/png;base64,${base64EncodeString}`;
    }
  }
  
  // If we loop through all parts and find no image, the model might have returned text instead.
  const textPart = candidate.content.parts.find(p => p.text);
  if (textPart && textPart.text) {
    throw new Error(`The model returned text instead of an image: "${textPart.text}"`);
  }

  // Final fallback if the response structure is unexpected.
  throw new Error("No image data found in the API response, even though a candidate was returned.");
}


export async function generateImage(prompt: string, imageBase64?: string | null): Promise<string> {
  if (!process.env.API_KEY) {
    throw new Error("API key is not configured. Please set the API_KEY environment variable.");
  }
  
  try {
    return await callGenerateContent(prompt, imageBase64 || undefined);
  } catch (error) {
    console.error("Error generating image:", error);
    if (error instanceof Error && error.message.includes('API key not valid')) {
       throw new Error("The provided API key is not valid. Please check your configuration.");
    }
    throw error;
  }
}


export async function generateVariations(prompt: string, imageBase64: string, count: number): Promise<string[]> {
  if (!process.env.API_KEY) {
    throw new Error("API key is not configured. Please set the API_KEY environment variable.");
  }

  try {
    const variationPromises: Promise<string>[] = [];
    for (let i = 0; i < count; i++) {
        variationPromises.push(callGenerateContent(prompt, imageBase64));
    }
    
    const results = await Promise.allSettled(variationPromises);
    
    const successfulVariations = results
      .filter((result): result is PromiseFulfilledResult<string> => result.status === 'fulfilled')
      .map(result => result.value);

    // If no variations were successful but some were attempted
    if (successfulVariations.length === 0 && results.length > 0) {
        // Find the first rejected promise to extract a reason
        const firstRejected = results.find(r => r.status === 'rejected') as PromiseRejectedResult | undefined;
        let errorMessage = "All variation attempts failed.";
        if (firstRejected) {
            const reason = firstRejected.reason instanceof Error ? firstRejected.reason.message : String(firstRejected.reason);
            // Provide a more user-friendly message for common, unhelpful errors
            if (reason.includes('IMAGE_OTHER')) {
                errorMessage = "Could not generate variations. The model was unable to process the input image for this task.";
            } else {
                errorMessage = `Failed to generate variations. Reason: ${reason}`;
            }
        }
        throw new Error(errorMessage);
    }

    return successfulVariations;

  } catch (error) {
    console.error("Error generating variations:", error);
    if (error instanceof Error && error.message.includes('API key not valid')) {
       throw new Error("The provided API key is not valid. Please check your configuration.");
    }
    throw error;
  }
}