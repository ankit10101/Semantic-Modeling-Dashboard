'use client';

import { Download, Upload } from 'lucide-react';
import type { BackendStatus, TabName } from '@/lib/types';

interface TopbarProps {
  activeTab: TabName;
  backendStatus: BackendStatus;
  onChangeDataset: () => void;
  onExportMapping: () => void;
}

export function Topbar({
  activeTab,
  backendStatus,
  onChangeDataset,
  onExportMapping,
}: TopbarProps) {
  return (
    <header className="topbar">
      <div className="breadcrumbs">
        Workspace <span>/</span> <b>{activeTab}</b>
      </div>
      <div className="topActions">
        <span
          className={`backendStatus backendStatus-${backendStatus}`}
          role="status"
          aria-live="polite"
        >
          <i aria-hidden="true" />
          {backendStatus === 'online'
            ? 'Backend online'
            : backendStatus === 'offline'
              ? 'Backend unavailable'
              : 'Checking backend…'}
        </span>
        <button className="exportTop" onClick={onChangeDataset}>
          <Upload size={15} /> Change dataset
        </button>
        <button className="exportTop" onClick={onExportMapping}>
          <Download size={15} /> Export mapping
        </button>
      </div>
    </header>
  );
}
