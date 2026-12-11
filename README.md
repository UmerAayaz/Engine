# Workflow Platform — TSX / live API edition

Updated against `Workflow Engine apis.docx` (9 December 2026). This is the previous platform-context UI, retaining the existing red/white/gray theme, sidebar, seven-step onboarding, lookup, data-source, roles and calendar layouts. Field Types is added using the same PageHeader, Panel, table and drawer conventions. No mock data, simulated API responses, seed file, fake login roles, or fixed operator ID are included. All business requests use the real backend.

## Start

1. Extract the ZIP and open `workflow-platform-tsx` in VS Code. Use Node 22 LTS or another version supported by Vite 6.
2. Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`). Set `API_TARGET` to the backend base URL without `/api`. For onboarding, set `VITE_PROJECT_ONBOARD_PATH` to the exact Swagger POST route; the latest document contains the body but omits the URL. Do not assume the older `/api/Project/Onboard` still exists.
3. Run `npm install`, then `npm run dev`. If PowerShell blocks npm.ps1, use `npm.cmd install` and `npm.cmd run dev`. Open the local URL Vite prints. Restart Vite after changing env variables.
4. `npm run build` performs TypeScript checking and creates the Vite build. This app intentionally blocks live sign-in outside Vite development mode: username lookup alone is not authentication. Production needs trusted SSO/cookie/token and server authorization. Do not expose the development server to untrusted users. Vite proxy is development-only.

## Login, projects and identity

- `GET /api/Project/projects-get` populates an optional, searchable project dropdown before login. This requires backend access to project names before authentication in your development environment; confirm that this exposure is acceptable. Errors do not stop a platform-only login attempt.
- `GET /api/RolePermission/user-login?Username=...` when no project is selected. Axios omits the nullable projectId entirely. Never substitute 0 for login. Only a returned Platform Admin role may open the platform workspace. An empty users array or missing role rejects sign-in.
- `GET /api/RolePermission/user-login?projectId=...&Username=...` when a project is selected. Any valid returned role can enter the project workspace. The latest document shows empty arrays only, so populated user and permission field names follow the previous provided screenshots (`id`, `name`, `roleId`, `role`; `permissionId`, `isVisible`, etc.). Verify with populated backend responses.
- Platform Admin workspace selection uses the project list, makes a fresh login request when switching, rejects different user IDs, retains the confirmed global role while switching into a project, and rechecks global role when returning to platform. When signing in directly to a project, global privileges are available only if the API actually identifies the user as Platform Admin. The zero-project scenario works without a fake project.
- The current session lives in React Context (memory only); refreshing/logging out requires login again. Every mutation uses the API-returned user ID. Frontend route visibility is not security. Backend must independently authorize every call, including project switching and role changes.
- Only project permission information can be displayed at present; actual case, workflow, and form execution endpoints were not supplied. Non-platform users are not offered platform admin routes. The project dropdown at login is the server's list, not proof of membership.

## Architecture

- `src/app/`: navigation, router and theme. `src/App.tsx` composes the session provider and router.
- `src/api/`: endpoint registry, centralized Axios client (GET, POST, PUT and envelope validation), generic `useRows` with request cancellation and scoped rows. API errors never fall back to local records.
- `src/features/auth/`: login page, session model, API login and context. `sessionModel.ts` is pure validation logic.
- `src/features/projects/`, `lookups/`, `data-sources/`, `calendars/`, `roles/`, `users/`: dedicated feature folders. Existing screen components use the shared API client and endpoint registry. `features/config.ts` contains shared form metadata.
- `src/features/field-types/`: typed contracts, field type API functions, editor, server-side search/paging, field selector, reusable masking utilities and audit list.
- `src/components/`: existing reusable page headers, panels, tables, form modals and record lists. `src/layouts/`: common application shell. `src/index.css`: retained styling.
- Named TypeScript `function name() { ... }` declarations are used for components and main functions. Arrow callbacks remain for concise event handlers, array methods and JSX. `func` is not valid TypeScript syntax.

## Field types and masking

Field definitions use the live `field-types-get` endpoint with `SearchText`, `ShowDeactivated`, `PageNumber`, and `PageSize`. Editing maps returned `format` to request `pattern`. Keyboard and validation check lists are discovered using actual lookup codes `FIELD_KEYBOARD` and `FIELD_CHECK`. The allowed-characters lookup list code is not documented; select the correct server list and item explicitly. Existing selected IDs can be retained on edit. Save sends all documented fields with the logged-in user ID. Status changes use PUT. Since the sample GET response lacks `isActive`, the inclusive list does not pretend to know each row's status; explicit Activate/Deactivate actions are shown. Confirm the status response semantics (the supplied example's request and message conflict).

`MaskedValue` is a reusable presentation component; `ConfiguredMaskedValue` reads the field definition by ID and masks fully if missing/loading/error. `maskValue` counts letters/digits, preserves common separators, hides other symbols, supports showFirst/showLast and fails closed when counts are invalid or would reveal everything. `formatNumericValue` supports the documented `9` digit notation for preview only; other grammars and validation modes require confirmation. Preview input is user-entered, non-sensitive test text only; it is never persisted or sent to an API. The preview does not generate audit events.

Data source operation inputs select a live `fieldTypeId`; masked output mappings choose a live field type as `maskedPatternId` and preview it. **Confirm that maskedPatternId refers to FieldType.id** before using this mapping in your backend. The document does not define this relationship, or the dataTypeId/parameterLocation lookup semantics. These two latter IDs remain explicit verified numeric inputs. Execution and operation listing APIs are not supplied, so this configures mappings only, not real API test execution or runtime case data. Do not send sensitive raw data to a browser unless server-side authorization permits it. UI masking is not a security boundary.

`field-unmask-log-get` is wired to filters and page controls. Its response schema is missing; the table displays only caseId, fieldTypeId and userId if returned. `saveUnmaskLog` calls the documented endpoint and requires real IDs; it is available for future server-authorized case reveal integration. No real unmask UI is exposed, no fake case IDs or fabricated audit events are generated. Server must authorize and audit the actual reveal.

## Updated API coverage

All paths are in `src/api/endpoints.ts` and match the supplied 30 distinct explicitly named endpoints. Onboarding is a separately configurable 31st operation. Important changes: user-login and datasource-call-log-get are GET, project-status-update and field-type-toggle-status are PUT, data source and calendar detail routes are separate. Duplicate call-log-save in the document is represented once. All other named save/delete routes follow the specified POST method.

Role visibility updates call `permissions-set` for selected project/role and returned permission IDs. A confirmation warns that the complete role catalogue must be returned before saving, because replacement vs upsert semantics are not documented. Role assignment/deletion APIs are still missing. Global RolesGet filter semantics are unconfirmed. Other gaps: onboarding route and creation behavior; template list, full permission catalogue, source operation retrieval/execution, data source detail code/credentialRef, allowed-character list identity, calendar daysId lookup semantics; save response examples missing for operation, permission and lookup-item saves, and call-log-get/unmask-log-get response shapes. The app expects the documented common `{isSuccess,message,data}` envelope; missing or different envelopes report errors, not false success. The backend needs to confirm details and supply real records.

## Verification

All 32 TS/TSX files (including Vite config) were syntax/transpile and relative import checked in the authoring environment. Pure login validation and masking logic checks ran locally without a backend. npm dependency installation failed with DNS `EAI_AGAIN` for registry.npmjs.org; full type checking against installed dependencies, Vite build, browser rendering, and actual backend calls were not verified. Existing visual CSS and theme were retained but pixel-identical rendering has not been checked. Use the test scenarios below in a development database.

- Admin with no projects, admin with project selected, regular user with project selected, regular user without project, unknown/no-role user, backend failure.
- Admin switches among projects and back to platform; same actor ID; rejection leaves current workspace unchanged.
- GET requests return actual data; PUT/POST methods and bodies match Swagger; verify no legacy API routes.
- Field type search, page, save, edit, status toggle, numeric preview (e.g. use a non-sensitive numeric string matching the supplied format), output selection and mask preview. Verify unmask audit list only with existing real events.
- Confirm onboarding URL before save, inspect actual permissions-set behavior and complete catalogue before changing rights.
#   E n g i n e  
 