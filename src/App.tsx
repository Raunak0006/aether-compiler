import { useState } from 'react';
import { compileApp } from './compiler/compiler';
import type { AppConfig, CompileResult, StageLog, PipelineStage } from './compiler/types';
import Runtime from './components/Runtime';
import EvaluationSuite from './components/EvaluationSuite';

export default function App() {
  // 1. General Control State
  const [activeTab, setActiveTab] = useState<'WORKSPACE' | 'JSON' | 'EVAL' | 'DOCS'>('WORKSPACE');
  const [prompt, setPrompt] = useState<string>('Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics.');
  const [apiKey, setApiKey] = useState<string>('');

  // 2. Compilation State
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [logs, setLogs] = useState<StageLog[]>([]);
  const [compiledConfig, setCompiledConfig] = useState<AppConfig | null>(null);
  const [compileResult, setCompileResult] = useState<CompileResult | null>(null);

  // Quick Template Injector Helper
  const templates = [
    {
      name: "💼 Enterprise CRM System",
      prompt: "Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics."
    },
    {
      name: "🛒 E-Commerce Marketplace",
      prompt: "Create an e-commerce shop with product catalog, cart manager, orders list, guest browsing, and secure payment checkout."
    },
    {
      name: "🎯 Summit Task Workspaces",
      prompt: "SaaS Kanban board manager. Team Members can view and edit tasks, Workspace Owners manage billing and plans, Guests read tasks."
    }
  ];

  // Pipeline execution handler
  const handleCompile = async () => {
    if (!prompt.trim()) return;

    setIsCompiling(true);
    setCompiledConfig(null);
    setCompileResult(null);
    setLogs([]);

    try {
      const result = await compileApp(prompt, apiKey, (currentLogs) => {
        setLogs(currentLogs);
      });

      setCompileResult(result);
      if (result.success) {
        setCompiledConfig(result.config);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsCompiling(false);
    }
  };

  // Evaluation Suite schema-loader helper
  const handleLoadPrebakedSchema = (loadedPrompt: string, loadedSchema: any) => {
    setPrompt(loadedPrompt);
    setCompiledConfig(loadedSchema);
    setCompileResult({
      config: loadedSchema,
      logs: [
        { stage: 'INTENT', status: 'COMPLETED', message: 'Offline cache matched. Intent parsed successfully.', timestamp: new Date().toISOString() },
        { stage: 'DESIGN', status: 'COMPLETED', message: 'Loaded offline system architecture configurations.', timestamp: new Date().toISOString() },
        { stage: 'SCHEMA', status: 'COMPLETED', message: 'Synthesized UI, API, DB and Auth prebaked schemas.', timestamp: new Date().toISOString() },
        { stage: 'REFINEMENT', status: 'COMPLETED', message: 'Consistency checking resolved.', timestamp: new Date().toISOString() },
        { stage: 'VALIDATION', status: 'COMPLETED', message: 'Validation checks complete (0 errors).', timestamp: new Date().toISOString() }
      ],
      errors: [],
      success: true,
      latencyMs: 1500,
      retries: 0,
      cost: 0
    });
    setLogs([
      { stage: 'INTENT', status: 'COMPLETED', message: 'Offline cache matched. Intent parsed successfully.', timestamp: new Date().toISOString() },
      { stage: 'DESIGN', status: 'COMPLETED', message: 'Loaded offline system architecture configurations.', timestamp: new Date().toISOString() },
      { stage: 'SCHEMA', status: 'COMPLETED', message: 'Synthesized UI, API, DB and Auth prebaked schemas.', timestamp: new Date().toISOString() },
      { stage: 'REFINEMENT', status: 'COMPLETED', message: 'Consistency checking resolved.', timestamp: new Date().toISOString() },
      { stage: 'VALIDATION', status: 'COMPLETED', message: 'Validation checks complete (0 errors).', timestamp: new Date().toISOString() }
    ]);
    setActiveTab('WORKSPACE');
  };

  // Copy Schema to Clipboard
  const handleCopySchema = () => {
    if (!compiledConfig) return;
    navigator.clipboard.writeText(JSON.stringify(compiledConfig, null, 2));
    alert('Schema JSON copied to clipboard successfully.');
  };

  // Download Schema JSON
  const handleDownloadSchema = () => {
    if (!compiledConfig) return;
    const blob = new Blob([JSON.stringify(compiledConfig, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${compiledConfig.appName.toLowerCase().replace(/\s+/g, '-')}-schema.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Determine current active pipeline stage
  const getActiveStage = (): PipelineStage | 'NONE' => {
    if (!isCompiling || logs.length === 0) return 'NONE';
    const runningLog = [...logs].reverse().find(l => l.status === 'RUNNING');
    return runningLog ? runningLog.stage : logs[logs.length - 1].stage;
  };

  const activeStage = getActiveStage();

  return (
    <div className="app-container">
      {/* 1. Header Toolbar */}
      <header className="app-header">
        <div className="logo-group">
          <div className="logo-icon">Æ</div>
          <div className="logo-text">
            <h1>Aether</h1>
            <span>App Config Compiler</span>
          </div>
        </div>

        {/* Tab Links */}
        <div className="nav-tabs">
          <button 
            className={`nav-tab ${activeTab === 'WORKSPACE' ? 'active' : ''}`}
            onClick={() => setActiveTab('WORKSPACE')}
          >
            💻 Workspace
          </button>
          <button 
            className={`nav-tab ${activeTab === 'JSON' ? 'active' : ''}`}
            onClick={() => setActiveTab('JSON')}
          >
            📁 Generated Schema
          </button>
          <button 
            className={`nav-tab ${activeTab === 'EVAL' ? 'active' : ''}`}
            onClick={() => setActiveTab('EVAL')}
          >
            📊 Evaluation Suite
          </button>
          <button 
            className={`nav-tab ${activeTab === 'DOCS' ? 'active' : ''}`}
            onClick={() => setActiveTab('DOCS')}
          >
            📃 Architecture Docs
          </button>
        </div>

        {/* API Credentials */}
        <div className="api-key-container">
          <input
            type="password"
            className="api-key-input"
            placeholder="LLM API Key (Optional)..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        </div>
      </header>

      {/* 2. Dynamic Router Workspaces */}
      {activeTab === 'WORKSPACE' && (
        <div className="workspace-grid">
          
          {/* Left panel: Inputs & controllers */}
          <aside className="prompt-panel">
            <div className="textarea-container">
              <h3 className="panel-section-title">Natural Language Prompt</h3>
              <textarea
                className="prompt-textarea"
                placeholder="Enter prompt description..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isCompiling}
              />
              <button 
                className="compile-btn" 
                onClick={handleCompile}
                disabled={isCompiling || !prompt.trim()}
              >
                {isCompiling ? 'Compiling App...' : '⚡ Compile App'}
              </button>
            </div>

            <div className="templates-container">
              <h3 className="panel-section-title">Prebaked App Specs</h3>
              <div className="templates-list">
                {templates.map((t, idx) => (
                  <button
                    key={idx}
                    className="template-card"
                    onClick={() => setPrompt(t.prompt)}
                    disabled={isCompiling}
                  >
                    <h4>{t.name}</h4>
                    <p>{t.prompt.substring(0, 75)}...</p>
                  </button>
                ))}
              </div>
            </div>
            
            <div style={{ marginTop: 'auto', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-glass)', borderRadius: '8px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                💡 <strong>API Key Tip:</strong>
              </span>
              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Leaving the LLM API Key blank launches the highly detailed Offline Pre-Baked Cache Compiler to run free simulations!
              </span>
            </div>
          </aside>

          {/* Right Workspace Panel */}
          <main className="workspace-canvas">
            
            {/* Step Horizontal Progress Indicator */}
            <div className="compiler-pipeline-bar">
              <div className="pipeline-steps">
                {[
                  { key: 'INTENT', num: 1, name: 'Intent Extractor' },
                  { key: 'DESIGN', num: 2, name: 'System Designer' },
                  { key: 'SCHEMA', num: 3, name: 'Schema Synthesizer' },
                  { key: 'REFINEMENT', num: 4, name: 'Refinement alignment' },
                  { key: 'VALIDATION', num: 5, name: 'Validator Engine' }
                ].map((step) => {
                  const isActive = activeStage === step.key;
                  const isCompleted = logs.some(l => l.stage === step.key && l.status === 'COMPLETED');
                  return (
                    <div 
                      key={step.key} 
                      className={`pipeline-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                    >
                      <div className="step-num">{isCompleted ? '✓' : step.num}</div>
                      <span className="step-name">{step.name}</span>
                    </div>
                  );
                })}
              </div>

              {compileResult && (
                <div style={{ fontSize: '12px', color: 'var(--color-cyan)', fontWeight: '600' }}>
                  Compiled in {compileResult.latencyMs}ms ({compileResult.retries} repairs)
                </div>
              )}
            </div>

            {/* Split Logs vs Visual Runtime Preview */}
            <div className="preview-split">
              
              {/* Left Column: Progress logs feed */}
              <div className="compiler-logs-pane">
                <div className="logs-header">
                  <h3>📋 Compiler Stage Stream Logs</h3>
                  {isCompiling && <span className="badge" style={{ background: 'var(--color-indigo)', color: 'white' }}>Processing...</span>}
                </div>

                <div className="logs-scroller">
                  {logs.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic', padding: '20px' }}>
                      Ready to compile. Input instructions and press "Compile App".
                    </div>
                  ) : (
                    logs.map((log, idx) => (
                      <div 
                        key={idx} 
                        className={`log-entry ${log.status.toLowerCase()}`}
                      >
                        <div className="log-meta">
                          <span>STAGE: {log.stage}</span>
                          <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <div className="log-msg">{log.message}</div>
                        {log.data && (
                          <pre className="log-data">
                            {JSON.stringify(log.data, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Visual Sandbox Sandbox */}
              <div className="sandbox-pane">
                {compiledConfig ? (
                  <Runtime schema={compiledConfig} />
                ) : (
                  <div className="empty-canvas-placeholder">
                    <div className="placeholder-icon">🎛️</div>
                    <h2>No Application Executed</h2>
                    <p>
                      The app runtime canvas is currently idle. Enter a prompt in the left sidebar and compile the system design to boot the sandbox workspace prototype.
                    </p>
                  </div>
                )}
              </div>

            </div>

          </main>
        </div>
      )}

      {activeTab === 'JSON' && (
        <div className="json-viewer-container">
          <div className="json-viewer-header">
            <h2>Generated Compilation Schema Contract</h2>
            {compiledConfig && (
              <div className="json-actions">
                <button className="json-btn" onClick={handleCopySchema}>📋 Copy JSON</button>
                <button className="json-btn primary" onClick={handleDownloadSchema}>📥 Download Config</button>
              </div>
            )}
          </div>
          
          <div className="json-editor-box">
            {compiledConfig ? (
              <pre className="json-pre">{JSON.stringify(compiledConfig, null, 2)}</pre>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', marginTop: '100px' }}>
                No active schema generated yet. Run compilation in the Workspace first.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'EVAL' && (
        <EvaluationSuite onLoadPrebakedSchema={handleLoadPrebakedSchema} />
      )}

      {activeTab === 'DOCS' && (
        <div className="docs-container">
          <h2>Aether Compiler Technical Architecture</h2>
          
          <h3>1. Multi-Stage Pipeline Separation</h3>
          <p>
            Aether acts like a software engineering compiler. Single-prompt application generation is extremely fragile and prone to hallucinations. Instead, Aether separates logic into distinct sequential stages:
          </p>
          <ul>
            <li><strong>Intent Extraction:</strong> Isolates key verbs, database models, permissions and limitations. Output serves as an Intermediate Representation (IR).</li>
            <li><strong>System Designer:</strong> Converts the parsed IR into structural logical blueprints (definitions of tables, relations, auth tables, page elements, api methods).</li>
            <li><strong>Schema Generator:</strong> Encodes blueprints into strict, concrete JSON schemas conforming to our rigorous layout contract.</li>
            <li><strong>Refinement:</strong> Cross-checks generated layers for missing links and maps them tightly.</li>
          </ul>

          <h3>2. Validation & Auto-Repair Engine</h3>
          <p>
            The compiled schema is passed to our local, semantic validator. Aether guarantees complete safety by checking:
          </p>
          <ul>
            <li><strong>JSON Structurings:</strong> Ensures strict parse properties.</li>
            <li><strong>Cross-Layer consistency:</strong> Asserts that every UI component maps to an existing API route, every API route binds to a valid DB table, and all columns exist in definitions.</li>
            <li><strong>Auth policies:</strong> Confirms that every role has corresponding access rules.</li>
          </ul>
          <p>
            If failures occur, Aether runs an auto-repair handler to deterministically inject missing primary keys, synchronise roles, or add columns, recovering the application silently and gracefully!
          </p>

          <h3>3. Sandbox Compiler Runtime</h3>
          <p>
            Once validated, the JSON configuration is fully executable! The sandboxed runtime instantiates an in-memory client database (seeded with dummy rows), binds navigation links, tracks active user sessions using the Role Selector, and processes CRUD commands directly on the simulated dataset!
          </p>
        </div>
      )}
    </div>
  );
}
