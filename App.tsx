
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { generateImage, generateVariations } from './services/geminiService';
import { SparklesIcon, AlertTriangleIcon, RefreshCwIcon, StarIcon, Trash2Icon, GridIcon, DownloadIcon, PaperclipIcon, XIcon, PaintbrushIcon } from './components/Icons';
import { Spinner } from './components/Spinner';

const allExamplePrompts = [
  'A majestic lion wearing a crown, sitting on a throne made of stars, cinematic lighting.',
  'An enchanted forest at night, with glowing mushrooms and fireflies, fantasy art.',
  'A futuristic city with flying cars and towering holographic advertisements, cyberpunk style.',
  'A cozy, cluttered artist\'s studio with sunlight streaming through the window, detailed and realistic.',
  'A surreal desert landscape with melting clocks, in the style of Salvador Dalí.',
  'A photorealistic portrait of an astronaut looking at Earth from the Moon.',
  'A steampunk-inspired submarine exploring a deep-sea trench filled with bioluminescent creatures.',
  'A whimsical scene of animals having a tea party in a meadow, storybook illustration.',
  'A cyberpunk ninja standing on a rainy rooftop overlooking a neon-lit city.',
  'A peaceful Japanese garden with a koi pond and cherry blossoms in full bloom, watercolor style.',
  'An epic fantasy battle between a knight and a dragon on a mountain peak.',
  'A cute, fluffy creature discovering a magical, glowing flower in a dark cave.',
];

const styles = [
  { name: 'Cinematic', description: 'cinematic, dramatic lighting, wide shot' },
  { name: '3D Render', description: '3d render, octane render, high detail' },
  { name: 'Watercolor', description: 'watercolor painting, soft and gentle' },
  { name: 'Cyberpunk', description: 'cyberpunk style, neon lights, futuristic' },
  { name: 'Pixel Art', description: 'pixel art, 16-bit, retro gaming style' },
  { name: 'Vintage', description: 'vintage photograph, grainy, sepia tones' },
  { name: 'Fantasy', description: 'fantasy art, magical, ethereal, enchanting' },
  { name: 'Minimalist', description: 'minimalist, clean lines, simple colors' },
];

const PROMPTS_TO_DISPLAY = 4;
const FAVORITES_KEY = 'imageSparkAi-favorites';

