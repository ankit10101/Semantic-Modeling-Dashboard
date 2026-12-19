'use client';

import type { RefObject } from 'react';
import {
  Download,
  Layers3,
  Maximize2,
  Minimize2,
  Search,
  X,
} from 'lucide-react';
import { downloadCSV } from '@/lib/constants';
import type {
  AttributeDefinition,
  QaScoringRow,
  SelectedQaCell,
} from '@/lib/types';

interface QaScoringTabProps {
  qa: QaScoringRow[];
  filteredQa: QaScoringRow[];
  qaColumns: string[];
  qaBaseColumns: string[];
  qaHeatAttributes: string[];
  visibleQaColumns: string[];
  dictionary: AttributeDefinition[];
  qaStage: string;
  qaSearch: string;
  qaFamily: string;
  qaEvidence: string;
  qaMinScore: string;
  qaColumnsOpen: boolean;
  qaSelectedCell: SelectedQaCell | null;
  heatmapFullscreen: boolean;
  heatmapFullscreenError: string;
  heatmapRef: RefObject<HTMLElement | null>;
  getAttributeFamily: (name: string) => string;
  onQaStageChange: (value: string) => void;
  onQaSearchChange: (value: string) => void;
  onQaFamilyChange: (value: string) => void;
  onQaEvidenceChange: (value: string) => void;
  onQaMinScoreChange: (value: string) => void;
  onToggleColumnsOpen: () => void;
  onVisibleColumnsChange: (columns: string[]) => void;
  onSelectCell: (cell: SelectedQaCell | null) => void;
  onToggleFullscreen: () => void;
  onClearFilters: () => void;
}

