import type { AppConfig, ValidationError } from './types';

export function runDeterministicRepairs(config: any, errors: ValidationError[]): { config: AppConfig; repairs: string[] } {
  // Deep clone config
  const fixed = JSON.parse(JSON.stringify(config)) as AppConfig;
  const repairs: string[] = [];

  // Make sure core sub-objects exist
  if (!fixed.auth) {
    fixed.auth = { roles: ['Admin', 'User'], permissions: {}, defaultRole: 'User' };
    repairs.push('Created missing "auth" configuration layer');
  }
  if (!fixed.database) {
    fixed.database = { tables: [] };
    repairs.push('Created missing "database" schema layer');
  }
  if (!fixed.api) {
    fixed.api = { endpoints: [] };
    repairs.push('Created missing "api" schema layer');
  }
  if (!fixed.ui) {
    fixed.ui = { layout: { sidebar: [], header: true }, pages: [] };
    repairs.push('Created missing "ui" schema layer');
  }

  // Repair list of errors
  for (const error of errors) {
    // 1. Missing "users" database table
    if (error.type === 'LOGICAL' && error.message.includes('"users" table')) {
      const usersTableExists = fixed.database.tables.some(t => t.name === 'users');
      if (!usersTableExists) {
        fixed.database.tables.push({
          name: 'users',
          columns: [
            { name: 'id', type: 'UUID', primaryKey: true, required: true },
            { name: 'email', type: 'STRING', unique: true, required: true },
            { name: 'role', type: 'STRING', required: true }
          ]
        });
        repairs.push('Added required system table "users" for authentication integration');
      }
    }

    // 2. Missing primary keys in tables
    if (error.type === 'LOGICAL' && error.message.includes('missing a primary key')) {
      const tableName = error.path.split('.').pop() || '';
      const table = fixed.database.tables.find(t => t.name === tableName);
      if (table) {
        // Add ID primary key
        table.columns.unshift({
          name: 'id',
          type: 'UUID',
          primaryKey: true,
          required: true
        });
        repairs.push(`Added primary key "id" (UUID) to table "${tableName}"`);
      }
    }

    // 3. Page access role missing in auth.roles
    if (error.type === 'CONSISTENCY' && error.message.includes('missing in auth.roles')) {
      const match = error.message.match(/"([^"]+)"/);
      if (match) {
        const missingRole = match[1];
        if (!fixed.auth.roles.includes(missingRole)) {
          fixed.auth.roles.push(missingRole);
          if (!fixed.auth.permissions[missingRole]) {
            fixed.auth.permissions[missingRole] = [];
          }
          repairs.push(`Registered missing auth role "${missingRole}" in security database`);
        }
      }
    }

    // 4. Component referencing missing database column
    if (error.type === 'CONSISTENCY' && error.message.includes('does not exist in table')) {
      const fieldMatch = error.message.match(/field "([^"]+)"/);
      const tableMatch = error.message.match(/table "([^"]+)"/);
      if (fieldMatch && tableMatch) {
        const fieldName = fieldMatch[1];
        const tableName = tableMatch[1];
        const table = fixed.database.tables.find(t => t.name === tableName);
        if (table) {
          table.columns.push({
            name: fieldName,
            type: 'STRING',
            required: false
          });
          repairs.push(`Injected missing column "${fieldName}" (STRING) into database table "${tableName}" to satisfy UI bindings`);
        }
      }
    }

    // 5. Sidebar lists non-existent page
    if (error.type === 'CONSISTENCY' && error.message.includes('Sidebar lists page')) {
      const match = error.message.match(/"([^"]+)"/);
      if (match) {
        const pageName = match[1];
        const pageExists = fixed.ui.pages.some(p => p.name === pageName);
        if (!pageExists) {
          // Add a default page
          fixed.ui.pages.push({
            name: pageName,
            route: `/${pageName.toLowerCase().replace(/\s+/g, '-')}`,
            access: [...fixed.auth.roles],
            sections: [
              {
                title: `${pageName} Panel`,
                type: 'HERO',
                props: {
                  title: pageName,
                  subtitle: `Generated panel for ${pageName}`
                }
              }
            ]
          });
          repairs.push(`Auto-scaffolded UI page "${pageName}" referenced by sidebar navigator`);
        }
      }
    }
  }

  return { config: fixed, repairs };
}

// Client-side targeted LLM repair utility
export async function runLlmAssistedRepair(
  config: any,
  errors: ValidationError[],
  apiKey: string,
  onProgress: (log: string) => void
): Promise<any> {
  if (!apiKey) {
    onProgress('No API Key provided. Skipping LLM targeted repairs.');
    return config;
  }

  onProgress(`Initiating targeted AI repair for ${errors.length} semantic failures...`);

  // We construct a specific correction prompt targeting only the broken parts
  const errorSummaries = errors.map(e => `[${e.type}] Path: ${e.path} - ${e.message}`).join('\n');
  
  const prompt = `You are a strict compiler repair optimizer.
The system generated the following JSON configuration for a web application, but it contains validation errors:

Errors found:
${errorSummaries}

Original configuration:
\`\`\`json
${JSON.stringify(config, null, 2)}
\`\`\`

Task:
Fix the issues listed in the validation errors by modifying ONLY the incorrect parts of the JSON. Do not alter the core features.
Return the complete, fully valid fixed JSON config object and nothing else. No explanation, no code block backticks.
Ensure:
1. Valid JSON format.
2. Cross-layer integrity (UI mapping to DB/API, Auth matching roles).`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json'
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error(`LLM API repair request failed: ${response.statusText}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (text) {
      const fixedConfig = JSON.parse(text.trim());
      onProgress('AI repair engine successfully completed patch operations');
      return fixedConfig;
    }
  } catch (err: any) {
    onProgress(`Targeted AI repair encountered an exception: ${err.message || err}`);
  }

  return config;
}
