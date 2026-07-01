#!/usr/bin/env node
// 구독 플랜용 토큰 usage 리포터.
// ECC 가 세션마다 남기는 ~/.claude/metrics/costs.jsonl 을 읽어
// "이번 세션" 과 "최근 7일(주간)" 토큰 사용량을 한 줄로 요약한다.
//
// 주의: 구독 rate-limit(세션 5시간창 / 주간)의 정확한 % 는 Claude Code 내부
// 지표라 훅에서 못 읽는다. 정확한 한도 대비 사용률은 `/usage` 명령으로 확인.
// 이 스크립트는 로그 기반 토큰 총량(근사치)만 보여준다.
//
// Stop 훅으로 쓰면 stdin 으로 { session_id } 가 들어와 "이번 세션" 을 특정한다.
// 인자로 실행하면 stdin 없이 가장 최근 세션을 "이번 세션" 으로 본다.

const fs = require('fs');
const os = require('os');
const path = require('path');

const LOG = path.join(os.homedir(), '.claude', 'metrics', 'costs.jsonl');

function readStdinSessionId() {
  try {
    const raw = fs.readFileSync(0, 'utf8');
    if (!raw.trim()) return null;
    const obj = JSON.parse(raw);
    return obj.session_id || null;
  } catch {
    return null;
  }
}

function loadRows() {
  try {
    return fs
      .readFileSync(LOG, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        try {
          return JSON.parse(line);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function totalOf(r) {
  return (
    (r.input_tokens || 0) +
    (r.output_tokens || 0) +
    (r.cache_write_tokens || 0) +
    (r.cache_read_tokens || 0)
  );
}

// 세션당 마지막(누적 최대) 행만 남겨 중복 합산을 막는다.
function dedupBySession(rows) {
  const map = new Map();
  for (const r of rows) {
    const cur = map.get(r.session_id);
    if (!cur || totalOf(r) >= totalOf(cur)) map.set(r.session_id, r);
  }
  return [...map.values()];
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function main() {
  const stdinSession = readStdinSessionId();
  const sessions = dedupBySession(loadRows());
  if (sessions.length === 0) {
    process.stdout.write('[usage] 기록 없음 (~/.claude/metrics/costs.jsonl 없음). 한도 대비 사용률은 /usage 로 확인하세요.\n');
    return;
  }

  sessions.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  const current =
    (stdinSession && sessions.find((s) => s.session_id === stdinSession)) || sessions[0];

  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  let wIn = 0;
  let wOut = 0;
  let wCache = 0;
  let wCount = 0;
  for (const s of sessions) {
    if (Date.parse(s.timestamp) >= weekAgo) {
      wIn += s.input_tokens || 0;
      wOut += s.output_tokens || 0;
      wCache += (s.cache_write_tokens || 0) + (s.cache_read_tokens || 0);
      wCount += 1;
    }
  }

  const cIn = current.input_tokens || 0;
  const cOut = current.output_tokens || 0;
  const cCache = (current.cache_write_tokens || 0) + (current.cache_read_tokens || 0);

  const line =
    `[usage] 이번 세션 — 입력 ${fmt(cIn)} · 출력 ${fmt(cOut)} · 캐시 ${fmt(cCache)} | ` +
    `최근 7일 — 세션 ${fmt(wCount)}개 · 입력 ${fmt(wIn)} · 출력 ${fmt(wOut)} · 캐시 ${fmt(wCache)} | ` +
    `정확한 한도 대비 사용률은 /usage`;

  process.stdout.write(line + '\n');
}

main();
