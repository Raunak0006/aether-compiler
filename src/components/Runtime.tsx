import { useState, useEffect } from 'react';
import type { AppConfig, UiSection } from '../compiler/types';

interface RuntimeProps {
  schema: AppConfig;
}

export default function Runtime({ schema }: RuntimeProps) {
  // 1. Current Session State
  const [activeRole, setActiveRole] = useState<string>('');
  const [activePageName, setActivePageName] = useState<string>('');

  // 2. In-Memory Database State (Structured based on schema.database.tables)
  const [db, setDb] = useState<Record<string, any[]>>({});
  const [dbLogs, setDbLogs] = useState<string[]>([]);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newRecordData, setNewRecordData] = useState<Record<string, string>>({});

  // Seed standard database tables upon load or schema changes
  useEffect(() => {
    if (!schema) return;

    // Reset current active role and page based on new schema
    const defaultRole = schema.auth.defaultRole || schema.auth.roles[0];
    setActiveRole(defaultRole);

    const firstPage = schema.ui.pages[0]?.name || '';
    setActivePageName(firstPage);

    // Seed mock data
    const initialDb: Record<string, any[]> = {};
    const seedLogs: string[] = ['System cold boot completed.', 'In-memory database initialized.'];

    schema.database.tables.forEach(table => {
      initialDb[table.name] = [];
      seedLogs.push(`Table "${table.name}" mounted to memory.`);

      // Add pre-baked seed rows for realistic visual sandbox
      if (table.name === 'contacts') {
        initialDb[table.name] = [
          { id: '1', name: 'Alice Vane', email: 'alice@vane.co', phone: '+1-555-0192', company: 'Nebula Inc.', status: 'Lead' },
          { id: '2', name: 'Bob Sterling', email: 'bob@sterling.io', phone: '+1-555-8831', company: 'Acme Corp.', status: 'Customer' },
          { id: '3', name: 'Charlie Dean', email: 'charlie@dean.net', phone: '+1-555-4309', company: 'Summit Ltd.', status: 'Contact' }
        ];
        seedLogs.push('Seeded table "contacts" with 3 records.');
      } else if (table.name === 'deals') {
        initialDb[table.name] = [
          { id: '1', title: 'Enterprise Cloud Suite', value: 12000, stage: 'Proposal', contactId: '1' },
          { id: '2', title: 'Security Compliance Auditing', value: 8500, stage: 'Discovery', contactId: '2' },
          { id: '3', title: 'Custom Runtime License', value: 24700, stage: 'Closed Won', contactId: '3' }
        ];
        seedLogs.push('Seeded table "deals" with 3 records.');
      } else if (table.name === 'products') {
        initialDb[table.name] = [
          { id: '1', title: 'Aether Compiler Core', price: 499, category: 'Software Licences', inventory: 140 },
          { id: '2', title: 'High-Fidelity UI Toolkit', price: 99, category: 'SaaS Tooling', inventory: 600 },
          { id: '3', title: 'Dynamic API Gateway Broker', price: 249, category: 'Database Systems', inventory: 85 }
        ];
        seedLogs.push('Seeded table "products" with 3 records.');
      } else if (table.name === 'orders') {
        initialDb[table.name] = [
          { id: '1', customerEmail: 'alice@vane.co', totalAmount: 598, orderDate: '2026-05-28', status: 'Shipped' },
          { id: '2', customerEmail: 'charlie@dean.net', totalAmount: 99, orderDate: '2026-05-29', status: 'Pending' }
        ];
        seedLogs.push('Seeded table "orders" with 2 records.');
      } else if (table.name === 'tasks') {
        initialDb[table.name] = [
          { id: '1', title: 'Implement Compiler pipeline refinement layer', status: 'In Progress', priority: 'High', assignee: 'Antigravity' },
          { id: '2', title: 'Formulate 20-prompt evaluation suites', status: 'Completed', priority: 'Medium', assignee: 'Lead Architect' },
          { id: '3', title: 'Synthesize sandboxed React preview system', status: 'Todo', priority: 'High', assignee: 'UI Engineer' }
        ];
        seedLogs.push('Seeded table "tasks" with 3 records.');
      } else if (table.name === 'users') {
        initialDb[table.name] = [
          { id: 'u1', email: 'admin@aether.ai', role: 'Admin' },
          { id: 'u2', email: 'agent@aether.ai', role: 'User' }
        ];
        seedLogs.push('Seeded table "users" with system credentials.');
      }
    });

    setDb(initialDb);
    setDbLogs(seedLogs);
  }, [schema]);

  // Log database operations
  const logDb = (message: string) => {
    setDbLogs(prev => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev.slice(0, 15)]);
  };

  // Switch user role helper
  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const role = e.target.value;
    setActiveRole(role);
    logDb(`Session Context switched to Role: "${role}"`);
  };

  // Find currently active page config
  const activePage = schema.ui.pages.find(p => p.name === activePageName);

  // Check if role is authorized to see the page
  const isAuthorized = activePage?.access ? activePage.access.includes(activeRole) : true;

  // Insert Record Mutation (Dynamic form submission)
  const handleInsertRecord = (entity: string, fields: string[]) => {
    const tableSchema = schema.database.tables.find(t => t.name === entity);
    if (!tableSchema) return;

    // Create record matching database schema types
    const record: Record<string, any> = {
      id: Math.random().toString(36).substring(2, 9)
    };

    let hasValidationErrors = false;
    fields.forEach(f => {
      const val = newRecordData[f];
      const col = tableSchema.columns.find(c => c.name === f);
      
      if (col?.required && !val) {
        hasValidationErrors = true;
      }

      if (col?.type === 'NUMBER') {
        record[f] = val ? Number(val) : 0;
      } else if (col?.type === 'BOOLEAN') {
        record[f] = val === 'true';
      } else {
        record[f] = val || '';
      }
    });

    if (hasValidationErrors) {
      logDb(`[ERROR] Save aborted: Missing required fields in form data.`);
      alert('Failed to insert record: Please fill in all required fields.');
      return;
    }

    setDb(prev => ({
      ...prev,
      [entity]: [...(prev[entity] || []), record]
    }));

    logDb(`INSERT SUCCESS: Added 1 record into "${entity}" (ID: ${record.id})`);
    setShowAddForm(false);
    setNewRecordData({});
  };

  // Delete Record Mutation
  const handleDeleteRecord = (entity: string, recordId: string) => {
    setDb(prev => ({
      ...prev,
      [entity]: (prev[entity] || []).filter(r => r.id !== recordId)
    }));
    logDb(`DELETE SUCCESS: Removed record ID "${recordId}" from table "${entity}"`);
  };

  // Component Renderer Helpers
  const renderHero = (section: UiSection) => (
    <div key={section.title} className="runtime-hero">
      <h2>{section.props.title || section.title}</h2>
      <p>{section.props.subtitle || ''}</p>
    </div>
  );

  const renderStatsGrid = (section: UiSection) => {
    // Dynamically query database state counts for metrics if possible!
    const metrics = section.props.metrics || [];
    return (
      <div key={section.title} className="runtime-stats-grid">
        {metrics.map((m, idx) => {
          let displayVal = m.value;
          // Dynamically compute stats if binding keywords exist
          if (m.label.toLowerCase().includes('contacts') && db['contacts']) {
            displayVal = String(db['contacts'].length);
          } else if (m.label.toLowerCase().includes('value') && db['deals']) {
            const sum = db['deals'].reduce((acc, curr) => acc + (Number(curr.value) || 0), 0);
            displayVal = `$${sum.toLocaleString()}`;
          } else if (m.label.toLowerCase().includes('products') && db['products']) {
            displayVal = String(db['products'].length);
          } else if (m.label.toLowerCase().includes('orders') && db['orders']) {
            displayVal = String(db['orders'].length);
          } else if (m.label.toLowerCase().includes('tasks') && db['tasks']) {
            const openTasks = db['tasks'].filter(t => t.status !== 'Completed').length;
            displayVal = `${openTasks} Open`;
          }

          return (
            <div key={idx} className="runtime-stat-card">
              <span className="stat-label">{m.label}</span>
              <span className="stat-value">{displayVal}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDataTable = (section: UiSection) => {
    const entity = section.props.entity || '';
    const fields = section.props.fields || [];
    const rows = db[entity] || [];
    const allowCreate = section.props.allowCreate !== false;
    const allowDelete = section.props.allowDelete === true;

    return (
      <div key={section.title} className="runtime-table-container">
        <div className="runtime-table-header">
          <h3>{section.title}</h3>
          {allowCreate && (
            <button className="runtime-btn" onClick={() => setShowAddForm(true)}>
              + Add Record
            </button>
          )}
        </div>

        {/* Modal Insert Form */}
        {showAddForm && (
          <div className="runtime-modal">
            <div className="runtime-modal-content">
              <h4>Create new {entity}</h4>
              <div className="runtime-form-fields">
                {fields.map(f => {
                  const tableSchema = schema.database.tables.find(t => t.name === entity);
                  const col = tableSchema?.columns.find(c => c.name === f);
                  return (
                    <div key={f} className="runtime-input-group">
                      <label>
                        {f.charAt(0).toUpperCase() + f.slice(1)} {col?.required && <span className="req">*</span>}
                      </label>
                      <input
                        type={col?.type === 'NUMBER' ? 'number' : 'text'}
                        placeholder={`Enter ${f}...`}
                        value={newRecordData[f] || ''}
                        onChange={e => setNewRecordData(prev => ({ ...prev, [f]: e.target.value }))}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="runtime-modal-actions">
                <button className="runtime-btn cancel" onClick={() => setShowAddForm(false)}>
                  Cancel
                </button>
                <button className="runtime-btn" onClick={() => handleInsertRecord(entity, fields)}>
                  Save Entry
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="runtime-table-scroller">
          <table className="runtime-table">
            <thead>
              <tr>
                {fields.map(f => (
                  <th key={f}>{f.toUpperCase()}</th>
                ))}
                {allowDelete && <th>ACTIONS</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={fields.length + (allowDelete ? 1 : 0)} className="empty-row">
                    No active records in table {entity}.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={row.id || idx}>
                    {fields.map(f => (
                      <td key={f}>
                        {typeof row[f] === 'number'
                          ? row[f].toLocaleString()
                          : typeof row[f] === 'boolean'
                          ? String(row[f])
                          : row[f]}
                      </td>
                    ))}
                    {allowDelete && (
                      <td>
                        <button
                          className="runtime-btn delete"
                          onClick={() => handleDeleteRecord(entity, row.id)}
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderChart = (section: UiSection) => {
    const entity = section.props.entity || '';
    const dataKey = section.props.dataKey || '';
    const rows = db[entity] || [];
    
    // Aggregate values
    const total = rows.reduce((acc, curr) => acc + (Number(curr[dataKey]) || 1), 0);

    return (
      <div key={section.title} className="runtime-chart-card">
        <h3>{section.title}</h3>
        {rows.length === 0 ? (
          <p className="empty-chart">No database values available to compute charts.</p>
        ) : (
          <div className="runtime-chart-bars">
            {rows.map((row, idx) => {
              const label = row.title || row.name || `Record-${row.id}`;
              const rawVal = Number(row[dataKey]) || 1;
              const percent = total > 0 ? (rawVal / total) * 100 : 0;
              return (
                <div key={idx} className="chart-bar-item">
                  <div className="bar-label-group">
                    <span className="bar-name">{label}</span>
                    <span className="bar-val">{dataKey ? `$${rawVal.toLocaleString()}` : rawVal}</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderSection = (section: UiSection) => {
    switch (section.type) {
      case 'HERO':
        return renderHero(section);
      case 'STATS_GRID':
        return renderStatsGrid(section);
      case 'DATA_TABLE':
        return renderDataTable(section);
      case 'CHART':
        return renderChart(section);
      default:
        return null;
    }
  };

  return (
    <div className="runtime-sandbox">
      {/* 1. Header Toolbar (Runtime Controller) */}
      <div className="runtime-toolbar">
        <div className="toolbar-info">
          <span className="badge">LIVE RUNTIME</span>
          <h3>{schema.appName}</h3>
        </div>
        <div className="toolbar-actions">
          <div className="role-selector-group">
            <label>Active Role Session:</label>
            <select value={activeRole} onChange={handleRoleChange}>
              {schema.auth.roles.map(role => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2. Main App Sandbox Area */}
      <div className="runtime-app-canvas">
        {/* Sandbox Navigation */}
        <div className="runtime-app-sidebar">
          <ul className="sidebar-links">
            {schema.ui.layout.sidebar.map(item => {
              const pageConfig = schema.ui.pages.find(p => p.name === item);
              const allowed = pageConfig?.access ? pageConfig.access.includes(activeRole) : true;
              return (
                <li
                  key={item}
                  className={`sidebar-link ${activePageName === item ? 'active' : ''} ${!allowed ? 'locked' : ''}`}
                  onClick={() => {
                    setActivePageName(item);
                    logDb(`Navigation: click routing target -> "${item}"`);
                  }}
                >
                  <span className="link-text">{item}</span>
                  {!allowed && <span className="lock-icon">🔒</span>}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Dynamic Sandbox Workspace */}
        <div className="runtime-app-main">
          {!isAuthorized ? (
            <div className="runtime-locked-screen">
              <div className="lock-box">
                <span className="lock-big-icon">🛡️</span>
                <h3>Security Gate Violation</h3>
                <p>
                  The current user role <strong>"{activeRole}"</strong> is not authorized to access the{' '}
                  <strong>"{activePageName}"</strong> view path.
                </p>
                <div className="lock-rule-hint">
                  Requirement: Access restricted in compiler Auth schema policies.
                </div>
              </div>
            </div>
          ) : activePage ? (
            <div className="runtime-app-page">
              {activePage.sections.map(section => renderSection(section))}
            </div>
          ) : (
            <div className="runtime-app-page empty">
              <p>No active page selected. Please click an authorized option in the navigator.</p>
            </div>
          )}
        </div>
      </div>

      {/* 3. Operational Log Feed */}
      <div className="runtime-logs-panel">
        <div className="logs-panel-header">
          <h4>🗄️ In-Memory Compiler Transaction Logs</h4>
        </div>
        <div className="logs-feed">
          {dbLogs.map((log, idx) => (
            <div key={idx} className="log-line">
              {log}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
