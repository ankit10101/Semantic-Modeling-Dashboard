export interface QuestionAnswerInput {
  question_id: string;
  question: string;
  answer_id: string;
  answer: string;
}

const REQUIRED_HEADERS = ['question_id', 'question', 'answer_id', 'answer'];
const MAX_ANSWER_ROWS = 250;

function parseCsvRecords(contents: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let quoted = false;
  let quoteClosed = false;

  for (let index = 0; index < contents.length; index += 1) {
    const character = contents[index];

    if (quoted) {
      if (character === '"') {
        if (contents[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
          quoteClosed = true;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (
      quoteClosed &&
      character !== ',' &&
      character !== '\n' &&
      character !== '\r'
    ) {
      throw new Error('CSV contains unexpected characters after a quoted field.');
    }

    if (character === '"') {
      if (field.length > 0) {
        throw new Error('CSV contains a quote inside an unquoted field.');
      }
      quoted = true;
      quoteClosed = false;
    } else if (character === ',') {
      record.push(field);
      field = '';
      quoteClosed = false;
    } else if (character === '\n' || character === '\r') {
      record.push(field);
      if (record.some((value) => value.trim() !== '')) {
        records.push(record);
      }
      record = [];
      field = '';
      quoteClosed = false;
      if (character === '\r' && contents[index + 1] === '\n') {
        index += 1;
      }
    } else {
      field += character;
    }
  }

  if (quoted) {
    throw new Error('CSV contains an unclosed quoted field.');
  }

  record.push(field);
  if (record.some((value) => value.trim() !== '')) {
    records.push(record);
  }
  return records;
}

export function parseQuestionAnswerCsv(contents: string): QuestionAnswerInput[] {
  const records = parseCsvRecords(contents.replace(/^\uFEFF/, ''));
  const [headerRecord, ...dataRecords] = records;

  if (!headerRecord) {
    throw new Error('The CSV is empty. Add a header row and at least one question-answer row.');
  }

  const headers = headerRecord.map((header) => header.trim());
  if (
    headers.length !== REQUIRED_HEADERS.length ||
    REQUIRED_HEADERS.some((header) => !headers.includes(header))
  ) {
    throw new Error(`Use exactly these columns: ${REQUIRED_HEADERS.join(', ')}.`);
  }

  if (dataRecords.length === 0) {
    throw new Error('The CSV has headers but no question-answer rows.');
  }
  if (dataRecords.length > MAX_ANSWER_ROWS) {
    throw new Error(`The CSV has ${dataRecords.length} rows; the maximum is ${MAX_ANSWER_ROWS}.`);
  }

  const columnIndex = Object.fromEntries(
    REQUIRED_HEADERS.map((header) => [header, headers.indexOf(header)]),
  ) as Record<(typeof REQUIRED_HEADERS)[number], number>;

  const answerIds = new Set<string>();
  return dataRecords.map((record, rowIndex) => {
    if (record.length !== headers.length) {
      throw new Error(`Row ${rowIndex + 2} has ${record.length} columns; expected ${headers.length}.`);
    }

    const row: QuestionAnswerInput = {
      question_id: record[columnIndex.question_id].trim(),
      question: record[columnIndex.question].trim(),
      answer_id: record[columnIndex.answer_id].trim(),
      answer: record[columnIndex.answer].trim(),
    };

    const missingField = REQUIRED_HEADERS.find((header) => !row[header]);
    if (missingField) {
      throw new Error(`Row ${rowIndex + 2} is missing a value for "${missingField}".`);
    }
    if (answerIds.has(row.answer_id)) {
      throw new Error(`Row ${rowIndex + 2} repeats answer_id "${row.answer_id}".`);
    }
    answerIds.add(row.answer_id);

    return row;
  });
}
