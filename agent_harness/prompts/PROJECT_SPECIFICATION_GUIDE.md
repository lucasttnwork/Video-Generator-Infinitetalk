# Project Specification File Structure Guide

This guide explains how to create comprehensive project specification files using XML-based markup. These specifications provide Claude with all the context needed to build complete applications from scratch.

---

## File Structure Overview

```xml
<project_specification>
  <project_name>...</project_name>
  <overview>...</overview>
  <technology_stack>...</technology_stack>
  <prerequisites>...</prerequisites>
  <core_features>...</core_features>
  <database_schema>...</database_schema>
  <api_endpoints_summary>...</api_endpoints_summary>
  <ui_layout>...</ui_layout>
  <design_system>...</design_system>
  <key_interactions>...</key_interactions>
  <implementation_steps>...</implementation_steps>
  <success_criteria>...</success_criteria>
</project_specification>
```

---

## Section-by-Section Breakdown

### 1. Project Name
**Purpose**: Clear, descriptive title for the project.

```xml
<project_name>My Application - Brief Description</project_name>
```

**Example**:
```xml
<project_name>TaskFlow - Project Management Dashboard</project_name>
```

---

### 2. Overview
**Purpose**: High-level description of what to build, target audience, and main goals.

```xml
<overview>
  Build a [type of application] that [main purpose]. The application should
  provide [key capabilities] including [feature highlights]. The UI should
  [design goals] with a focus on [UX priorities].
</overview>
```

**Guidelines**:
- 3-5 sentences maximum
- Mention the core value proposition
- Reference design/UX philosophy
- Include target users if relevant

---

### 3. Technology Stack
**Purpose**: Define all technical choices for the project.

```xml
<technology_stack>
  <api_key>
    Instructions for API key location/usage (if applicable)
  </api_key>

  <frontend>
    <framework>React with Vite / Next.js / Vue / etc.</framework>
    <styling>Tailwind CSS / CSS Modules / styled-components</styling>
    <state_management>React hooks / Redux / Zustand / Context</state_management>
    <routing>React Router / Next.js routing / etc.</routing>
    <additional_libraries>Any specific libraries needed</additional_libraries>
    <port>Specific port number if required</port>
  </frontend>

  <backend>
    <runtime>Node.js with Express / Python with FastAPI / etc.</runtime>
    <database>SQLite / PostgreSQL / MongoDB / etc.</database>
    <api_integration>External APIs to integrate</api_integration>
    <streaming>SSE / WebSockets if needed</streaming>
  </backend>

  <communication>
    <api>RESTful / GraphQL</api>
    <realtime>WebSockets / SSE / Polling</realtime>
    <external_apis>Third-party API integrations</external_apis>
  </communication>
</technology_stack>
```

**Tips**:
- Be specific about versions if critical
- Include CDN vs npm preferences
- Specify port numbers to avoid conflicts

---

### 4. Prerequisites
**Purpose**: Define environment setup and assumptions.

```xml
<prerequisites>
  <environment_setup>
    - List pre-installed dependencies
    - Environment variables needed
    - Directory structure assumptions
    - Required tools/CLIs
  </environment_setup>
</prerequisites>
```

---

### 5. Core Features
**Purpose**: Exhaustive list of all features to implement, organized by category.

```xml
<core_features>
  <feature_category_name>
    - Feature 1 with brief description
    - Feature 2 with brief description
    - Feature 3 with brief description
  </feature_category_name>

  <!-- More categories... -->
</core_features>
```

**Common Categories**:
- `<authentication>` - Login, signup, sessions, OAuth
- `<user_interface>` - Main UI components and interactions
- `<data_management>` - CRUD operations, data handling
- `<search_filter>` - Search, filtering, sorting capabilities
- `<notifications>` - Alerts, toasts, real-time updates
- `<settings>` - User preferences, app configuration
- `<collaboration>` - Sharing, multi-user features
- `<export_import>` - Data export/import formats
- `<accessibility>` - A11y features
- `<responsive_design>` - Mobile/tablet considerations
- `<offline_support>` - PWA, offline capabilities

**Feature Description Format**:
```
- [Action verb] [what] [optional: with/for/using what]
```

**Examples**:
```xml
<task_management>
  - Create tasks with title, description, and due date
  - Drag-and-drop task reordering between columns
  - Bulk actions for multiple task selection
  - Task templates for recurring workflows
  - Subtasks with progress tracking
</task_management>
```

---

### 6. Database Schema
**Purpose**: Define all database tables and their fields.

