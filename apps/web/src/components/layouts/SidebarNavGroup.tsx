import { ChevronDown } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import type { StudentNavGroupConfig } from '../../config/portalNavigation';

interface SidebarNavGroupProps {
  group: StudentNavGroupConfig;
  collapsed: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onExpandSidebar?: () => void;
}

function isNavTargetActive(
  to: string,
  end: boolean | undefined,
  pathname: string,
  search: string
): boolean {
  const [targetPath, targetQuery] = to.split('?');
  if (!targetQuery) {
    return end ? pathname === targetPath : pathname.startsWith(targetPath);
  }
  if (pathname !== targetPath) return false;
  const targetParams = new URLSearchParams(targetQuery);
  const currentParams = new URLSearchParams(search);
  for (const [key, val] of targetParams.entries()) {
    const cur = currentParams.get(key);
    if (cur === val) continue;
    if (key === 'tab' && !cur && (val === 'akademik' || val === 'skema')) continue;
    return false;
  }
  return true;
}

export function SidebarNavGroup({
  group,
  collapsed,
  isOpen,
  onToggle,
  onExpandSidebar,
}: SidebarNavGroupProps) {
  const { pathname, search } = useLocation();
  const Icon = group.icon;

  const hasActiveChild =
    group.children?.some((c) => isNavTargetActive(c.to, c.end, pathname, search)) ?? false;

  const handleClick = () => {
    if (collapsed && onExpandSidebar) {
      onExpandSidebar();
      if (!isOpen) onToggle();
      return;
    }
    onToggle();
  };

  if (group.to) {
    return (
      <NavLink
        to={group.to}
        end={group.end}
        title={collapsed ? group.label : undefined}
        className={({ isActive }) =>
          `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
            collapsed ? 'lg:justify-center lg:px-2' : ''
          } ${
            isActive
              ? 'bg-[#DC171F] text-white font-semibold shadow-sm'
              : 'text-zinc-300 hover:bg-white/10 hover:text-white'
          }`
        }
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{group.label}</span>
      </NavLink>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleClick}
        aria-expanded={isOpen}
        title={collapsed ? group.label : undefined}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
          collapsed ? 'lg:justify-center lg:px-2' : ''
        } ${
          hasActiveChild
            ? 'bg-white/10 text-amber-300 font-semibold'
            : 'text-zinc-300 hover:bg-white/10 hover:text-white'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className={`truncate text-left ${collapsed ? 'lg:hidden' : ''}`}>{group.label}</span>
        </span>
        {!collapsed && (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        )}
      </button>

      {!collapsed && isOpen && group.children && group.children.length > 0 && (
        <div className="ml-5 pl-3 border-l border-white/15 space-y-0.5 py-0.5">
          {group.children.map((child) => {
            const active = isNavTargetActive(child.to, child.end, pathname, search);
            return (
              <NavLink
                key={child.id}
                to={child.to}
                end={child.end}
                className={() =>
                  `block px-3 py-2 rounded-lg text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-[#DC171F] text-white font-semibold shadow-sm'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {child.label}
              </NavLink>
            );
          })}
        </div>
      )}
    </div>
  );
}
