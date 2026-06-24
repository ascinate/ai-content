import React, { useState, useEffect } from 'react';
import { 
  Terminal, 
  Settings, 
  Copy, 
  Check, 
  Code, 
  Sparkles, 
  Database, 
  FileCode, 
  Layers, 
  AlertCircle,
  Eye,
  Loader2,
  Cpu
} from 'lucide-react';

function App() {
  const [provider, setProvider] = useState(() => localStorage.getItem('api_provider') || 'openai');
  
  const [openAiKey, setOpenAiKey] = useState(() => localStorage.getItem('openai_api_key') || '');
  const [openAiModel, setOpenAiModel] = useState(() => localStorage.getItem('openai_model') || 'gpt-4o-mini');
  
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [geminiModel, setGeminiModel] = useState(() => localStorage.getItem('gemini_model') || 'gemini-1.5-flash');

  const [prompt, setPrompt] = useState('Create a Laravel CRUD for Products');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSettings, setShowSettings] = useState(() => {
    const key = localStorage.getItem('api_provider') === 'gemini' 
      ? localStorage.getItem('gemini_api_key') 
      : localStorage.getItem('openai_api_key');
    return !key;
  });
  
  // Generated code state
  const [generatedCode, setGeneratedCode] = useState(() => {
    const saved = localStorage.getItem('generated_crud_code');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('controller'); // 'controller', 'model', 'migration', 'blade'
  const [copiedTab, setCopiedTab] = useState(null);

  useEffect(() => {
    localStorage.setItem('api_provider', provider);
  }, [provider]);

  useEffect(() => {
    localStorage.setItem('openai_model', openAiModel);
  }, [openAiModel]);

  useEffect(() => {
    localStorage.setItem('gemini_model', geminiModel);
  }, [geminiModel]);

  const handleSaveSettings = (settings) => {
    localStorage.setItem('api_provider', settings.provider);
    localStorage.setItem('openai_api_key', settings.openAiKey);
    localStorage.setItem('gemini_api_key', settings.geminiKey);
    
    setProvider(settings.provider);
    setOpenAiKey(settings.openAiKey);
    setGeminiKey(settings.geminiKey);
    
    setShowSettings(false);
  };

  const handleCopy = async (tabName, codeText) => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopiedTab(tabName);
      setTimeout(() => setCopiedTab(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const generateWithOpenAI = async () => {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openAiKey}`
      },
      body: JSON.stringify({
        model: openAiModel,
        messages: [
          {
            role: 'system',
            content: `You are an expert Laravel developer. Generate the Controller, Model, Migration, and Blade view code for the user's CRUD request.
Return ONLY a valid JSON object matching the following structure. Do not wrap the response in markdown code blocks like \`\`\`json ... \`\`\`.

{
  "controller": "// PHP Controller Code here",
  "model": "// PHP Model Code here",
  "migration": "// PHP Migration Code here",
  "blade": "<!-- Blade HTML Code here -->"
}`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.2
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  };

  const generateWithGemini = async () => {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `You are an expert Laravel developer. Generate the Controller, Model, Migration, and Blade view code for the user's CRUD request: "${prompt}".
                  
Return ONLY a valid JSON object matching the following structure.

{
  "controller": "// PHP Controller Code here",
  "model": "// PHP Model Code here",
  "migration": "// PHP Migration Code here",
  "blade": "<!-- Blade HTML Code here -->"
}`
                }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData[0]?.error?.message || errorData.error?.message || `Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text.trim();
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    
    if (provider === 'openai' && !openAiKey) {
      setError('Please set your OpenAI API key in Settings.');
      setShowSettings(true);
      return;
    }
    
    if (provider === 'gemini' && !geminiKey) {
      setError('Please set your Gemini API key in Settings.');
      setShowSettings(true);
      return;
    }
    
    setIsLoading(true);
    setError('');

    try {
      let content = '';
      if (provider === 'openai') {
        content = await generateWithOpenAI();
      } else {
        content = await generateWithGemini();
      }
      
      // Clean up markdown wrapper if model returns it anyway
      if (content.startsWith('```json')) {
        content = content.replace(/^```json/, '').replace(/```$/, '').trim();
      } else if (content.startsWith('```')) {
        content = content.replace(/^```/, '').replace(/```$/, '').trim();
      }

      const parsedCode = JSON.parse(content);
      setGeneratedCode(parsedCode);
      localStorage.setItem('generated_crud_code', JSON.stringify(parsedCode));
    } catch (err) {
      console.error(err);
      setError(err.message || 'An error occurred during generation.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div className="glow-spot" style={{ top: '-10%', left: '30%' }}></div>
      <div className="glow-spot" style={{ bottom: '10%', right: '10%', background: 'radial-gradient(circle, rgba(168, 85, 247, 0.12) 0%, rgba(168, 85, 247, 0) 70%)' }}></div>

      {/* Header */}
      <header style={{
        padding: '24px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        background: 'rgba(6, 9, 19, 0.4)',
        backdropFilter: 'blur(10px)',
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
            padding: '10px',
            borderRadius: '12px',
            boxShadow: '0 0 20px rgba(99, 102, 241, 0.3)'
          }}>
            <Sparkles size={24} style={{ color: 'white' }} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, background: 'linear-gradient(to right, #ffffff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Laravel AI CRUD Generator
            </h1>
            <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>v1.1.0</span>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(255, 255, 255, 0.03)',
            padding: '6px 14px',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.06)',
            fontSize: '0.85rem'
          }}>
            <Cpu size={14} style={{ color: 'var(--accent)' }} />
            <span>Active: <strong style={{ textTransform: 'uppercase', color: 'var(--primary)' }}>{provider}</strong></span>
          </div>
          <button className="btn-secondary" onClick={() => setShowSettings(true)}>
            <Settings size={18} />
            Settings
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main style={{ flex: 1, padding: '40px', maxWidth: '1440px', width: '100%', margin: '0 auto', zIndex: 1, display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
        
        {/* Left Control Panel */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-panel" style={{ padding: '28px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Terminal size={18} style={{ color: '#6366f1' }} />
              Generation Settings
            </h2>
            
            <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Describe the CRUD requirement</label>
                <textarea 
                  className="glass-input" 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. Create a Laravel CRUD for Products"
                  rows={4}
                  style={{ resize: 'none', fontFamily: 'inherit' }}
                  required
                />
              </div>

              {error && (
                <div style={{ 
                  display: 'flex', 
                  gap: '8px', 
                  alignItems: 'center', 
                  background: 'rgba(239, 68, 68, 0.1)', 
                  border: '1px solid rgba(239, 68, 68, 0.2)', 
                  padding: '12px', 
                  borderRadius: '8px', 
                  color: '#f87171',
                  fontSize: '0.85rem'
                }}>
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              <button className="btn-primary" type="submit" disabled={isLoading} style={{ width: '100%', justifyContent: 'center' }}>
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    Generate CRUD Files
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="glass-panel" style={{ padding: '24px', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Tips for better results:</h3>
            <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li>Mention field names and types (e.g. "Products with title, price, description, and quantity").</li>
              <li>Specify validation requirements if any.</li>
              <li>The output contains complete boilerplates matching modern Laravel standards.</li>
            </ul>
          </div>
        </section>

        {/* Right Output Viewer */}
        <section style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="glass-panel" style={{ padding: '28px', flex: 1, display: 'flex', flexDirection: 'column', minHeight: '500px' }}>
            {isLoading ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ maxWidth: '400px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'center', marginBottom: '8px' }}>
                    <Loader2 size={24} style={{ animation: 'spin 1s linear infinite', color: 'var(--primary)' }} />
                    <span style={{ fontSize: '1rem', fontWeight: 600 }}>Crafting code structures...</span>
                  </div>
                  <div className="skeleton-line" style={{ width: '100%' }}></div>
                  <div className="skeleton-line" style={{ width: '90%' }}></div>
                  <div className="skeleton-line" style={{ width: '95%' }}></div>
                  <div className="skeleton-line" style={{ width: '80%' }}></div>
                </div>
              </div>
            ) : generatedCode ? (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div className="tabs-container">
                  <button 
                    className={`tab-btn ${activeTab === 'controller' ? 'active' : ''}`}
                    onClick={() => setActiveTab('controller')}
                  >
                    <FileCode size={16} />
                    Controller
                  </button>
                  <button 
                    className={`tab-btn ${activeTab === 'model' ? 'active' : ''}`}
                    onClick={() => setActiveTab('model')}
                  >
                    <Layers size={16} />
                    Model
                  </button>
                  <button 
                    className={`tab-btn ${activeTab === 'migration' ? 'active' : ''}`}
                    onClick={() => setActiveTab('migration')}
                  >
                    <Database size={16} />
                    Migration
                  </button>
                  <button 
                    className={`tab-btn ${activeTab === 'blade' ? 'active' : ''}`}
                    onClick={() => setActiveTab('blade')}
                  >
                    <Eye size={16} />
                    Blade View
                  </button>
                </div>

                <div className="code-container" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div className="code-header">
                    <span className="code-lang">
                      {activeTab === 'blade' ? 'blade.php' : activeTab === 'migration' ? 'database/migration' : 'php'}
                    </span>
                    <button 
                      className="btn-secondary" 
                      onClick={() => handleCopy(activeTab, generatedCode[activeTab])}
                      style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: '6px' }}
                    >
                      {copiedTab === activeTab ? (
                        <>
                          <Check size={14} style={{ color: 'var(--success)' }} />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Copy Code
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="code-pre" style={{ flex: 1, overflow: 'auto', maxHeight: '550px' }}>
                    <code>{generatedCode[activeTab]}</code>
                  </pre>
                </div>
              </div>
            ) : (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '16px' }}>
                <div style={{
                  padding: '20px',
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px dashed rgba(255, 255, 255, 0.1)'
                }}>
                  <Code size={48} />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <h3 style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>No code generated yet</h3>
                  <p style={{ fontSize: '0.85rem' }}>Enter a prompt on the left to generate Laravel files.</p>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div className="glass-panel" style={{ maxWidth: '520px', width: '100%', padding: '32px', position: 'relative' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Settings size={20} style={{ color: 'var(--primary)' }} />
              API Provider Settings
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>
              Choose your preferred AI provider. Keys are saved securely in your local browser storage.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Provider Selection */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>AI Service Provider</label>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button 
                    type="button"
                    className={`btn-secondary ${provider === 'openai' ? 'active' : ''}`}
                    onClick={() => setProvider('openai')}
                    style={{ flex: 1, justifyContent: 'center', borderColor: provider === 'openai' ? 'var(--primary)' : 'rgba(255,255,255,0.1)' }}
                  >
                    OpenAI
                  </button>
                  <button 
                    type="button"
                    className={`btn-secondary ${provider === 'gemini' ? 'active' : ''}`}
                    onClick={() => setProvider('gemini')}
                    style={{ flex: 1, justifyContent: 'center', borderColor: provider === 'gemini' ? 'var(--primary)' : 'rgba(255,255,255,0.1)' }}
                  >
                    Google Gemini
                  </button>
                </div>
              </div>

              {provider === 'openai' ? (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>OpenAI API Key</label>
                    <input 
                      type="password" 
                      className="glass-input"
                      defaultValue={openAiKey}
                      placeholder="sk-..."
                      id="settings-openai-key"
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>OpenAI Model</label>
                    <select 
                      className="glass-input" 
                      value={openAiModel}
                      onChange={(e) => setOpenAiModel(e.target.value)}
                      style={{ appearance: 'none', background: 'rgba(15, 23, 42, 0.6) url(\'data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E\') no-repeat right 16px center/10px' }}
                    >
                      <option value="gpt-4o-mini">gpt-4o-mini (Recommended)</option>
                      <option value="gpt-4o">gpt-4o</option>
                      <option value="gpt-3.5-turbo">gpt-3.5-turbo</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Gemini API Key</label>
                    <input 
                      type="password" 
                      className="glass-input"
                      defaultValue={geminiKey}
                      placeholder="AIzaSy..."
                      id="settings-gemini-key"
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Gemini Model</label>
                    <select 
                      className="glass-input" 
                      value={geminiModel}
                      onChange={(e) => setGeminiModel(e.target.value)}
                      style={{ appearance: 'none', background: 'rgba(15, 23, 42, 0.6) url(\'data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E\') no-repeat right 16px center/10px' }}
                    >
                      <option value="gemini-1.5-flash">gemini-1.5-flash (Recommended)</option>
                      <option value="gemini-1.5-pro">gemini-1.5-pro</option>
                      <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                    </select>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button 
                  className="btn-primary" 
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => {
                    const settings = {
                      provider,
                      openAiKey: provider === 'openai' ? document.getElementById('settings-openai-key')?.value || openAiKey : openAiKey,
                      geminiKey: provider === 'gemini' ? document.getElementById('settings-gemini-key')?.value || geminiKey : geminiKey
                    };
                    handleSaveSettings(settings);
                  }}
                >
                  Save Configuration
                </button>
                {((provider === 'openai' && openAiKey) || (provider === 'gemini' && geminiKey)) && (
                  <button 
                    className="btn-secondary" 
                    onClick={() => setShowSettings(false)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CSS Animation Keyframes Injector */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default App;