```xml
<database_schema>
  <tables>
    <table_name>
      - id (primary key type)
      - field_name (type, constraints)
      - foreign_key_id (references other_table)
      - json_field (JSON: describe structure)
      - created_at, updated_at (timestamps)
    </table_name>
  </tables>
</database_schema>
```

**Best Practices**:
- Always include `id`, `created_at`, `updated_at`
- Note JSON field structures in parentheses
- Indicate foreign key relationships
- Group related fields together
- Include soft delete flags (`is_deleted`, `deleted_at`)

**Example**:
```xml
<tasks>
  - id, project_id (FK), assignee_id (FK)
  - title, description, status, priority
  - due_date, completed_at
  - metadata (JSON: tags, custom_fields)
  - created_at, updated_at, is_archived
</tasks>
```

---

### 7. API Endpoints Summary
**Purpose**: Define all REST API endpoints organized by resource.

```xml
<api_endpoints_summary>
  <resource_name>
    - METHOD /api/resource
    - METHOD /api/resource/:id
    - METHOD /api/resource/:id/action
  </resource_name>
</api_endpoints_summary>
```

**Standard CRUD Pattern**:
```xml
<tasks>
  - GET /api/tasks              (list all)
  - POST /api/tasks             (create)
  - GET /api/tasks/:id          (get one)
  - PUT /api/tasks/:id          (update)
  - DELETE /api/tasks/:id       (delete)
  - POST /api/tasks/:id/archive (custom action)
</tasks>
```

**Additional Patterns**:
```xml
<search>
  - GET /api/search?q=query&filters=...
</search>

<batch_operations>
  - POST /api/tasks/batch/delete
  - POST /api/tasks/batch/update
</batch_operations>

<streaming>
  - GET /api/events/stream (SSE endpoint)
</streaming>
```

---

### 8. UI Layout
**Purpose**: Define the visual structure and component hierarchy.

```xml
<ui_layout>
  <main_structure>
    - Overall layout description (columns, regions)
    - Responsive behavior summary
    - Fixed vs scrollable areas
  </main_structure>

  <component_region_name>
    - Element 1 and its purpose
    - Element 2 and its purpose
    - Interaction notes
  </component_region_name>

  <modals_overlays>
    - List of modal dialogs
    - Overlay components
  </modals_overlays>
</ui_layout>
```

**Common Regions**:
- `<header>` - Top navigation, branding
- `<sidebar>` - Navigation, filters
- `<main_content>` - Primary content area
- `<footer>` - Footer content
- `<modals_overlays>` - Dialogs, dropdowns

**Example**:
```xml
<sidebar>
  - Logo and brand name at top
  - Navigation menu with icons
  - Collapsible sections for categories
  - User profile at bottom
  - Settings gear icon
  - Collapse/expand toggle
</sidebar>
```

---

### 9. Design System
**Purpose**: Define visual language, colors, typography, and component styles.

```xml
<design_system>
  <color_palette>
    - Primary: [hex] - usage description
    - Secondary: [hex] - usage description
    - Background: [hex] light / [hex] dark
    - Text: [hex] light / [hex] dark
    - Accent/Status colors
  </color_palette>

  <typography>
    - Font families (primary, secondary, monospace)
    - Size scale
    - Weight usage
    - Line heights
  </typography>

  <components>
    <component_name>
      - Style description
      - States (hover, active, disabled)
      - Variants if applicable
    </component_name>
  </components>

  <animations>
    - Transition durations
    - Animation types used
    - Loading states
  </animations>

  <spacing>
    - Spacing scale
    - Common padding/margin patterns
  </spacing>
</design_system>
```

**Example Component Definition**:
```xml
<buttons>
  - Primary: bg-blue-600, white text, rounded-lg, shadow-sm
  - Secondary: border-gray-300, gray text, hover:bg-gray-50
  - Danger: bg-red-600, white text, for destructive actions
  - Disabled: opacity-50, cursor-not-allowed
  - Loading: spinner icon, disabled state
</buttons>
```

---

### 10. Key Interactions
**Purpose**: Describe user flows and interaction sequences.

```xml
<key_interactions>
  <flow_name>
    1. User action
    2. System response
    3. UI update
    4. Next possible actions
  </flow_name>
</key_interactions>
```

**Example**:
```xml
<create_task_flow>
  1. User clicks "Add Task" button
  2. Modal opens with empty form
  3. User fills in title (required), description, due date
  4. User assigns to project and team member
  5. Click "Create" submits form
  6. Modal closes, task appears in list with animation
  7. Success toast notification shows
  8. Task count updates in sidebar
</create_task_flow>
```

---

### 11. Implementation Steps
**Purpose**: Break down the build process into logical phases.

