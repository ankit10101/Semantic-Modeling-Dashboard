'use client';

import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import defaultDictionaryJson from '@/lib/data/attributeDictionary.json';
import audiencesJson from '@/lib/data/audienceRules.json';
import defaultMappingJson from '@/lib/data/longMapping.json';
import methodologyJson from '@/lib/data/methodology.json';
import defaultQaJson from '@/lib/data/qaScoring.json';
import { DUMMY_PASSWORD, DUMMY_USERNAME, downloadCSV } from '@/lib/constants';
import { parseQuestionAnswerCsv, type QuestionAnswerInput } from '@/lib/inputCsv';
import type {
  AttributeDefinition,
  AudienceRule,
  BackendStatus,
  GeneratedData,
  MappingRow,
  MethodologyItem,
  QaScoringRow,
  SelectedQaCell,
  TabName,
} from '@/lib/types';
import { AttributeDictionaryTab } from '@/components/AttributeDictionaryTab';
import { AudienceRulesTab } from '@/components/AudienceRulesTab';
import { DataInputView } from '@/components/DataInputView';
import { LoginView } from '@/components/LoginView';
import { MappingDetailModal } from '@/components/MappingDetailModal';
import { MethodologyTab } from '@/components/MethodologyTab';
import { OverviewTab } from '@/components/OverviewTab';
import { QaScoringTab } from '@/components/QaScoringTab';
import { ScoringExplorerTab } from '@/components/ScoringExplorerTab';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';

const defaultQa = defaultQaJson as unknown as QaScoringRow[];
const defaultMapping = defaultMappingJson as unknown as MappingRow[];
const defaultDictionary = defaultDictionaryJson as unknown as AttributeDefinition[];
const starterAudiences = audiencesJson as unknown as AudienceRule[];
const methodology = methodologyJson as unknown as MethodologyItem[];

const TAB_DESCRIPTIONS: Record<TabName, string> = {
  Overview:
    'A transparent view of how questionnaire answers translate into semantic attributes and activation-ready audience rules.',
  'QA Scoring':
    'Inspect the complete QA Scoring worksheet with all 50 columns, search, filters and export.',
  'Scoring explorer':
    'Explore answer-level semantic evidence, confidence and the next-best action.',
  'Audience rules':
    'Understand the starter audience definitions, decision criteria and recommended activation.',
  'Attribute dictionary':
    'Browse the shared taxonomy that gives each customer signal a consistent meaning.',
  Methodology:
    'Review the scoring assumptions, aggregation guidance and governance principles.',
};

