import {
  Bot,
  Bug,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  FileCode2,
  FlaskConical,
  FolderTree,
  GitBranch,
  Puzzle,
  Rocket,
  ScanSearch,
  ScrollText,
  Search,
  Settings,
  SquareTerminal,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '../WorkspaceContext.jsx';
import { PANEL_REGISTRY, getPanelDefinition } from '../panelRegistry.js';

/**
 * The workspace tool menu.
 *
 * Every tool has its own entry. They are deliberately not folded into a
 * dashboard: a user who wants the debugger should find a Debug entry, not a
 * panel that happens to contain a debugger tab.
 *
 * The menu is a navigation surface only. It never renders a second copy of a
 * tool; it routes to the one implementation the workspace already has.
 */
const TOOL_ICONS = {
  editor: FileCode2,
  files: FolderTree,
  preview: Eye,
  terminal: SquareTerminal,
  output: Upload,
  console: ScrollText,
  problems: TriangleAlert,
  tests: FlaskConical,
  debug: Bug,
  inspect: ScanSearch,
  search: Search,
  'source-control': GitBranch,
  deploy: Rocket,
  extensions: Puzzle,
  assistant: Bot,
  settings: Settings,
};

function ToolIcon({ id }) {
  const Icon = TOOL_ICONS[id];
  if (!Icon) return null;
  return <Icon aria-hidden="true" />;
}

const HIDDEN_MENU_PANELS = new Set(['output', 'problems', 'tests', 'debug']);

export function WorkspaceToolMenu({ mode, onSelect, collapsed = false, onToggleCollapse }) {
  const { activePanel, setActivePanel } = useWorkspace();

  const handleSelect = (id) => {
    setActivePanel(id);
    if (onSelect) onSelect(id);
  };

  const visiblePanels = PANEL_REGISTRY.filter((panel) => !HIDDEN_MENU_PANELS.has(panel.id));

  return (
    <nav
      aria-label="Workspace tools"
      className={`workspace-tool-menu ${collapsed ? 'is-collapsed' : ''}`}
      data-mode={mode}
    >
      <button
        type="button"
        className="workspace-tool-menu-item workspace-tool-menu-toggle"
        onClick={onToggleCollapse}
        title={collapsed ? 'Open side menu' : 'Close side menu'}
        aria-label={collapsed ? 'Open side menu' : 'Close side menu'}
        aria-expanded={!collapsed}
      >
        <span aria-hidden="true" className="workspace-tool-menu-icon">
          {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
        </span>
        {!collapsed && <span className="workspace-tool-menu-label">Menu</span>}
      </button>

      {!collapsed && visiblePanels.map((panel) => {
        const isActive = activePanel === panel.id;
        return (
          <button
            key={panel.id}
            type="button"
            onClick={() => handleSelect(panel.id)}
            className={`workspace-tool-menu-item ${isActive ? 'is-active' : ''}`}
            aria-current={isActive ? 'true' : undefined}
            title={`${panel.label} - ${panel.description}`}
          >
            <span aria-hidden="true" className="workspace-tool-menu-icon"><ToolIcon id={panel.id} /></span>
            <span className="workspace-tool-menu-label">{panel.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/**
 * The tool menu as a horizontal list, used in the workspace toolbar.
 * Same registry, same entries, different arrangement.
 */
export function WorkspaceToolBar({ onSelect }) {
  const { activePanel, setActivePanel } = useWorkspace();

  return (
    <div className="workspace-tool-bar" role="group" aria-label="Workspace tools">
      {PANEL_REGISTRY.filter((panel) => panel.id !== 'settings').map((panel) => {
        const isActive = activePanel === panel.id;
        return (
          <button
            key={panel.id}
            type="button"
            onClick={() => {
              setActivePanel(panel.id);
              if (onSelect) onSelect(panel.id);
            }}
            className={`workspace-tool-bar-item ${isActive ? 'is-active' : ''}`}
            aria-pressed={isActive}
            title={panel.description}
          >
            <span aria-hidden="true" className="workspace-tool-menu-icon"><ToolIcon id={panel.id} /></span>
            <span>{panel.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export { getPanelDefinition };