export function QaScoringTab({
  qa,
  filteredQa,
  qaColumns,
  qaBaseColumns,
  qaHeatAttributes,
  visibleQaColumns,
  dictionary,
  qaStage,
  qaSearch,
  qaFamily,
  qaEvidence,
  qaMinScore,
  qaColumnsOpen,
  qaSelectedCell,
  heatmapFullscreen,
  heatmapFullscreenError,
  heatmapRef,
  getAttributeFamily,
  onQaStageChange,
  onQaSearchChange,
  onQaFamilyChange,
  onQaEvidenceChange,
  onQaMinScoreChange,
  onToggleColumnsOpen,
  onVisibleColumnsChange,
  onSelectCell,
  onToggleFullscreen,
  onClearFilters,
}: QaScoringTabProps) {
  const populatedCount = filteredQa.reduce(
    (sum, row) =>
      sum + qaHeatAttributes.filter((col) => typeof row[col] === 'number').length,
    0
  );

  return (
    <>
      <div className="explorerStats">
        <div>
          <span>Question-answer rows</span>
          <b>
            {filteredQa.length} / {qa.length}
          </b>
        </div>
        <div>
          <span>Source columns</span>
          <b>{qaColumns.length}</b>
        </div>
        <div>
          <span>Attributes in heatmap</span>
          <b>{qaHeatAttributes.length}</b>
        </div>
        <div>
          <span>Populated score cells</span>
          <b>{populatedCount.toLocaleString()}</b>
        </div>
      </div>

      <section
        ref={heatmapRef}
        className={`panel tablePanel qaSheetPanel${heatmapFullscreen ? ' qaSheetFullscreen' : ''}`}
      >
        <div className="panelHead">
          <div>
            <h2>QA Scoring · semantic score heatmap</h2>
            <p>
              Each cell is an answer-to-attribute score. Select a cell to
              inspect the exact value; blanks mean no evidence.
            </p>
          </div>
          <div className="qaHeadActions">
            <button
              className="outlineButton"
              aria-label={
                heatmapFullscreen
                  ? 'Exit full screen'
                  : 'View heatmap full screen'
              }
              title={
                heatmapFullscreen
                  ? 'Exit full screen'
                  : 'View heatmap full screen'
              }
              onClick={onToggleFullscreen}
            >
              {heatmapFullscreen ? (
                <Minimize2 size={15} />
              ) : (
                <Maximize2 size={15} />
              )}
              <span>{heatmapFullscreen ? 'Exit full screen' : 'Full screen'}</span>
            </button>
            <button
              className="outlineButton"
              onClick={() =>
                downloadCSV(
                  filteredQa.map((row) =>
                    Object.fromEntries(qaColumns.map((col) => [col, row[col] ?? '']))
                  ),
                  'qa-scoring-heatmap-filtered.csv'
                )
              }
            >
              <Download size={15} /> Export filtered CSV
            </button>
            <button className="outlineButton" onClick={onToggleColumnsOpen}>
              <Layers3 size={15} />
              {qaColumnsOpen ? 'Close columns' : 'Choose columns'}
            </button>
          </div>
        </div>

        {heatmapFullscreenError && (
          <div className="authError qaFullscreenError" role="alert">
            {heatmapFullscreenError}
          </div>
        )}

        <div className="filters qaFilters">
          <label className="searchBox">
            <Search size={16} />
            <input
              value={qaSearch}
              onChange={(e) => onQaSearchChange(e.target.value)}
              placeholder="Search question, answer, attribute or value…"
            />
            <kbd>⌕</kbd>
          </label>
          <select
            aria-label="Filter journey stage"
            className="filterSelect"
            value={qaStage}
            onChange={(e) => onQaStageChange(e.target.value)}
          >
            <option>All stages</option>
            {[...new Set(qa.map((row) => row.journey_stage))].sort().map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Filter attribute family"
            className="filterSelect"
            value={qaFamily}
            onChange={(e) => onQaFamilyChange(e.target.value)}
          >
            <option>All families</option>
            {[...new Set(dictionary.map((d) => d.attribute_family))]
              .sort()
              .map((fam) => (
                <option key={fam}>{fam}</option>
              ))}
          </select>
          <select
            aria-label="Filter evidence direction"
            className="filterSelect"
            value={qaEvidence}
            onChange={(e) => onQaEvidenceChange(e.target.value)}
          >
            <option>All evidence</option>
            <option>Positive</option>
            <option>Negative</option>
            <option>Neutral</option>
          </select>
          <label className="qaMinFilter">
            Minimum |score|{' '}
            <select
              className="filterSelect"
              value={qaMinScore}
              onChange={(e) => onQaMinScoreChange(e.target.value)}
            >
              <option value="0">0.00</option>
              <option value="0.25">0.25</option>
              <option value="0.5">0.50</option>
              <option value="0.75">0.75</option>
              <option value="1">1.00</option>
            </select>
          </label>
          <button className="clearButton" onClick={onClearFilters}>
            <X size={14} /> Clear filters
          </button>
        </div>

        {qaColumnsOpen && (
          <div className="qaColumnPicker">
            <div className="qaPickerTop">
              <div>
                <b>Heatmap attributes</b>
                <small>
                  Choose which of the workbook&apos;s semantic attribute columns
                  appear as heatmap columns. The eight metadata fields remain
                  available in the row context.
                </small>
              </div>
              <div>
                <button
                  className="textButton"
                  onClick={() => onVisibleColumnsChange([...qaColumns])}
                >
                  Show all columns
                </button>
                <button
                  className="textButton"
                  onClick={() => onVisibleColumnsChange(qaBaseColumns)}
                >
                  Metadata only
                </button>
              </div>
            </div>
            <div className="qaCheckGrid">
              {qaColumns.map((col) => (
                <label key={col}>
                  <input
                    type="checkbox"
                    checked={visibleQaColumns.includes(col)}
                    onChange={(e) =>
                      onVisibleColumnsChange(
                        e.target.checked
                          ? [...visibleQaColumns, col]
                          : visibleQaColumns.filter((item) => item !== col)
                      )
                    }
                  />
                  <span>{col}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="qaHeatLegend">
          <span>
            <i className="heatNeg" /> Negative evidence <b>−1</b>
          </span>
          <span>
            <i className="heatMid" /> Neutral <b>0</b>
          </span>
          <span>
            <i className="heatPos" /> Positive evidence <b>+1</b>
          </span>
          <span>
            <i className="heatMissing" /> No evidence
          </span>
          <small>
            Color intensity reflects score magnitude; the value is printed in
            each populated cell.
          </small>
        </div>

        <div className="tableMeta">
          Showing <b>{filteredQa.length}</b> of {qa.length} answer rows ·{' '}
          <b>{qaHeatAttributes.length}</b> attribute columns{' '}
          <span>
            Use filters to focus the matrix; export retains all 50 source
            columns.
          </span>
        </div>

        <div className="tableScroll qaHeatScroll">
          <table className="qaHeatTable">
            <thead>
              <tr>
                <th className="heatSticky heatId">Question ID</th>
                <th className="heatSticky heatQuestion">Question / answer</th>
                <th className="heatStage">Journey stage</th>
                <th className="heatAction">Next-best action</th>
                <th className="heatConfidence">Confidence</th>
                <th className="heatConfidence">Specificity</th>
                {qaHeatAttributes.map((col) => (
                  <th key={col} title={`${col} · ${getAttributeFamily(col)}`}>
                    <span>{col}</span>
                    <small>{getAttributeFamily(col)}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredQa.map((row, idx) => (
                <tr key={row.answer_id || idx}>
                  <td className="heatSticky heatId">
                    <b>{row.question_id}</b>
                    <small>{row.answer_id}</small>
                  </td>
                  <td className="heatSticky heatQuestion">
                    <b>{row.question}</b>
                    <span>{row.answer}</span>
                  </td>
                  <td>
                    <span className="stagePill">{row.journey_stage}</span>
                  </td>
                  <td className="heatAction">{row.next_best_action}</td>
                  <td className="heatMetaNum">
                    {typeof row.confidence_score === 'number'
                      ? row.confidence_score.toFixed(2)
                      : '—'}
                  </td>
                  <td className="heatMetaNum">
                    {typeof row.specificity_score === 'number'
                      ? row.specificity_score.toFixed(2)
                      : '—'}
                  </td>
                  {qaHeatAttributes.map((col) => {
                    const value = row[col];
                    const numeric = typeof value === 'number';
                    const passes =
                      numeric &&
                      Math.abs(value) >= Number(qaMinScore) &&
                      (qaEvidence === 'All evidence' ||
                        (qaEvidence === 'Positive'
                          ? value > 0
                          : qaEvidence === 'Negative'
                            ? value < 0
                            : value === 0));

                    let bg = '#f4f6f9';
                    let fg = '#9aa5b4';
                    if (passes) {
                      const alpha = Math.min(0.92, Math.abs(value) * 0.82 + 0.1);
                      if (value > 0) {
                        bg = `rgba(22,163,104,${alpha})`;
                        fg = value >= 0.65 ? '#fff' : '#145c3b';
                      } else if (value < 0) {
                        bg = `rgba(225,75,67,${alpha})`;
                        fg = value <= -0.65 ? '#fff' : '#842d29';
                      } else {
                        bg = '#e8edf3';
                        fg = '#586579';
                      }
                    }

                    const isSelected =
                      qaSelectedCell?.answer_id === row.answer_id &&
                      qaSelectedCell?.attribute === col;

                    return (
                      <td
                        key={col}
                        className={`heatCell ${isSelected ? 'heatSelected' : ''}`}
                      >
                        <button
                          type="button"
                          className={`heatValue ${!numeric ? 'heatEmpty' : ''}`}
                          style={{ background: bg, color: fg }}
                          disabled={!numeric}
                          title={
                            numeric
                              ? `${col}: ${value.toFixed(2)} · ${getAttributeFamily(col)}`
                              : `${col}: no evidence`
                          }
                          onClick={() =>
                            numeric &&
                            onSelectCell({
                              answer_id: row.answer_id,
                              question_id: row.question_id,
                              question: row.question,
                              answer: row.answer,
                              attribute: col,
                              family: getAttributeFamily(col),
                              value,
                              stage: row.journey_stage,
                            })
                          }
                        >
                          {numeric && passes
                            ? value.toFixed(2)
                            : numeric
                              ? 'Filtered'
                              : '—'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {filteredQa.length === 0 && (
            <div className="emptyState">
              No rows match these filters. Try clearing a filter or lowering the
              minimum score.
            </div>
          )}
        </div>

        {qaSelectedCell && (
          <div className="qaCellDetail">
            <div>
              <span className="eyebrow">SELECTED SCORE CELL</span>
              <h3>{qaSelectedCell.attribute}</h3>
              <p>
                {qaSelectedCell.question_id} · {qaSelectedCell.question}
              </p>
              <small>
                Answer: {qaSelectedCell.answer} · Stage: {qaSelectedCell.stage}{' '}
                · Family: {qaSelectedCell.family}
              </small>
            </div>
            <div
              className={`qaDetailValue ${
                qaSelectedCell.value > 0
                  ? 'qaDetailPositive'
                  : qaSelectedCell.value < 0
                    ? 'qaDetailNegative'
                    : ''
              }`}
            >
              {qaSelectedCell.value.toFixed(2)}
            </div>
            <button
              className="iconButton"
              aria-label="Close selected cell details"
              onClick={() => onSelectCell(null)}
            >
              <X size={17} />
            </button>
          </div>
        )}

        <div className="qaFootnote">
          <span>
            <i className="qaLegendDot positiveDot" /> Positive score
          </span>
          <span>
            <i className="qaLegendDot negativeDot" /> Negative score
          </span>
          <span>
            <i className="qaLegendDot blankDot" /> Blank = no evidence
          </span>
          <span>
            Click any populated heatmap cell for details. Fixed
            question/answer columns stay visible while scrolling.
          </span>
        </div>
      </section>
    </>
  );
}
