import type { AppConfig, ValidationError } from './types';

export function validateSchema(config: any): ValidationError[] {
  const errors: ValidationError[] = [];

  // 1. Basic structural checks (Syntax & Schema checks)
  if (!config) {
    errors.push({
      type: 'SYNTAX',
      path: 'root',
      message: 'Configuration is null or undefined',
      severity: 'ERROR',
    });
    return errors;
  }

  if (typeof config !== 'object') {
    errors.push({
      type: 'SYNTAX',
      path: 'root',
      message: 'Configuration must be a JSON object',
      severity: 'ERROR',
    });
    return errors;
  }

  // Required top-level fields
  const requiredKeys = ['appName', 'description', 'version', 'auth', 'database', 'api', 'ui'];
  for (const key of requiredKeys) {
    if (!(key in config)) {
      errors.push({
        type: 'SCHEMA',
        path: 'root',
        message: `Missing required top-level configuration key: "${key}"`,
        severity: 'ERROR',
      });
    }
  }

  if (errors.length > 0) return errors; // Stop if basic keys are missing

  const appConfig = config as AppConfig;

  // 2. Validate Auth Schema
  const auth = appConfig.auth;
  if (!auth || !Array.isArray(auth.roles) || auth.roles.length === 0) {
    errors.push({
      type: 'SCHEMA',
      path: 'auth.roles',
      message: 'Auth roles must be a non-empty array of strings',
      severity: 'ERROR',
    });
  }
  if (!auth.defaultRole || (auth.roles && !auth.roles.includes(auth.defaultRole))) {
    errors.push({
      type: 'LOGICAL',
      path: 'auth.defaultRole',
      message: `Default role "${auth.defaultRole}" must be one of the defined roles: [${auth.roles?.join(', ')}]`,
      severity: 'ERROR',
    });
  }

  // 3. Validate Database Schema
  const database = appConfig.database;
  if (!database || !Array.isArray(database.tables)) {
    errors.push({
      type: 'SCHEMA',
      path: 'database.tables',
      message: 'Database tables must be an array',
      severity: 'ERROR',
    });
  } else {
    for (const table of database.tables) {
      if (!table.name || typeof table.name !== 'string') {
        errors.push({
          type: 'SCHEMA',
          path: `database.tables`,
          message: 'Each table must have a valid string name',
          severity: 'ERROR',
        });
        continue;
      }

      if (!Array.isArray(table.columns) || table.columns.length === 0) {
        errors.push({
          type: 'SCHEMA',
          path: `database.tables.${table.name}.columns`,
          message: `Table "${table.name}" must have a non-empty array of columns`,
          severity: 'ERROR',
        });
        continue;
      }

      // Check primary key
      const hasPk = table.columns.some(col => col.primaryKey === true);
      if (!hasPk) {
        errors.push({
          type: 'LOGICAL',
          path: `database.tables.${table.name}`,
          message: `Table "${table.name}" is missing a primary key column`,
          severity: 'WARNING',
        });
      }

      // Check foreign key references
      for (const col of table.columns) {
        if (col.foreignKey) {
          const [refTable, refCol] = col.foreignKey.references.split('.');
          const targetTable = database.tables.find(t => t.name === refTable);
          if (!targetTable) {
            errors.push({
              type: 'CONSISTENCY',
              path: `database.tables.${table.name}.columns.${col.name}.foreignKey`,
              message: `Foreign key on column "${col.name}" references non-existent table: "${refTable}"`,
              severity: 'ERROR',
            });
          } else {
            const targetCol = targetTable.columns.find(c => c.name === refCol);
            if (!targetCol) {
              errors.push({
                type: 'CONSISTENCY',
                path: `database.tables.${table.name}.columns.${col.name}.foreignKey`,
                message: `Foreign key on column "${col.name}" references non-existent column "${refCol}" in table "${refTable}"`,
                severity: 'ERROR',
              });
            }
          }
        }
      }
    }
  }

  // 4. Validate API Schema
  const api = appConfig.api;
  const roles = auth?.roles || [];
  if (!api || !Array.isArray(api.endpoints)) {
    errors.push({
      type: 'SCHEMA',
      path: 'api.endpoints',
      message: 'API endpoints must be an array',
      severity: 'ERROR',
    });
  } else {
    for (let i = 0; i < api.endpoints.length; i++) {
      const ep = api.endpoints[i];
      
      if (!ep.path || !ep.method) {
        errors.push({
          type: 'SCHEMA',
          path: `api.endpoints[${i}]`,
          message: 'API Endpoint must specify a path and method',
          severity: 'ERROR',
        });
        continue;
      }

      // Verify rolesAllowed are defined in auth
      if (ep.rolesAllowed) {
        for (const role of ep.rolesAllowed) {
          if (!roles.includes(role)) {
            errors.push({
              type: 'CONSISTENCY',
              path: `api.endpoints[${ep.method} ${ep.path}].rolesAllowed`,
              message: `Endpoint allows role "${role}" which is missing in auth.roles`,
              severity: 'ERROR',
            });
          }
        }
      }

      // Verify table relationships for REST endpoints
      if (ep.response && ep.response.items && ep.response.items.ref) {
        const refTable = ep.response.items.ref;
        const exists = database.tables.some(t => t.name === refTable);
        if (!exists) {
          errors.push({
            type: 'CONSISTENCY',
            path: `api.endpoints[${ep.method} ${ep.path}].response.ref`,
            message: `Endpoint references response entity "${refTable}" which is missing in database.tables`,
            severity: 'ERROR',
          });
        }
      }
      if (ep.response && ep.response.ref) {
        const refTable = ep.response.ref;
        const exists = database.tables.some(t => t.name === refTable);
        if (!exists) {
          errors.push({
            type: 'CONSISTENCY',
            path: `api.endpoints[${ep.method} ${ep.path}].response.ref`,
            message: `Endpoint references response entity "${refTable}" which is missing in database.tables`,
            severity: 'ERROR',
          });
        }
      }
    }
  }

  // 5. Validate UI Schema
  const ui = appConfig.ui;
  if (!ui || !ui.pages || !Array.isArray(ui.pages)) {
    errors.push({
      type: 'SCHEMA',
      path: 'ui.pages',
      message: 'UI pages must be an array',
      severity: 'ERROR',
    });
  } else {
    const pageNames = ui.pages.map(p => p.name);
    const routes = ui.pages.map(p => p.route);

    // Layout sidebar check
    if (ui.layout && Array.isArray(ui.layout.sidebar)) {
      for (const item of ui.layout.sidebar) {
        if (!pageNames.includes(item)) {
          errors.push({
            type: 'CONSISTENCY',
            path: 'ui.layout.sidebar',
            message: `Sidebar lists page "${item}" which does not exist in ui.pages`,
            severity: 'WARNING',
          });
        }
      }
    }

    // Pages checks
    for (const page of ui.pages) {
      if (!page.name || !page.route) {
        errors.push({
          type: 'SCHEMA',
          path: `ui.pages`,
          message: 'Each UI page must have a name and route',
          severity: 'ERROR',
        });
        continue;
      }

      // Check route duplicates
      if (routes.filter(r => r === page.route).length > 1) {
        errors.push({
          type: 'LOGICAL',
          path: `ui.pages.${page.name}.route`,
          message: `Duplicate route path found: "${page.route}"`,
          severity: 'ERROR',
        });
      }

      // Verify access roles are valid
      if (page.access) {
        for (const role of page.access) {
          if (!roles.includes(role)) {
            errors.push({
              type: 'CONSISTENCY',
              path: `ui.pages.${page.name}.access`,
              message: `Page access grants role "${role}" which is missing in auth.roles`,
              severity: 'ERROR',
            });
          }
        }
      }

      // Verify page sections
      if (!Array.isArray(page.sections)) {
        errors.push({
          type: 'SCHEMA',
          path: `ui.pages.${page.name}.sections`,
          message: `Page "${page.name}" sections must be an array`,
          severity: 'ERROR',
        });
        continue;
      }

      for (let s = 0; s < page.sections.length; s++) {
        const section = page.sections[s];
        const sPath = `ui.pages.${page.name}.sections[${s}]`;

        if (!section.title || !section.type) {
          errors.push({
            type: 'SCHEMA',
            path: sPath,
            message: `Page section at index ${s} must have a title and a component type`,
            severity: 'ERROR',
          });
          continue;
        }

        const props = section.props || {};

        // DATA_TABLE & CHART Entity Checks
        if (section.type === 'DATA_TABLE' || section.type === 'CHART' || section.type === 'FORM') {
          if (props.entity) {
            const table = database.tables.find(t => t.name === props.entity);
            if (!table) {
              errors.push({
                type: 'CONSISTENCY',
                path: `${sPath}.props.entity`,
                message: `Section component "${section.title}" binds to missing database entity: "${props.entity}"`,
                severity: 'ERROR',
              });
            } else if (props.fields && Array.isArray(props.fields)) {
              // Check fields map to table columns
              for (const field of props.fields) {
                const colExists = table.columns.some(c => c.name === field);
                if (!colExists) {
                  errors.push({
                    type: 'CONSISTENCY',
                    path: `${sPath}.props.fields`,
                    message: `Component lists field "${field}" which does not exist in table "${props.entity}"`,
                    severity: 'ERROR',
                  });
                }
              }
            }
          }

          // API Endpoint bindings validation
          if (props.apiEndpoint) {
            const endpointExists = api.endpoints.some(
              ep => ep.path === props.apiEndpoint
            );
            if (!endpointExists) {
              errors.push({
                type: 'CONSISTENCY',
                path: `${sPath}.props.apiEndpoint`,
                message: `Section component "${section.title}" requests missing API endpoint: "${props.apiEndpoint}"`,
                severity: 'WARNING',
              });
            }
          }
        }
      }
    }
  }

  // Ensure "users" database table exists (Core system requirement for auth)
  if (database && database.tables) {
    const hasUsersTable = database.tables.some(t => t.name === 'users');
    if (!hasUsersTable) {
      errors.push({
        type: 'LOGICAL',
        path: 'database.tables',
        message: 'System requires a "users" table to support the authentication schemas',
        severity: 'WARNING',
      });
    }
  }

  return errors;
}
