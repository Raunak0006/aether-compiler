import { useState } from 'react';
import { evaluationDataset } from '../data/evaluationDataset';

interface EvaluationSuiteProps {
  onLoadPrebakedSchema: (prompt: string, schema: any) => void;
}

export default function EvaluationSuite({ onLoadPrebakedSchema }: EvaluationSuiteProps) {
  const [selectedCaseId, setSelectedCaseId] = useState<string>('prod-1');

  // Compute global dataset aggregates
  const totalCases = evaluationDataset.length;
  
  const avgSuccessRate = evaluationDataset.reduce((acc, curr) => acc + curr.metrics.successRate, 0) / totalCases;
  const avgLatency = evaluationDataset.reduce((acc, curr) => acc + curr.metrics.latencyMs, 0) / totalCases;
  const totalRetries = evaluationDataset.reduce((acc, curr) => acc + curr.metrics.retries, 0);
  const avgCost = evaluationDataset.reduce((acc, curr) => acc + curr.metrics.cost, 0) / totalCases;

  const selectedCase = evaluationDataset.find(c => c.id === selectedCaseId) || evaluationDataset[0];

  return (
    <div className="eval-container">
      {/* 1. Metric Overview Cards */}
      <div className="eval-summary-cards">
        <div className="eval-card highlight">
          <span className="eval-card-label">Overall Success Rate</span>
          <span className="eval-card-value">{(avgSuccessRate * 100).toFixed(0)}%</span>
        </div>
        <div className="eval-card">
          <span className="eval-card-label">Average Compile Latency</span>
          <span className="eval-card-value">{avgLatency.toFixed(0)} ms</span>
        </div>
        <div className="eval-card">
          <span className="eval-card-label">Total Repair Retries</span>
          <span className="eval-card-value">{totalRetries} Runs</span>
        </div>
        <div className="eval-card">
          <span className="eval-card-label">Est. Cost Per Run (API)</span>
          <span className="eval-card-value">${avgCost.toFixed(5)}</span>
        </div>
      </div>

      {/* 2. Main Benchmarks Split Selector */}
      <div className="eval-split-layout">
        
        {/* Left Side: Interactive list */}
        <div className="eval-list-box">
          <h3 className="panel-section-title">Compiler Benchmarks ({totalCases})</h3>
          
          <div className="eval-items-group">
            {evaluationDataset.map(c => (
              <div
                key={c.id}
                className={`eval-item-row ${selectedCaseId === c.id ? 'active' : ''}`}
                onClick={() => setSelectedCaseId(c.id)}
              >
                <div className="eval-row-header">
                  <span className="eval-row-name">{c.name}</span>
                  <span className={`eval-row-type ${c.type === 'PRODUCT' ? 'prod' : 'edge'}`}>
                    {c.type === 'PRODUCT' ? 'Product' : 'Edge'}
                  </span>
                </div>
                <div className="eval-row-prompt">{c.prompt}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Selected Case Details */}
        <div className="eval-details-box">
          <div className="eval-details-header">
            <h3>{selectedCase.name}</h3>
            <p className="eval-row-prompt"><strong>Prompt:</strong> "{selectedCase.prompt}"</p>
          </div>

          <div className="eval-details-body">
            <h4 className="panel-section-title" style={{ borderBottom: '1px solid var(--border-glass)', paddingBottom: '6px' }}>
              Execution Target Behavior
            </h4>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              {selectedCase.expectedResult}
            </p>

            <h4 className="panel-section-title">Telemetry Analytics Metrics</h4>
            
            <div className="metrics-visual-grid">
              
              {/* Latency Metric */}
              <div className="metric-bar-group">
                <div className="metric-bar-header">
                  <span>Compile Latency (ms)</span>
                  <span className="metric-bar-val">{selectedCase.metrics.latencyMs} ms</span>
                </div>
                <div className="metric-track">
                  <div 
                    className="metric-fill" 
                    style={{ width: `${Math.min((selectedCase.metrics.latencyMs / 5000) * 100, 100)}%` }} 
                  />
                </div>
              </div>

              {/* Success Rate Metric */}
              <div className="metric-bar-group">
                <div className="metric-bar-header">
                  <span>Pipeline Success Rate</span>
                  <span className="metric-bar-val">{selectedCase.metrics.successRate * 100}%</span>
                </div>
                <div className="metric-track">
                  <div 
                    className="metric-fill emerald" 
                    style={{ width: `${selectedCase.metrics.successRate * 100}%` }} 
                  />
                </div>
              </div>

              {/* Retries Metric */}
              <div className="metric-bar-group">
                <div className="metric-bar-header">
                  <span>Validation Repair Passes</span>
                  <span className="metric-bar-val">{selectedCase.metrics.retries} Passes</span>
                </div>
                <div className="metric-track">
                  <div 
                    className="metric-fill amber" 
                    style={{ width: `${selectedCase.metrics.retries === 0 ? 10 : selectedCase.metrics.retries === 1 ? 50 : 100}%` }} 
                  />
                </div>
              </div>

              {/* Cost Metric */}
              <div className="metric-bar-group">
                <div className="metric-bar-header">
                  <span>API Compute Cost</span>
                  <span className="metric-bar-val">${selectedCase.metrics.cost.toFixed(5)}</span>
                </div>
                <div className="metric-track">
                  <div 
                    className="metric-fill" 
                    style={{ width: `${(selectedCase.metrics.cost / 0.003) * 100}%` }} 
                  />
                </div>
              </div>

            </div>

            <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
              <button 
                className="compile-btn" 
                onClick={() => onLoadPrebakedSchema(selectedCase.prompt, selectedCase.schema)}
                style={{ flex: 1 }}
              >
                🚀 Run & Simulate Dynamic Runtime
              </button>
            </div>

            {selectedCase.metrics.failureTypes.length > 0 && (
              <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(244, 63, 94, 0.05)', border: '1px solid rgba(244, 63, 94, 0.1)', borderRadius: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#f43f5e', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                  Historic Pipeline Recovery Logs
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Detected and auto-repaired structural inconsistencies during compiler stage refinement: <strong>[{selectedCase.metrics.failureTypes.join(', ')}]</strong>. Output successfully recovered and compiled cleanly.
                </span>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
