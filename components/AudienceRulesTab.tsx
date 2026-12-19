'use client';

import { ChevronDown, Target } from 'lucide-react';
import type { AudienceRule } from '@/lib/types';

interface AudienceRulesTabProps {
  visibleAudiences: AudienceRule[];
  hasGeneratedData: boolean;
  audienceBusy: boolean;
  audienceError: string;
  ruleOpen: string | null;
  onToggleRule: (audienceName: string) => void;
  onRetry: () => void;
  onInspectAttribute: (attributeName: string) => void;
}

export function AudienceRulesTab({
  visibleAudiences,
  hasGeneratedData,
  audienceBusy,
  audienceError,
  ruleOpen,
  onToggleRule,
  onRetry,
  onInspectAttribute,
}: AudienceRulesTabProps) {
  return (
    <>
      <div className="ruleIntro">
        <div className="ruleIntroIcon">
          <Target size={23} />
        </div>
        <div>
          <b>
            {hasGeneratedData
              ? audienceBusy
                ? 'Generating audience definitions…'
                : `${visibleAudiences.length} AI-generated audience definitions`
              : '8 starter audience definitions · Boolean-style logic'}
          </b>
          <p>
            {hasGeneratedData
              ? 'Rules are based on the generated semantic score evidence. They are candidate definitions for evaluation against aggregated customer profiles, not measured audience memberships or sizes.'
              : 'Each starter audience combines three attribute conditions. Thresholds should be validated against aggregated customer profiles and business outcomes.'}
          </p>
        </div>
      </div>

      {audienceError && (
        <div className="inputError" role="alert">
          Could not generate audience rules: {audienceError}{' '}
          <button
            className="inputSecondaryButton"
            type="button"
            disabled={audienceBusy}
            onClick={onRetry}
          >
            {audienceBusy ? 'Retrying…' : 'Retry'}
          </button>
        </div>
      )}

      {audienceBusy && (
        <div className="emptyState" role="status">
          Creating 7–8 audience definitions from the scored attributes…
        </div>
      )}

      {visibleAudiences.length > 0 && (
        <div className="ruleGrid">
          {visibleAudiences.map((audience) => {
            const isOpen = ruleOpen === audience.audience_name;
            return (
              <article
                className={`ruleCard ${isOpen ? 'ruleSelected' : ''}`}
                key={audience.audience_name}
              >
                <div className="ruleCardTop">
                  <span className="priority">PRIORITY {audience.priority}</span>
                  <button
                    className="iconButton"
                    onClick={() => onToggleRule(audience.audience_name)}
                  >
                    <ChevronDown size={17} />
                  </button>
                </div>
                <h2>{audience.audience_name}</h2>
                <p className="rulePurpose">{audience.business_purpose}</p>
                <div className="ruleConditions">
                  <div className="andLabel">ALL CONDITIONS MUST MATCH</div>
                  {[1, 2, 3].map((num) => (
                    <div className="condition" key={num}>
                      <span className="conditionNum">{num}</span>
                      <span>{String(audience[`rule_${num}_attribute`])}</span>
                      <b>
                        {String(audience[`operator_${num}`])}{' '}
                        {Number(audience[`threshold_${num}`]).toFixed(2)}
                      </b>
                    </div>
                  ))}
                </div>
                <div className="activation">
                  <span>RECOMMENDED ACTIVATION</span>
                  <b>{audience.recommended_activation}</b>
                </div>
                {isOpen && (
                  <div className="ruleDetail">
                    <b>Rule interpretation</b>
                    <p>
                      Evaluate the three listed attribute scores against their
                      thresholds using the model&apos;s aggregated customer
                      profile. Missing evidence should remain distinct from a
                      zero score.
                    </p>
                    <button
                      className="textButton"
                      onClick={() =>
                        onInspectAttribute(audience.rule_1_attribute)
                      }
                    >
                      Inspect first attribute ↗
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