```xml
<implementation_steps>
  <step number="1">
    <title>Step Title</title>
    <tasks>
      - Task 1
      - Task 2
      - Task 3
    </tasks>
  </step>
  <!-- More steps... -->
</implementation_steps>
```

**Recommended Step Sequence**:
1. **Project Setup** - Initialize, configure, basic structure
2. **Database & Models** - Schema, migrations, seed data
3. **Core API** - Essential CRUD endpoints
4. **Basic UI** - Layout, navigation, routing
5. **Main Features** - Primary functionality
6. **Advanced Features** - Secondary functionality
7. **Integration** - Connect frontend to backend
8. **Polish** - Styling, animations, UX refinements
9. **Testing & Optimization** - Tests, performance, accessibility

---

### 12. Success Criteria
**Purpose**: Define what "done" looks like across different dimensions.

```xml
<success_criteria>
  <functionality>
    - Core feature works correctly
    - Edge cases handled
    - Error states covered
  </functionality>

  <user_experience>
    - Intuitive navigation
    - Fast response times
    - Clear feedback
  </user_experience>

  <technical_quality>
    - Clean code structure
    - Proper error handling
    - Security best practices
  </technical_quality>

  <design_polish>
    - Consistent styling
    - Smooth animations
    - Accessibility compliance
  </design_polish>
</success_criteria>
```

---

## Template for New Projects

Copy and customize this template:

```xml
<project_specification>
  <project_name>[Your Project Name]</project_name>

  <overview>
    [2-4 sentence description of the project, its purpose, and design goals]
  </overview>

  <technology_stack>
    <frontend>
      <framework>[Framework choice]</framework>
      <styling>[Styling approach]</styling>
      <state_management>[State solution]</state_management>
      <routing>[Router if applicable]</routing>
    </frontend>
    <backend>
      <runtime>[Runtime and framework]</runtime>
      <database>[Database choice]</database>
    </backend>
    <communication>
      <api>[API style]</api>
    </communication>
  </technology_stack>

  <prerequisites>
    <environment_setup>
      - [Requirement 1]
      - [Requirement 2]
    </environment_setup>
  </prerequisites>

  <core_features>
    <feature_area_1>
      - [Feature]
      - [Feature]
    </feature_area_1>
    <feature_area_2>
      - [Feature]
      - [Feature]
    </feature_area_2>
  </core_features>

  <database_schema>
    <tables>
      <table_name>
        - [field definitions]
      </table_name>
    </tables>
  </database_schema>

  <api_endpoints_summary>
    <resource>
      - [endpoints]
    </resource>
  </api_endpoints_summary>

  <ui_layout>
    <main_structure>
      - [layout description]
    </main_structure>
  </ui_layout>

  <design_system>
    <color_palette>
      - [colors]
    </color_palette>
    <typography>
      - [fonts]
    </typography>
  </design_system>

  <key_interactions>
    <main_flow>
      1. [step]
      2. [step]
    </main_flow>
  </key_interactions>

  <implementation_steps>
    <step number="1">
      <title>[Phase 1]</title>
      <tasks>
        - [task]
      </tasks>
    </step>
  </implementation_steps>

  <success_criteria>
    <functionality>
      - [criterion]
    </functionality>
  </success_criteria>
</project_specification>
```

---

## Best Practices

### Do's
- Be specific and detailed - ambiguity leads to rework
- Use consistent naming conventions throughout
- Include both happy paths and error states
- Reference real-world examples when helpful
- Group related features logically
- Include accessibility considerations from the start

### Don'ts
- Don't include time estimates (Claude doesn't need them)
- Don't be vague about technical choices
- Don't skip the database schema (causes issues later)
- Don't forget mobile/responsive requirements
- Don't mix implementation details with requirements

### Level of Detail Guide

| Section | Detail Level | Notes |
|---------|--------------|-------|
| Overview | Brief | 3-5 sentences |
| Tech Stack | Specific | Name exact tools/versions |
| Features | Comprehensive | Every feature bullet point |
| Database | Complete | All fields, types, relationships |
| API | Complete | All endpoints with methods |
| UI Layout | Structural | Component hierarchy, not pixels |
| Design System | Reference-level | Colors, fonts, component styles |
| Interactions | Flow-based | Step-by-step sequences |
| Implementation | Phase-based | Logical groupings |
| Success Criteria | Measurable | Concrete outcomes |

---

## Usage Instructions

When starting a new Claude session to build a project:

1. **Load the specification file** first
2. **Reference this guide** if clarification is needed
3. **Start with implementation step 1** and proceed sequentially
4. **Use the success criteria** to validate completeness

The specification file serves as the single source of truth for the project requirements.
