'use client';

import { Download, Filter, Search, X } from 'lucide-react';
import { downloadCSV, FAMILY_COLORS, scoreLabel } from '@/lib/constants';
import type { MappingRow } from '@/lib/types';

interface ScoringExplorerTabProps {
  mapping: MappingRow[];
  filteredMapping: MappingRow[];
  query: string;
  family: string;
  stage: string;
  direction: string;
  onQueryChange: (value: string) => void;
  onFamilyChange: (value: string) => void;
  onStageChange: (value: string) => void;
  onDirectionChange: (value: string) => void;
  onClearFilters: () => void;
  onSelectMapping: (row: MappingRow) => void;
}

export function ScoringExplorerTab({
  mapping,
  filteredMapping,
  query,
  family,
  stage,
  direction,
  onQueryChange,
  onFamilyChange,
  onStageChange,
  onDirectionChange,
  onClearFilters,
  onSelectMapping,
}: ScoringExplorerTabProps) {
  return (
    <>
      <div className="explorerStats">
        <div>
          <span>Visible mappings</span>
          <b>{filteredMapping.length}</b>
        </div>
        <div>
          <span>Unique questions</span>
          <b>{new Set(filteredMapping.map((r) => r.question_id)).size}</b>
        </div>
        <div>
          <span>Positive evidence</span>
          <b>{filteredMapping.filter((r) => r.direction === 'Positive').length}</b>
        </div>
        <div>
          <span>Model version</span>
          <b>v2.0</b>
        </div>
      </div>

      <section className="panel tablePanel">
        <div className="panelHead">
          <div>
            <h2>Answer-to-attribute mapping</h2>
            <p>Filter and inspect the evidence behind each semantic score</p>
          </div>
          <button
            className="outlineButton"
            onClick={() =>
              downloadCSV(
                filteredMapping as unknown as Record<string, unknown>[],
                'semantic-mapping-filtered.csv'
              )
            }
          >
            <Download size={15} /> Export CSV
          </button>
        </div>

        <div className="filters">
          <label className="searchBox">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search questions, answers, attributes…"
            />
            <kbd>⌕</kbd>
          </label>
          <label className="selectWrap">
            <Filter size={14} />
            <select
              value={family}
              onChange={(e) => onFamilyChange(e.target.value)}
            >
              <option>All families</option>
              {[...new Set(mapping.map((r) => r.attribute_family))]
                .sort()
                .map((fam) => (
                  <option key={fam}>{fam}</option>
                ))}
            </select>
          </label>
          <select
            className="filterSelect"
            value={stage}
            onChange={(e) => onStageChange(e.target.value)}
          >
            <option>All stages</option>
            {[...new Set(mapping.map((r) => r.journey_stage))].sort().map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            className="filterSelect"
            value={direction}
            onChange={(e) => onDirectionChange(e.target.value)}
          >
            <option>All evidence</option>
            <option>Positive</option>
            <option>Negative</option>
            <option>Neutral</option>
          </select>
          <button className="clearButton" onClick={onClearFilters}>
            <X size={14} /> Clear
          </button>
        </div>

        <div className="tableMeta">
          Showing <b>{filteredMapping.length}</b> of {mapping.length} mappings{' '}
          <span>Blank scores are not treated as zero.</span>
        </div>

        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                <th>Question / answer</th>
                <th>Attribute</th>
                <th>Family</th>
                <th>Score</th>
                <th>Confidence</th>
                <th>Journey stage</th>
                <th>Next-best action</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filteredMapping.slice(0, 150).map((row, idx) => (
                <tr
                  key={`${row.question_id}${row.answer_id}${row.attribute_name}${idx}`}
                  onClick={() => onSelectMapping(row)}
                >
                  <td className="questionCell">
                    <b>
                      {row.question_id} · {row.question}
                    </b>
                    <span>{row.answer}</span>
                  </td>
                  <td>
                    <b>{row.attribute_name}</b>
                  </td>
                  <td>
                    <span className="familyPill">
                      <i
                        style={{
                          background:
                            FAMILY_COLORS[row.attribute_family] || '#64748b',
                        }}
                      />
                      {row.attribute_family}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`score ${
                        row.score > 0
                          ? 'scorePos'
                          : row.score < 0
                            ? 'scoreNeg'
                            : 'scoreZero'
                      }`}
                    >
                      {scoreLabel(row.score)}
                    </span>
                  </td>
                  <td>
                    <div className="confidence">
                      <span>
                        <i
                          style={{
                            width: `${Math.max(0, Math.min(100, row.confidence_score * 100))}%`,
                          }}
                        />
                      </span>
                      <b>{Math.round(row.confidence_score * 100)}%</b>
                    </div>
                  </td>
                  <td>
                    <span className="stagePill">{row.journey_stage}</span>
                  </td>
                  <td className="actionCell">{row.next_best_action}</td>
                  <td>
                    <button
                      className="detailBtn"
                      aria-label="View mapping details"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMapping(row);
                      }}
                    >
                      ↗
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredMapping.length === 0 && (
            <div className="emptyState">
              No mappings match these filters. Try broadening your search.
            </div>
          )}
          {filteredMapping.length > 150 && (
            <div className="tableMeta">
              Showing first 150 results. Export CSV to access all{' '}
              {filteredMapping.length} filtered rows.
            </div>
          )}
        </div>
      </section>
    </>
  );
}
