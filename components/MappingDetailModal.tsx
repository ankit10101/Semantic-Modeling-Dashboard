'use client';

import { X } from 'lucide-react';
import { scoreLabel } from '@/lib/constants';
import type { MappingRow } from '@/lib/types';

interface MappingDetailModalProps {
  mapping: MappingRow;
  onClose: () => void;
}

export function MappingDetailModal({
  mapping,
  onClose,
}: MappingDetailModalProps) {
  return (
    <div className="modalBackdrop" onClick={onClose}>
      <section className="detailModal" onClick={(e) => e.stopPropagation()}>
        <div className="modalHead">
          <div>
            <span className="eyebrow">MAPPING DETAIL</span>
            <h2>{mapping.attribute_name}</h2>
          </div>
          <button className="iconButton" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        <div className="detailQuestion">
          <small>{mapping.question_id} · QUESTION</small>
          <b>{mapping.question}</b>
          <span className="answerTag">Selected answer: {mapping.answer}</span>
        </div>
        <div className="detailScoreGrid">
          <div>
            <span>Semantic score</span>
            <b
              className={
                mapping.score > 0
                  ? 'positive'
                  : mapping.score < 0
                    ? 'negative'
                    : ''
              }
            >
              {scoreLabel(mapping.score)}
            </b>
          </div>
          <div>
            <span>Confidence</span>
            <b>{Math.round(mapping.confidence_score * 100)}%</b>
          </div>
          <div>
            <span>Specificity</span>
            <b>{Math.round(mapping.specificity_score * 100)}%</b>
          </div>
        </div>
        <div className="detailSection">
          <small>ATTRIBUTE FAMILY</small>
          <b>{mapping.attribute_family}</b>
        </div>
        <div className="detailSection">
          <small>DIRECTION</small>
          <b>{mapping.direction}</b>
        </div>
        <div className="detailSection">
          <small>NEXT-BEST ACTION</small>
          <b>{mapping.next_best_action}</b>
        </div>
        <div className="detailSection">
          <small>RATIONALE</small>
          <p>{mapping.rationale}</p>
        </div>
        <div className="modalFoot">
          <button className="exportTop" onClick={onClose}>
            Close details
          </button>
        </div>
      </section>
    </div>
  );
}