export default function Home() {
  const [tab, setTab] = useState<TabName>('Overview');
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('All families');
  const [stage, setStage] = useState('All stages');
  const [direction, setDirection] = useState('All evidence');
  const [selected, setSelected] = useState<MappingRow | null>(null);
  const [ruleOpen, setRuleOpen] = useState<string | null>(null);

  const [qaStage, setQaStage] = useState('All stages');
  const [qaSearch, setQaSearch] = useState('');
  const [qaColumnsOpen, setQaColumnsOpen] = useState(false);
  const [visibleQaColumns, setVisibleQaColumns] = useState<string[]>(
    Object.keys(defaultQa[0] || {})
  );
  const [qaFamily, setQaFamily] = useState('All families');
  const [qaEvidence, setQaEvidence] = useState('All evidence');
  const [qaMinScore, setQaMinScore] = useState('0');
  const [qaSelectedCell, setQaSelectedCell] = useState<SelectedQaCell | null>(
    null
  );

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [inputRows, setInputRows] = useState<QuestionAnswerInput[]>([]);
  const [inputFileName, setInputFileName] = useState('');
  const [inputError, setInputError] = useState('');
  const [inputBusy, setInputBusy] = useState(false);
  const [scoringBusy, setScoringBusy] = useState(false);
  const [generatedData, setGeneratedData] = useState<GeneratedData | null>(null);
  const [generatedAudiences, setGeneratedAudiences] = useState<
    AudienceRule[] | null
  >(null);
  const [audienceBusy, setAudienceBusy] = useState(false);
  const [audienceError, setAudienceError] = useState('');
  const [dataInputComplete, setDataInputComplete] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');

  const [heatmapFullscreen, setHeatmapFullscreen] = useState(false);
  const [heatmapFullscreenError, setHeatmapFullscreenError] = useState('');
  const heatmapRef = useRef<HTMLElement | null>(null);

  const scoringApiBase = (
    process.env.NEXT_PUBLIC_SEMANTIC_SCORING_API_URL || 'http://127.0.0.1:8000'
  ).replace(/\/+$/, '');

  const dictionary = generatedData?.attributes ?? defaultDictionary;
  const qa = generatedData?.qa_scoring ?? defaultQa;
  const mapping = useMemo(
    () =>
      generatedData?.mapping ??
      defaultMapping.map((item) => {
        const rest = { ...item };
        delete rest.model_version;
        return rest;
      }),
    [generatedData]
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let controller: AbortController;

    const checkBackend = async () => {
      controller = new AbortController();
      try {
        const response = await fetch(`${scoringApiBase}/health`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const health = response.ok ? await response.json() : null;
        if (active) {
          setBackendStatus(health?.status === 'ok' ? 'online' : 'offline');
        }
      } catch {
        if (active) setBackendStatus('offline');
      } finally {
        if (active) timer = setTimeout(() => void checkBackend(), 10000);
      }
    };

    setBackendStatus('checking');
    void checkBackend();
    return () => {
      active = false;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [isAuthenticated, scoringApiBase]);

  useEffect(() => {
    const syncFullscreen = () =>
      setHeatmapFullscreen(document.fullscreenElement === heatmapRef.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () =>
      document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const toggleHeatmapFullscreen = async () => {
    setHeatmapFullscreenError('');
    try {
      if (document.fullscreenElement === heatmapRef.current) {
        await document.exitFullscreen();
      } else if (heatmapRef.current) {
        await heatmapRef.current.requestFullscreen();
      }
    } catch (error) {
      setHeatmapFullscreenError(
        error instanceof Error
          ? `Could not enter full screen: ${error.message}`
          : 'Could not change full-screen mode.'
      );
    }
  };

  const handleInputFile = async (file: File | null) => {
    if (!file) return;
    setInputError('');
    setInputRows([]);
    setInputFileName('');
    setInputBusy(true);
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        throw new Error('Choose a .csv file to continue.');
      }
      const rows = parseQuestionAnswerCsv(await file.text());
      setInputRows(rows);
      setInputFileName(file.name);
    } catch (error) {
      setInputError(
        error instanceof Error ? error.message : 'Unable to read this CSV file.'
      );
    } finally {
      setInputBusy(false);
    }
  };

  const handleUseSample = async () => {
    setInputError('');
    setInputRows([]);
    setInputFileName('');
    setInputBusy(true);
    try {
      const response = await fetch('/question_answer_input.csv');
      if (!response.ok) {
        throw new Error(`Sample CSV could not be loaded (HTTP ${response.status}).`);
      }
      const rows = parseQuestionAnswerCsv(await response.text());
      setInputRows(rows);
      setInputFileName('question_answer_input.csv');
    } catch (error) {
      setInputError(
        error instanceof Error
          ? error.message
          : 'Unable to load the sample CSV.'
      );
    } finally {
      setInputBusy(false);
    }
  };

  const generateAudienceRules = async (
    scoreRows: QaScoringRow[],
    attributes: AttributeDefinition[] = dictionary
  ) => {
    setGeneratedAudiences(null);
    setAudienceError('');
    setAudienceBusy(true);
    try {
      const attributeNames = attributes.map((item) => item.attribute_name);
      const requestRows = scoreRows.map((row) => ({
        answer_id: row.answer_id,
        confidence_score: row.confidence_score,
        attribute_scores: Object.fromEntries(
          attributeNames
            .filter((name) => typeof row[name] === 'number')
            .map((name) => [name, row[name]])
        ),
      }));
      const response = await fetch(`${scoringApiBase}/api/audiences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          score_rows: requestRows,
          attribute_dictionary: attributes,
        }),
      });
      const payload = await response.json().catch(() => null);
      const detail =
        typeof payload?.detail === 'string'
          ? payload.detail
          : Array.isArray(payload?.detail)
            ? payload.detail
                .map((item: { msg?: string }) => item.msg)
                .filter(Boolean)
                .join(' ')
            : null;
      if (!response.ok) {
        throw new Error(detail || `Audience API returned HTTP ${response.status}.`);
      }
      if (
        !Array.isArray(payload?.audiences) ||
        payload.audiences.length < 7 ||
        payload.audiences.length > 8
      ) {
        throw new Error('Audience API returned an invalid set of rules.');
      }
      setGeneratedAudiences(payload.audiences);
    } catch (error) {
      setAudienceError(
        error instanceof Error
          ? error.message
          : 'Could not generate audience rules.'
      );
    } finally {
      setAudienceBusy(false);
    }
  };

  const handleScoreAndContinue = async () => {
    setInputError('');
    setGeneratedAudiences(null);
    setAudienceError('');
    setScoringBusy(true);
    try {
      const response = await fetch(`${scoringApiBase}/api/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: inputRows }),
      });
      const payload = await response.json().catch(() => null);
      const detail =
        typeof payload?.detail === 'string'
          ? payload.detail
          : Array.isArray(payload?.detail)
            ? payload.detail
                .map((item: { msg?: string }) => item.msg)
                .filter(Boolean)
                .join(' ')
            : null;
      if (!response.ok) {
        throw new Error(detail || `Scoring API returned HTTP ${response.status}.`);
      }
      if (
        !Array.isArray(payload?.qa_scoring) ||
        !Array.isArray(payload?.mapping) ||
        !Array.isArray(payload?.attributes) ||
        payload.attributes.length < 30 ||
        payload.attributes.length > 40 ||
        payload.qa_scoring.length !== inputRows.length
      ) {
        throw new Error('Scoring API returned an invalid result.');
      }
      setGeneratedData(payload);
      setVisibleQaColumns(Object.keys(payload.qa_scoring[0]));
      setDataInputComplete(true);
      await generateAudienceRules(payload.qa_scoring, payload.attributes);
    } catch (error) {
      setInputError(
        error instanceof Error
          ? `Could not generate semantic scores: ${error.message}`
          : 'Could not generate semantic scores.'
      );
    } finally {
      setScoringBusy(false);
    }
  };

  const handleChangeDataset = () => {
    setDataInputComplete(false);
    setGeneratedData(null);
    setGeneratedAudiences(null);
    setAudienceBusy(false);
    setAudienceError('');
    setScoringBusy(false);
    setInputRows([]);
    setInputFileName('');
    setInputError('');
    setTab('Overview');
    setRuleOpen(null);
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setDataInputComplete(false);
    setGeneratedData(null);
    setGeneratedAudiences(null);
    setAudienceError('');
    setInputRows([]);
    setInputFileName('');
    setInputError('');
  };

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (username.trim() === DUMMY_USERNAME && password === DUMMY_PASSWORD) {
      setIsAuthenticated(true);
      setAuthError('');
      return;
    }
    setAuthError('Invalid username or password.');
  };

  const familyCounts = useMemo(
    () =>
      dictionary.reduce<Record<string, number>>((acc, item) => {
        acc[item.attribute_family] = (acc[item.attribute_family] || 0) + 1;
        return acc;
      }, {}),
    [dictionary]
  );

  const chartData = useMemo(
    () =>
      Object.entries(familyCounts)
        .map(([name, count]) => ({
          name: name.replace(' & ', ' &\n'),
          count,
          fullName: name,
        }))
        .sort((a, b) => b.count - a.count),
    [familyCounts]
  );

  const stageData = useMemo(() => {
    const counts: Record<string, number> = {};
    qa.forEach((row) => {
      counts[row.journey_stage] = (counts[row.journey_stage] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [qa]);

  const filteredMapping = useMemo(
    () =>
      mapping.filter(
        (row) =>
          (family === 'All families' || row.attribute_family === family) &&
          (stage === 'All stages' || row.journey_stage === stage) &&
          (direction === 'All evidence' || row.direction === direction) &&
          [
            row.question,
            row.answer,
            row.attribute_name,
            row.attribute_family,
            row.next_best_action,
            row.rationale,
          ]
            .join(' ')
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [mapping, family, stage, direction, query]
  );

  const filteredDictionary = useMemo(
    () =>
      dictionary.filter(
        (row) =>
          (family === 'All families' || row.attribute_family === family) &&
          [
            row.attribute_name,
            row.attribute_family,
            row.definition,
            row.audience_use,
          ]
            .join(' ')
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [family, query, dictionary]
  );

  const qaColumns = Object.keys(qa[0] || {});
  const qaBaseColumns = qaColumns.slice(0, 8);
  const qaAttributeColumns = qaColumns.slice(8);

  const getAttributeFamily = (name: string) =>
    dictionary.find((d) => d.attribute_name === name)?.attribute_family ||
    'Unclassified';

  const qaHeatAttributes = useMemo(
    () =>
      qaAttributeColumns.filter(
        (col) =>
          visibleQaColumns.includes(col) &&
          (qaFamily === 'All families' || getAttributeFamily(col) === qaFamily)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [qaAttributeColumns, visibleQaColumns, qaFamily, dictionary]
  );

  const filteredQa = useMemo(
    () =>
      qa.filter((row) => {
        const searchMatch = qaColumns.some((col) =>
          String(row[col] ?? '')
            .toLowerCase()
            .includes(qaSearch.toLowerCase())
        );
        const vals = qaAttributeColumns
          .map((col) => row[col])
          .filter((v): v is number => typeof v === 'number');
        const directionMatch =
          qaEvidence === 'All evidence' ||
          vals.some((v) =>
            qaEvidence === 'Positive'
              ? v > 0
              : qaEvidence === 'Negative'
                ? v < 0
                : v === 0
          );
        return (
          (qaStage === 'All stages' || row.journey_stage === qaStage) &&
          searchMatch &&
          directionMatch
        );
      }),
    [qa, qaStage, qaSearch, qaEvidence, qaColumns, qaAttributeColumns]
  );

  if (!isAuthenticated) {
    return (
      <LoginView
        username={username}
        password={password}
        authError={authError}
        onUsernameChange={setUsername}
        onPasswordChange={setPassword}
        onSubmit={handleLogin}
      />
    );
  }

  if (!dataInputComplete) {
    return (
      <DataInputView
        backendStatus={backendStatus}
        inputRows={inputRows}
        inputFileName={inputFileName}
        inputError={inputError}
        inputBusy={inputBusy}
        scoringBusy={scoringBusy}
        onFileSelected={(file) => void handleInputFile(file)}
        onUseSample={() => void handleUseSample()}
        onSignOut={handleSignOut}
        onContinue={() => void handleScoreAndContinue()}
      />
    );
  }

  const visibleAudiences = generatedData
    ? (generatedAudiences ?? [])
    : starterAudiences;

  return (
    <main className="shell">
      <Sidebar
        activeTab={tab}
        audienceCount={visibleAudiences.length}
        backendStatus={backendStatus}
        onSelectTab={(nextTab) => {
          setTab(nextTab);
          setQuery('');
        }}
      />

      <section className="mainArea">
        <Topbar
          activeTab={tab}
          backendStatus={backendStatus}
          onChangeDataset={handleChangeDataset}
          onExportMapping={() =>
            downloadCSV(
              mapping as unknown as Record<string, unknown>[],
              'semantic-audience-mapping.csv'
            )
          }
        />

        <div className="content">
          <div className="pageIntro">
            <div>
              <div className="eyebrow">
                <Sparkles size={13} /> SEMANTIC AUDIENCE MODEL
              </div>
              <h1>
                {tab === 'Overview'
                  ? 'From customer signals to actionable audiences'
                  : tab}
              </h1>
              <p>{TAB_DESCRIPTIONS[tab]}</p>
            </div>
            <div className="updated">
              <span className="pulse" /> AI SCORES GENERATED{' '}
              <small>Input: {inputFileName}</small>
            </div>
          </div>

          {tab === 'Overview' && (
            <OverviewTab
              inputCount={inputRows.length}
              inputFileName={inputFileName}
              mapping={mapping}
              dictionary={dictionary}
              familyCounts={familyCounts}
              chartData={chartData}
              stageData={stageData}
              qa={qa}
              visibleAudiences={visibleAudiences}
              starterAudiences={starterAudiences}
              hasGeneratedData={Boolean(generatedData)}
              onSelectTab={setTab}
              onOpenRule={(audienceName) => {
                setRuleOpen(audienceName);
                setTab('Audience rules');
              }}
            />
          )}

          {tab === 'QA Scoring' && (
            <QaScoringTab
              qa={qa}
              filteredQa={filteredQa}
              qaColumns={qaColumns}
              qaBaseColumns={qaBaseColumns}
              qaHeatAttributes={qaHeatAttributes}
              visibleQaColumns={visibleQaColumns}
              dictionary={dictionary}
              qaStage={qaStage}
              qaSearch={qaSearch}
              qaFamily={qaFamily}
              qaEvidence={qaEvidence}
              qaMinScore={qaMinScore}
              qaColumnsOpen={qaColumnsOpen}
              qaSelectedCell={qaSelectedCell}
              heatmapFullscreen={heatmapFullscreen}
              heatmapFullscreenError={heatmapFullscreenError}
              heatmapRef={heatmapRef}
              getAttributeFamily={getAttributeFamily}
              onQaStageChange={setQaStage}
              onQaSearchChange={setQaSearch}
              onQaFamilyChange={setQaFamily}
              onQaEvidenceChange={setQaEvidence}
              onQaMinScoreChange={setQaMinScore}
              onToggleColumnsOpen={() => setQaColumnsOpen((prev) => !prev)}
              onVisibleColumnsChange={setVisibleQaColumns}
              onSelectCell={setQaSelectedCell}
              onToggleFullscreen={() => void toggleHeatmapFullscreen()}
              onClearFilters={() => {
                setQaSearch('');
                setQaStage('All stages');
                setQaFamily('All families');
                setQaEvidence('All evidence');
                setQaMinScore('0');
                setQaSelectedCell(null);
              }}
            />
          )}

          {tab === 'Scoring explorer' && (
            <ScoringExplorerTab
              mapping={mapping}
              filteredMapping={filteredMapping}
              query={query}
              family={family}
              stage={stage}
              direction={direction}
              onQueryChange={setQuery}
              onFamilyChange={setFamily}
              onStageChange={setStage}
              onDirectionChange={setDirection}
              onClearFilters={() => {
                setQuery('');
                setFamily('All families');
                setStage('All stages');
                setDirection('All evidence');
              }}
              onSelectMapping={setSelected}
            />
          )}

          {tab === 'Audience rules' && (
            <AudienceRulesTab
              visibleAudiences={visibleAudiences}
              hasGeneratedData={Boolean(generatedData)}
              audienceBusy={audienceBusy}
              audienceError={audienceError}
              ruleOpen={ruleOpen}
              onToggleRule={(name) =>
                setRuleOpen((prev) => (prev === name ? null : name))
              }
              onRetry={() =>
                generatedData &&
                void generateAudienceRules(generatedData.qa_scoring)
              }
              onInspectAttribute={(attrName) => {
                setTab('Attribute dictionary');
                setQuery(attrName);
                setFamily('All families');
              }}
            />
          )}

          {tab === 'Attribute dictionary' && (
            <AttributeDictionaryTab
              dictionary={dictionary}
              filteredDictionary={filteredDictionary}
              familyCount={Object.keys(familyCounts).length}
              query={query}
              family={family}
              onQueryChange={setQuery}
              onFamilyChange={setFamily}
            />
          )}

          {tab === 'Methodology' && (
            <MethodologyTab
              methodology={methodology}
              qa={qa}
              mapping={mapping}
              dictionary={dictionary}
              audiences={starterAudiences}
            />
          )}

          <footer>
            <span>
              SEMANTIC AUDIENCE MODEL <b>·</b> STAKEHOLDER VIEW
            </span>
            <span>Input · {inputFileName}</span>
          </footer>
        </div>
      </section>

      {selected && (
        <MappingDetailModal
          mapping={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </main>
  );
}
