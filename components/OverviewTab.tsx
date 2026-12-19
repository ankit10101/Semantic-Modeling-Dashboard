'use client';

import {
  ArrowUpRight,
  Boxes,
  CircleHelp,
  FileSpreadsheet,
  Gauge,
  GitBranch,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FAMILY_COLORS, STAGE_COLORS } from '@/lib/constants';
import type {
  AttributeDefinition,
  AudienceRule,
  MappingRow,
  QaScoringRow,
  TabName,
} from '@/lib/types';

interface OverviewTabProps {
  inputCount: number;
  inputFileName: string;
  mapping: MappingRow[];
  dictionary: AttributeDefinition[];
  familyCounts: Record<string, number>;
  chartData: Array<{ name: string; count: number; fullName: string }>;
  stageData: Array<{ name: string; value: number }>;
  qa: QaScoringRow[];
  visibleAudiences: AudienceRule[];
  starterAudiences: AudienceRule[];
  hasGeneratedData: boolean;
  onSelectTab: (tab: TabName) => void;
  onOpenRule: (audienceName: string) => void;
}

export function OverviewTab({
  inputCount,
  inputFileName,
  mapping,
  dictionary,
  familyCounts,
  chartData,
  stageData,
  qa,
  visibleAudiences,
  starterAudiences,
  hasGeneratedData,
  onSelectTab,
  onOpenRule,
}: OverviewTabProps) {
  return (
    <>
      <div className="kpiGrid">
        <div className="kpi">
          <div className="kpiTop">
            <span>Question-answer pairs</span>
            <FileSpreadsheet size={17} />
          </div>
          <div className="kpiValue">{inputCount}</div>
          <div className="kpiFoot">
            <span className="positive">
              <ArrowUpRight size={14} /> Input loaded
            </span>
            {inputFileName}
          </div>
        </div>
        <div className="kpi">
          <div className="kpiTop">
            <span>Semantic mappings</span>
            <GitBranch size={17} />
          </div>
          <div className="kpiValue">{mapping.length}</div>
          <div className="kpiFoot">
            One answer can map to multiple attributes
          </div>
        </div>
        <div className="kpi">
          <div className="kpiTop">
            <span>Defined attributes</span>
            <Boxes size={17} />
          </div>
          <div className="kpiValue">{dictionary.length}</div>
          <div className="kpiFoot">
            Across <b>{Object.keys(familyCounts).length}</b> attribute families
          </div>
        </div>
        <div className="kpi">
          <div className="kpiTop">
            <span>
              {hasGeneratedData ? 'Generated audiences' : 'Starter audiences'}
            </span>
            <Users size={17} />
          </div>
          <div className="kpiValue">{visibleAudiences.length}</div>
          <div className="kpiFoot">
            {hasGeneratedData
              ? 'AI-generated candidate rule segments'
              : 'Rule-based activation segments'}
          </div>
        </div>
      </div>

      <div className="gridTwo">
        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Attribute taxonomy</h2>
              <p>How the model groups customer signals</p>
            </div>
            <button
              className="textButton"
              onClick={() => onSelectTab('Attribute dictionary')}
            >
              Explore dictionary ↗
            </button>
          </div>
          <div className="chartWrap">
            <ResponsiveContainer width="100%" height={265}>
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ left: 6, right: 20, top: 4, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#e8edf4"
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#7b8798' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="fullName"
                  width={168}
                  tick={{ fontSize: 11, fill: '#526176' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f4f7fb' }}
                  contentStyle={{
                    border: '1px solid #e5eaf1',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Attributes"
                  radius={[0, 5, 5, 0]}
                  barSize={19}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.fullName}
                      fill={FAMILY_COLORS[entry.fullName] || '#64748b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="familyLegend">
            {chartData.slice(0, 4).map((entry) => (
              <span key={entry.fullName}>
                <i
                  style={{
                    background: FAMILY_COLORS[entry.fullName] || '#64748b',
                  }}
                />
                {entry.fullName}
                <b>{entry.count}</b>
              </span>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Journey stage distribution</h2>
              <p>Answer options by intended journey stage</p>
            </div>
            <span className="subtleBadge">{qa.length} answers</span>
          </div>
          <div className="donutArea">
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie
                  data={stageData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={3}
                  stroke="#fff"
                  strokeWidth={3}
                >
                  {stageData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={STAGE_COLORS[idx % STAGE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    border: '1px solid #e5eaf1',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="donutCenter">
              <b>{qa.length}</b>
              <span>answer options</span>
            </div>
          </div>
          <div className="stageLegend">
            {stageData.map((entry, idx) => (
              <div key={entry.name}>
                <span>
                  <i
                    style={{
                      background: STAGE_COLORS[idx % STAGE_COLORS.length],
                    }}
                  />
                  {entry.name}
                </span>
                <b>{entry.value}</b>
                <small>{Math.round((entry.value / qa.length) * 100)}%</small>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel flowPanel">
        <div className="panelHead">
          <div>
            <h2>How the model works</h2>
            <p>A traceable path from a response to a stakeholder action</p>
          </div>
          <span className="subtleBadge">End-to-end logic</span>
        </div>
        <div className="flow">
          <div className="flowStep">
            <span className="flowIcon blue">
              <CircleHelp size={19} />
            </span>
            <small>01 · INPUT</small>
            <b>Question &amp; answer</b>
            <p>Capture the selected response from a customer questionnaire.</p>
          </div>
          <div className="flowArrow">→</div>
          <div className="flowStep">
            <span className="flowIcon teal">
              <GitBranch size={19} />
            </span>
            <small>02 · INTERPRET</small>
            <b>Semantic attributes</b>
            <p>Map the response to one or more attributes with signed scores.</p>
          </div>
          <div className="flowArrow">→</div>
          <div className="flowStep">
            <span className="flowIcon purple">
              <Gauge size={19} />
            </span>
            <small>03 · AGGREGATE</small>
            <b>Evidence-weighted profile</b>
            <p>Combine answered signals using confidence and recency weights.</p>
          </div>
          <div className="flowArrow">→</div>
          <div className="flowStep">
            <span className="flowIcon orange">
              <Target size={19} />
            </span>
            <small>04 · ACTIVATE</small>
            <b>Audience &amp; next action</b>
            <p>Apply audience rules to guide relevant content and journeys.</p>
          </div>
        </div>
      </section>

      <div className="bottomGrid">
        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Audience activation shortlist</h2>
              <p>Starter rules prioritised for business use</p>
            </div>
            <button
              className="textButton"
              onClick={() => onSelectTab('Audience rules')}
            >
              View all ↗
            </button>
          </div>
          <div className="audienceMini">
            {starterAudiences.slice(0, 4).map((audience) => (
              <button
                className="audienceRow"
                key={audience.audience_name}
                onClick={() => onOpenRule(audience.audience_name)}
              >
                <span className="priority">P{audience.priority}</span>
                <span className="audienceName">
                  <b>{audience.audience_name}</b>
                  <small>{audience.business_purpose}</small>
                </span>
                <span className="rowArrow">↗</span>
              </button>
            ))}
          </div>
        </section>
        <section className="panel insightPanel">
          <div className="insightIcon">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="eyebrow">IMPORTANT CONTEXT</div>
            <h2>Scores are evidence, not probabilities</h2>
            <p>
              Scores are semantic estimates generated by Azure AI Foundry, not
              trained probabilities. Calibrate against downstream outcomes
              before predictive interpretation.
            </p>
            <button
              className="textButton"
              onClick={() => onSelectTab('Methodology')}
            >
              Review methodology ↗
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