const App: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [displayedPrompts, setDisplayedPrompts] = useState<string[]>([]);
  const [favoritePrompts, setFavoritePrompts] = useState<string[]>([]);
  
  // State for variations
  const [variations, setVariations] = useState<string[]>([]);
  const [isGeneratingVariations, setIsGeneratingVariations] = useState<boolean>(false);
  const [variationError, setVariationError] = useState<string | null>(null);
  const [numVariations, setNumVariations] = useState<number>(2);
  const [originalPromptForVariations, setOriginalPromptForVariations] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
    try {
      const savedFavorites = localStorage.getItem(FAVORITES_KEY);
      if (savedFavorites) {
        setFavoritePrompts(JSON.parse(savedFavorites));
      }
    } catch (error) {
      console.error('Failed to load favorites from localStorage:', error);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoritePrompts));
    } catch (error) {
      console.error('Failed to save favorites to localStorage:', error);
    }
  }, [favoritePrompts]);

  const shufflePrompts = useCallback(() => {
    const shuffled = [...allExamplePrompts].sort(() => 0.5 - Math.random());
    setDisplayedPrompts(shuffled.slice(0, PROMPTS_TO_DISPLAY));
  }, []);

  useEffect(() => {
    shufflePrompts();
  }, [shufflePrompts]);

  const resetVariationState = () => {
    setVariations([]);
    setVariationError(null);
    setIsGeneratingVariations(false);
    setOriginalPromptForVariations(null);
  };

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setImageUrl(null);
    resetVariationState();

    try {
      const generatedImageUrl = await generateImage(prompt, uploadedImage);
      setImageUrl(generatedImageUrl);
      setOriginalPromptForVariations(prompt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [prompt, isLoading, uploadedImage]);
  
  const handleGenerateVariations = useCallback(async () => {
    if (!originalPromptForVariations || !imageUrl || isGeneratingVariations) return;
    
    setIsGeneratingVariations(true);
    setVariationError(null);
    setVariations([]);
    
    try {
      const generatedVariations = await generateVariations(originalPromptForVariations, imageUrl, numVariations);
      setVariations(generatedVariations);
    } catch (err) {
      setVariationError(err instanceof Error ? err.message : 'An unknown error occurred while generating variations.');
    } finally {
      setIsGeneratingVariations(false);
    }
  }, [originalPromptForVariations, imageUrl, numVariations, isGeneratingVariations]);

  const handleVariationClick = (variationUrl: string) => {
    setImageUrl(variationUrl);
    setVariations([]); // Clear old variations
  };

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const handleUsePrompt = (p: string) => {
    setPrompt(p);
  };

  const handleToggleFavorite = () => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) return;

    if (favoritePrompts.includes(trimmedPrompt)) {
      setFavoritePrompts(prev => prev.filter(p => p !== trimmedPrompt));
    } else {
      setFavoritePrompts(prev => [trimmedPrompt, ...prev]);
    }
  };

  const handleRemoveFavorite = (promptToRemove: string) => {
    setFavoritePrompts(prev => prev.filter(p => p !== promptToRemove));
  };
  
  const handleDownload = () => {
    if (!imageUrl) return;
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `image-spark-ai-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleApplyStyle = (styleDescription: string) => {
    setPrompt(prev => {
      if (prev.trim() === '') {
        return styleDescription;
      }
      return `${prev.trim()}, ${styleDescription}`;
    });
  };

  const isCurrentPromptFavorite = favoritePrompts.includes(prompt.trim());

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <header className="w-full max-w-4xl text-center mb-8">
        <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
          Image Spark AI
        </h1>
        <p className="text-slate-400 mt-2">Turn your words into stunning visuals with Gemini.</p>
      </header>

      <main className="w-full max-w-4xl flex-grow flex flex-col items-center">
        <div className="w-full bg-slate-800/50 backdrop-blur-sm rounded-2xl shadow-2xl p-6 border border-slate-700">
          <div className="flex flex-col md:flex-row gap-4">
            <textarea
              value={prompt}
              onChange={handlePromptChange}
              onKeyDown={handleKeyDown}
              placeholder="e.g., A cinematic shot of a raccoon in a library, wearing a monocle..."
              className="flex-grow bg-slate-900 border border-slate-600 rounded-lg p-4 focus:ring-2 focus:ring-pink-500 focus:outline-none transition-all duration-300 resize-none h-24 md:h-auto"
              disabled={isLoading}
              aria-label="Image generation prompt"
            />
            <div className="flex items-center gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                className="hidden"
                accept="image/png, image/jpeg, image/webp"
              />
              <button
                onClick={handleUploadClick}
                disabled={isLoading}
                className="p-3 bg-slate-700/50 rounded-lg text-slate-400 hover:text-pink-400 hover:bg-slate-600/70 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-pink-500"
                aria-label="Upload an image for context"
              >
                <PaperclipIcon className="h-5 w-5" />
              </button>
              <button
                onClick={handleToggleFavorite}
                disabled={isLoading || !prompt.trim()}
                className="p-3 bg-slate-700/50 rounded-lg text-slate-400 hover:text-yellow-400 hover:bg-slate-600/70 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-yellow-500"
                aria-label={isCurrentPromptFavorite ? 'Remove prompt from favorites' : 'Save prompt as favorite'}
              >
                <StarIcon className={`h-5 w-5 transition-colors ${isCurrentPromptFavorite ? 'text-yellow-400 fill-yellow-400' : ''}`} />
              </button>
              <button
                onClick={handleGenerate}
                disabled={isLoading || !prompt.trim()}
                className="flex-grow md:flex-grow-0 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold px-6 py-3 rounded-lg shadow-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-pink-500"
                aria-label="Generate image"
              >
                {isLoading ? (
                  <>
                    <Spinner />
                    Generating...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="h-5 w-5" />
                    Generate
                  </>
                )}
              </button>
            </div>
          </div>
           {uploadedImage && (
            <div className="mt-4 relative self-start">
              <p className="text-xs text-slate-400 mb-2">Your reference image:</p>
              <img src={uploadedImage} alt="Uploaded preview" className="h-20 w-20 rounded-lg object-cover border border-slate-600" />
              <button
                onClick={handleRemoveImage}
                className="absolute -top-2 -right-2 bg-slate-600 text-white rounded-full p-1 hover:bg-red-500 transition-colors"
                aria-label="Remove uploaded image"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div className="w-full max-w-4xl mt-6">
          <div className="flex items-center justify-center gap-2 mb-3">
            <PaintbrushIcon className="h-5 w-5 text-slate-400" />
            <h3 className="text-sm font-semibold text-slate-400">Apply a Style</h3>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {styles.map((style) => (
              <button
                key={style.name}
                onClick={() => handleApplyStyle(style.description)}
                disabled={isLoading}
                className="bg-slate-700/50 text-slate-300 text-xs px-3 py-1.5 rounded-full hover:bg-slate-600/70 hover:text-white transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {style.name}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full max-w-2xl mt-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
             <h3 className="text-sm font-semibold text-slate-400">Need inspiration? Try these:</h3>
             <button onClick={shufflePrompts} className="text-slate-400 hover:text-pink-400 transition-colors p-1 rounded-full hover:bg-slate-700/50" aria-label="Get new suggestions">
                <RefreshCwIcon className="h-4 w-4" />
             </button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {displayedPrompts.map((p, i) => (
              <button
                key={i}
                onClick={() => handleUsePrompt(p)}
                disabled={isLoading}
                className="bg-slate-700/50 text-slate-300 text-xs px-3 py-1.5 rounded-full hover:bg-slate-600/70 hover:text-white transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        
        {favoritePrompts.length > 0 && (
          <div className="w-full max-w-4xl mt-8">
            <h3 className="text-lg font-semibold text-slate-300 mb-4 text-center">Your Favorite Prompts</h3>
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 max-h-60 overflow-y-auto custom-scrollbar">
              <ul className="space-y-3">
                {favoritePrompts.map((favPrompt, index) => (
                  <li key={index} className="flex items-center justify-between gap-3 p-3 bg-slate-700/50 rounded-lg animate-fade-in" style={{animationDelay: `${index * 50}ms`, opacity: 0, animationFillMode: 'forwards'}}>
                    <p className="text-sm text-slate-200 flex-grow cursor-pointer" onClick={() => handleUsePrompt(favPrompt)}>{favPrompt}</p>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button onClick={() => handleUsePrompt(favPrompt)} disabled={isLoading} className="text-xs font-semibold bg-purple-500/20 text-purple-300 px-3 py-1 rounded-md hover:bg-purple-500/40 transition-colors disabled:opacity-50">Use</button>
                      <button onClick={() => handleRemoveFavorite(favPrompt)} disabled={isLoading} className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/20 rounded-md transition-colors disabled:opacity-50" aria-label="Remove favorite">
                        <Trash2Icon className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="w-full mt-8 flex-grow flex flex-col items-center justify-center">
          <div className="w-full max-w-xl aspect-square bg-slate-800/50 rounded-2xl shadow-2xl border border-slate-700 flex items-center justify-center p-4 overflow-hidden">
            {isLoading && (
              <div className="text-center text-slate-400" role="status">
                <Spinner className="h-12 w-12 mx-auto mb-4" />
                <p>Conjuring your vision...</p>
              </div>
            )}
            {error && (
              <div className="text-center text-red-400" role="alert">
                <AlertTriangleIcon className="h-12 w-12 mx-auto mb-4" />
                <p className="font-semibold">Generation Failed</p>
                <p className="text-sm">{error}</p>
              </div>
            )}
            {!isLoading && !error && imageUrl && (
              <img
                src={imageUrl}
                alt="Generated by AI"
                className="object-contain w-full h-full rounded-lg animate-fade-in"
              />
            )}
            {!isLoading && !error && !imageUrl && (
              <div className="text-center text-slate-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto mb-4 opacity-30" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
                <p>Your generated image will appear here.</p>
              </div>
            )}
          </div>

          {imageUrl && !isLoading && (
             <div className="w-full max-w-xl mt-6">
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex flex-wrap items-center justify-center gap-4">
                    <div className="flex items-center gap-2">
                        <label htmlFor="num-variations" className="text-sm font-medium text-slate-300">Variations:</label>
                        <input
                            type="number"
                            id="num-variations"
                            value={numVariations}
                            onChange={(e) => setNumVariations(Math.max(1, Math.min(4, parseInt(e.target.value, 10) || 1)))}
                            min="1"
                            max="4"
                            className="bg-slate-900 border border-slate-600 rounded-md px-3 py-1 w-20 text-center focus:ring-2 focus:ring-pink-500 focus:outline-none"
                            disabled={isGeneratingVariations}
                        />
                    </div>
                    <button
                        onClick={handleGenerateVariations}
                        disabled={isGeneratingVariations}
                        className="flex items-center justify-center gap-2 bg-slate-700 text-white font-semibold px-4 py-2 rounded-lg shadow-sm hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-pink-500"
                    >
                        {isGeneratingVariations ? (
                            <>
                                <Spinner />
                                Generating...
                            </>
                        ) : (
                            <>
                                <GridIcon className="h-5 w-5" />
                                Generate Variations
                            </>
                        )}
                    </button>
                    <button
                        onClick={handleDownload}
                        className="flex items-center justify-center gap-2 bg-sky-600 text-white font-semibold px-4 py-2 rounded-lg shadow-sm hover:bg-sky-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500"
                        aria-label="Download image"
                    >
                        <DownloadIcon className="h-5 w-5" />
                        Download
                    </button>
                </div>

                {variationError && (
                    <div className="mt-4 text-center text-red-400 p-3 bg-red-900/20 border border-red-500/30 rounded-lg" role="alert">
                        <p className="font-semibold">Variation Failed</p>
                        <p className="text-sm">{variationError}</p>
                    </div>
                )}

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {isGeneratingVariations &&
                        Array.from({ length: numVariations }).map((_, index) => (
                            <div key={index} className="aspect-square bg-slate-800/50 rounded-lg flex items-center justify-center border border-slate-700">
                                <Spinner className="h-8 w-8 text-slate-400" />
                            </div>
                        ))
                    }
                    {variations.map((v, index) => (
                        <div key={index} className="group relative aspect-square">
                            <img
                                src={v}
                                alt={`Variation ${index + 1}`}
                                className="w-full h-full object-cover rounded-lg animate-fade-in cursor-pointer transition-transform duration-300 group-hover:scale-105"
                                onClick={() => handleVariationClick(v)}
                            />
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg">
                                <p className="text-white font-semibold">Use Image</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
