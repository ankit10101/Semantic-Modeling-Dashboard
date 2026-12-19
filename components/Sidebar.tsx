'use client';

import type { ComponentType } from 'react';
import {
  Activity,
  BookOpen,
  FileSpreadsheet,
  Gauge,
  Layers3,
  ShieldCheck,
  Target,
} from 'lucide-react';
import type { BackendStatus, TabName } from '@/lib/types';

interface SidebarProps {
  activeTab: TabName;
  audienceCount: number;
  backendStatus: BackendStatus;
  onSelectTab: (tab: TabName) => void;
}

const NAV_ITEMS: Array<[TabName, ComponentType<{ size?: number }>]> = [
  ['Overview', Activity],
  ['QA Scoring', FileSpreadsheet],
  ['Scoring explorer', Gauge],
  ['Audience rules', Target],
  ['Attribute dictionary', BookOpen],
  ['Methodology', ShieldCheck],
];

export function Sidebar({
  activeTab,
  audienceCount,
  backendStatus,
  onSelectTab,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brandMark">
          <Layers3 size={21} />
        </div>
        <div>
          <b>Audience Intelligence</b>
          <span>SEMANTIC AUDIENCE MODEL</span>
        </div>
      </div>
      <div className="sideLabel">WORKSPACE</div>
      <nav>
        {NAV_ITEMS.map(([label, Icon]) => (
          <button
            key={label}
            className={`navItem ${activeTab === label ? 'active' : ''}`}
            onClick={() => onSelectTab(label)}
          >
            <Icon size={17} />
            <span>{label}</span>
            {label === 'Audience rules' && (
              <span className="navCount">{audienceCount}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="sidebarBottom">
        <span
          className={`backendStatusDot backendStatusDot-${backendStatus}`}
          aria-hidden="true"
        />
        <div>
          <b>Scoring backend</b>
          <span>
            {backendStatus === 'online'
              ? 'Connected'
              : backendStatus === 'offline'
                ? 'Unavailable'
                : 'Checking…'}
          </span>
        </div>
      </div>
      <div className="sideFoot">
        Stakeholder workspace
        <br />
        Scoring logic &amp; activation taxonomy
      </div>
    </aside>
  );
}
