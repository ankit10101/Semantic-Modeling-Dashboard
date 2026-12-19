'use client';

import {
  ArrowUpRight,
  CheckCircle2,
  CircleHelp,
  Download,
  FileSpreadsheet,
  Layers3,
  Upload,
} from 'lucide-react';
import type { QuestionAnswerInput } from '@/lib/inputCsv';
import type { BackendStatus } from '@/lib/types';

interface DataInputViewProps {
  backendStatus: BackendStatus;
  inputRows: QuestionAnswerInput[];
  inputFileName: string;
  inputError: string;
  inputBusy: boolean;
  scoringBusy: boolean;
  onFileSelected: (file: File | null) => void;
  onUseSample: () => void;
  onSignOut: () => void;
  onContinue: () => void;
}

export function DataInputView({
  backendStatus,
  inputRows,
  inputFileName,
  inputError,
  inputBusy,
  scoringBusy,
  onFileSelected,
  onUseSample,
  onSignOut,
  onContinue,
}: DataInputViewProps) {
  const statusText =
    backendStatus === 'online'
      ? 'Backend online'
      : backendStatus === 'offline'
        ? 'Backend unavailable'
        : 'Checking backend…';

  return (
    <main className="inputShell">
      <header className="inputHeader">
        <div className="inputBrand">
          <span className="inputBrandMark">
            <Layers3 size={20} />
          </span>
          Audience Intelligence
        </div>
        <div className="inputHeaderActions">
          <span
            className={`backendStatus backendStatus-${backendStatus}`}
            role="status"
            aria-live="polite"
          >
            <i aria-hidden="true" />
            {statusText}
          </span>
          <span className="inputStep">Step 2 of 2 · Data input</span>
        </div>
      </header>

      <div className="inputContent">
        <div className="inputIntro">
          <div className="eyebrow">
            <FileSpreadsheet size={13} /> QUESTION-ANSWER INPUT
          </div>
          <h1>Load your question and answer CSV</h1>
          <p>
            Upload the input file to continue to the dashboard, or load the
            included sample file. Your CSV should contain one row for each
            available answer.
          </p>
        </div>

        <div className="inputGrid">
          <section className="inputCard">
            <h2>Choose your input</h2>
            <p>
              Select a CSV from your device or try the included sample dataset
              to preview the flow.
            </p>
            <label className="uploadDrop" htmlFor="question-answer-upload">
              <span className="uploadIcon">
                <Upload size={19} />
              </span>
              <b>{inputBusy ? 'Reading CSV…' : 'Choose a CSV file to upload'}</b>
              <span>CSV format · headers required · one answer per row</span>
              <input
                id="question-answer-upload"
                type="file"
                accept=".csv,text/csv"
                disabled={inputBusy || scoringBusy}
                onChange={(event) => {
                  onFileSelected(event.currentTarget.files?.[0] ?? null);
                  event.currentTarget.value = '';
                }}
              />
            </label>
            <div className="inputDivider">OR</div>
            <div className="sampleButtonGroup">
              <button
                className="sampleButton"
                type="button"
                onClick={onUseSample}
                disabled={inputBusy || scoringBusy}
              >
                <FileSpreadsheet size={15} />
                {inputBusy ? 'Loading sample…' : 'Use sample data'}
              </button>
            </div>
            <div className="inputNotice">
              <CircleHelp size={15} />
              Continuing sends the question and answer text to your configured
              Azure AI Foundry model to generate semantic scores. Review
              generated scores as model-produced estimates.
            </div>
            {inputError && (
              <div className="inputError" role="alert">
                {inputError}
              </div>
            )}
          </section>

          <section className="schemaCard">
            <h2>Reference schema</h2>
            <p>Include these four headers exactly. CSV column order can vary.</p>
            <div className="schemaTableWrap">
              <table className="schemaTable">
                <thead>
                  <tr>
                    <th>Column</th>
                    <th>Description</th>
                    <th>Example</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>question_id</code>
                    </td>
                    <td>Stable question identifier</td>
                    <td>Q01</td>
                  </tr>
                  <tr>
                    <td>
                      <code>question</code>
                    </td>
                    <td>Question shown to the respondent</td>
                    <td>What are you most interested in?</td>
                  </tr>
                  <tr>
                    <td>
                      <code>answer_id</code>
                    </td>
                    <td>Unique answer option identifier</td>
                    <td>Q01_A1</td>
                  </tr>
                  <tr>
                    <td>
                      <code>answer</code>
                    </td>
                    <td>Answer option text</td>
                    <td>I am ready to get started now.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="schemaFoot">
              Use one row per answer option. Quote values containing commas or
              line breaks, and escape quotes by doubling them.
            </div>
            <div className="sampleDownloads">
              <a
                className="inputSecondaryButton"
                href="/question_answer_input.csv"
                download="question_answer_input.csv"
              >
                <Download size={14} />
                Download sample CSV
              </a>
            </div>
          </section>
        </div>

        {inputRows.length > 0 && (
          <section className="inputPreview">
            <div className="inputPreviewHead">
              <div>
                <h2>Input ready · {inputFileName}</h2>
                <p>
                  {inputRows.length} question-answer rows validated. Previewing
                  up to 5 rows.
                </p>
              </div>
              <span className="inputReady">
                <CheckCircle2 size={15} />
                Valid CSV
              </span>
            </div>
            <div className="schemaTableWrap">
              <table className="schemaTable">
                <thead>
                  <tr>
                    <th>Question ID</th>
                    <th>Question</th>
                    <th>Answer ID</th>
                    <th>Answer</th>
                  </tr>
                </thead>
                <tbody>
                  {inputRows.slice(0, 5).map((row, index) => (
                    <tr key={`${row.answer_id}-${index}`}>
                      <td>{row.question_id}</td>
                      <td>{row.question}</td>
                      <td>{row.answer_id}</td>
                      <td>{row.answer}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <div className="inputActions">
          <button
            className="inputSecondaryButton"
            type="button"
            onClick={onSignOut}
          >
            Sign out
          </button>
          <button
            className="inputContinue"
            type="button"
            disabled={!inputRows.length || inputBusy || scoringBusy}
            onClick={onContinue}
          >
            {scoringBusy
              ? 'Generating semantic scores…'
              : 'Generate scores and continue'}{' '}
            {scoringBusy ? (
              <span className="inputSpinner" aria-hidden="true" />
            ) : (
              <ArrowUpRight size={15} />
            )}
          </button>
        </div>
      </div>
    </main>
  );
}
