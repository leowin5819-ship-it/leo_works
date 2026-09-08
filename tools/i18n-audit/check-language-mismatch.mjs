#!/usr/bin/env node
/**
 * SmileToon 다국어 표기 오류 점검 스크립트
 *
 * 각 언어 페이지를 열어 화면에 실제로 보이는 텍스트를 수집한 뒤,
 *  (1) 해당 언어에 쓰이지 않는 문자 체계(한글/가나/한자/키릴/태국/아랍 등)
 *  (2) 영어 페이지와 문자열이 완전히 동일한 항목(= 번역 누락 의심)
 *  (3) 라틴 문자 언어에서 영어 UI 단어가 그대로 남은 항목
 * 을 찾아 언어별 리포트로 정리한다.
 *
 * 사용법:
 *   npm i -D playwright && npx playwright install chromium
 *   node tools/i18n-audit/check-language-mismatch.mjs
 *   node tools/i18n-audit/check-language-mismatch.mjs --locales=es,pt --paths=/,/ranking
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import {
  BASE_URL, PATHS, BASE_LOCALE, SCRIPTS, LOCALES,
  DENY_SELECTORS, ALLOWLIST, ENGLISH_HINTS,
} from './audit.config.mjs';

const argv = Object.fromEntries(
  process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => {
    const [k, v = 'true'] = a.replace(/^--/, '').split('=');
    return [k, v];
  })
);

const targetLocales = argv.locales
  ? LOCALES.filter((l) => argv.locales.split(',').includes(l.code))
  : LOCALES;
const targetPaths = argv.paths ? argv.paths.split(',') : PATHS;
const OUT_DIR = argv.out || 'tools/i18n-audit/reports';

const normalize = (s) => s.replace(/\s+/g, ' ').trim();
const isAllowlisted = (s) => ALLOWLIST.some((w) => w.toLowerCase() === s.toLowerCase());
const hasLetters = (s) => /[\p{L}]/u.test(s);

function detectScripts(text) {
  return Object.entries(SCRIPTS)
    .filter(([, re]) => re.test(text))
    .map(([name]) => name);
}

/** 페이지에서 사용자에게 보이는 텍스트를 위치 정보와 함께 수집 */
async function collectTexts(page, denySelectors) {
  return page.evaluate((deny) => {
    const cssPath = (el) => {
      const parts = [];
      let node = el;
      while (node && node.nodeType === 1 && parts.length < 4) {
        let part = node.tagName.toLowerCase();
        if (node.id) { parts.unshift(`${part}#${node.id}`); break; }
        const cls = (node.className && typeof node.className === 'string')
          ? node.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
        if (cls) part += `.${cls}`;
        parts.unshift(part);
        node = node.parentElement;
      }
      return parts.join(' > ');
    };
    const zoneOf = (el) => {
      if (el.closest('header')) return 'header';
      if (el.closest('nav')) return 'nav';
      if (el.closest('footer')) return 'footer';
      if (el.closest('[role="dialog"], dialog')) return 'modal';
      return 'body';
    };
    const denied = (el) => deny.some((sel) => { try { return el.closest(sel); } catch { return false; } });

    const out = [];
    const seen = new Set();
    const push = (el, text, kind) => {
      const t = (text || '').replace(/\s+/g, ' ').trim();
      if (!t || t.length > 200) return;
      const key = `${kind}|${t}|${cssPath(el)}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ text: t, kind, selector: cssPath(el), zone: zoneOf(el) });
    };

    for (const el of document.querySelectorAll('body *')) {
      if (denied(el)) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      // 텍스트 노드를 직접 가진 요소만 (부모 중복 방지)
      for (const node of el.childNodes) {
        if (node.nodeType === 3) push(el, node.nodeValue, 'text');
      }
      for (const attr of ['aria-label', 'placeholder', 'title', 'alt']) {
        const v = el.getAttribute?.(attr);
        if (v) push(el, v, attr);
      }
    }
    return out;
  }, denySelectors);
}

async function scrape(context, url) {
  const page = await context.newPage();
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(1500);
    return await collectTexts(page, DENY_SELECTORS);
  } catch (err) {
    return { error: String(err && err.message ? err.message : err) };
  } finally {
    await page.close();
  }
}

function analyze(locale, items, baseSet) {
  const findings = [];
  for (const item of items) {
    const t = item.text;
    if (!hasLetters(t) || isAllowlisted(t)) continue;

    // (1) 해당 언어에 쓰이지 않는 문자 체계
    const scripts = detectScripts(t).filter((s) => !locale.allow.includes(s));
    if (scripts.length) {
      findings.push({ ...item, type: '다른 문자 체계 노출', detail: scripts.join(', ') });
      continue;
    }
    // (2) 영어 페이지와 완전히 동일 = 번역 누락 의심
    if (locale.code !== BASE_LOCALE && baseSet.has(t.toLowerCase()) && /\s/.test(t)) {
      findings.push({ ...item, type: '번역 누락 의심(영어와 동일)', detail: `= ${BASE_LOCALE}` });
      continue;
    }
    // (3) 라틴 문자 언어에 영어 UI 단어 잔존
    if (locale.code !== BASE_LOCALE && locale.allow.join() === 'latin') {
      const m = t.match(ENGLISH_HINTS);
      if (m) findings.push({ ...item, type: '영어 잔존 의심', detail: `"${m[0]}"` });
    }
  }
  return findings;
}

function toMarkdown(results) {
  const lines = [];
  lines.push('# SmileToon 언어별 표기 오류 점검 리포트', '');
  lines.push(`- 대상: ${BASE_URL}`);
  lines.push(`- 점검 일시: ${new Date().toISOString()}`);
  lines.push(`- 점검 페이지: ${targetPaths.join(', ')}`, '');
  lines.push('## 요약', '', '| 언어 | 오류 건수 | 다른 문자 체계 | 번역 누락 의심 | 영어 잔존 의심 |', '| --- | --- | --- | --- | --- |');
  for (const r of results) {
    const c = (t) => r.findings.filter((f) => f.type.startsWith(t)).length;
    lines.push(`| ${r.label} (${r.code}) | ${r.findings.length} | ${c('다른 문자')} | ${c('번역 누락')} | ${c('영어 잔존')} |`);
  }
  for (const r of results) {
    lines.push('', `## ${r.label} (${r.code})`, '');
    if (r.errors.length) lines.push(...r.errors.map((e) => `> ⚠️ ${e}`), '');
    if (!r.findings.length) { lines.push('발견된 항목 없음.', ''); continue; }
    lines.push('| 페이지 | 영역 | 유형 | 노출 텍스트 | 비고 | 위치 |', '| --- | --- | --- | --- | --- | --- |');
    for (const f of r.findings) {
      const esc = (s) => String(s).replace(/\|/g, '\\|');
      lines.push(`| ${esc(f.path)} | ${f.zone} | ${f.type} | ${esc(f.text)} | ${esc(f.detail)} | \`${esc(f.selector)}\` |`);
    }
  }
  return lines.join('\n');
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

  // 기준 언어(영어) 문자열 수집
  const baseByPath = new Map();
  for (const p of targetPaths) {
    const url = `${BASE_URL}/${BASE_LOCALE}${p}`.replace(/([^:])\/\//g, '$1/');
    const res = await scrape(context, url);
    baseByPath.set(p, Array.isArray(res) ? new Set(res.map((i) => i.text.toLowerCase())) : new Set());
    console.log(`[base] ${url} -> ${Array.isArray(res) ? res.length : 'ERROR'}`);
  }

  const results = [];
  for (const locale of targetLocales) {
    const findings = [];
    const errors = [];
    for (const p of targetPaths) {
      const url = `${BASE_URL}${locale.prefix}${p}`.replace(/([^:])\/\//g, '$1/');
      const res = await scrape(context, url);
      if (!Array.isArray(res)) { errors.push(`${url} 접근 실패: ${res.error}`); continue; }
      const found = analyze(locale, res.map((i) => ({ ...i, text: normalize(i.text) })), baseByPath.get(p));
      findings.push(...found.map((f) => ({ ...f, path: p })));
      console.log(`[${locale.code}] ${url} -> ${res.length} texts, ${found.length} findings`);
    }
    results.push({ ...locale, findings, errors });
  }

  await browser.close();
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(`${OUT_DIR}/i18n-report.md`, toMarkdown(results), 'utf8');
  writeFileSync(`${OUT_DIR}/i18n-report.json`, JSON.stringify(results, null, 2), 'utf8');
  console.log(`\n리포트 생성 완료: ${OUT_DIR}/i18n-report.md`);
})();
