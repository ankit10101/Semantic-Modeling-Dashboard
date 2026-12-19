'use client';

import { Download, Search } from 'lucide-react';
import { downloadCSV, FAMILY_COLORS } from '@/lib/constants';
import type { AttributeDefinition } from '@/lib/types';

interface AttributeDictionaryTabProps {
  dictionary: AttributeDefinition[];
  filteredDictionary: AttributeDefinition[];
  familyCount: number;
  query: string;
  family: string;
  onQueryChange: (value: string) => void;
  onFamilyChange: (value: string) => void;
}

export function AttributeDictionaryTab({
  dictionary,
  filteredDictionary,
  familyCount,
  query,
  family,
  onQueryChange,
  onFamilyChange,
}: AttributeDictionaryTabProps) {
  return (
    <>
      <div className="dictionaryTop">
        <div className="dictionaryStats">
          <span>Taxonomy coverage</span>
          <b>{dictionary.length} attributes</b>
          <small>Organised into {familyCount} families</small>
        </div>
        <label className="searchBox">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search attribute, definition or use…"
          />
        </label>
        <select
          className="filterSelect"
          value={family}
          onChange={(e) => onFamilyChange(e.target.value)}
        >
          <option>All families</option>
          {[...new Set(dictionary.map((d) => d.attribute_family))]
            .sort()
            .map((fam) => (
              <option key={fam}>{fam}</option>
            ))}
        </select>
        <button
          className="outlineButton"
          onClick={() =>
            downloadCSV(
              filteredDictionary as unknown as Record<string, unknown>[],
              'attribute-dictionary.csv'
            )
          }
        >
          <Download size={15} /> Export
        </button>
      </div>

      <section className="panel tablePanel">
        <div className="tableMeta">
          Showing <b>{filteredDictionary.length}</b> of {dictionary.length}{' '}
          attributes
        </div>
        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                <th>Attribute name</th>
                <th>Attribute family</th>
                <th>Definition</th>
                <th>Audience use</th>
                <th>Score interpretation</th>
              </tr>
            </thead>
            <tbody>
              {filteredDictionary.map((attr) => (
                <tr key={attr.attribute_name}>
                  <td>
                    <b>{attr.attribute_name}</b>
                  </td>
                  <td>
                    <span className="familyPill">
                      <i
                        style={{
                          background:
                            FAMILY_COLORS[attr.attribute_family] || '#64748b',
                        }}
                      />
                      {attr.attribute_family}
                    </span>
                  </td>
                  <td className="definitionCell">{attr.definition}</td>
                  <td className="definitionCell">{attr.audience_use}</td>
                  <td className="definitionCell">{attr.score_interpretation}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredDictionary.length === 0 && (
            <div className="emptyState">No attributes found.</div>
          )}
        </div>
      </section>
    </>
  );
}
