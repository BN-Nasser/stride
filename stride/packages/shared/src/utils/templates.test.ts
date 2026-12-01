// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLATE_DRAFT_FIELDS,
  normalizeTemplateDraft,
  normalizeTemplate,
  normalizeTemplateMap,
  listTemplates,
  templateNameTaken,
  upsertTemplate,
  removeTemplate,
  renameTemplate,
  MAX_TEMPLATES,
} from './templates';

const NOW = 1733000000000;
let seq = 0;
const makeId = () => `tpl_test_${++seq}`;

test('draft keeps only whitelisted fields; synced-only and secret-looking fields are dropped', () => {
  const d = normalizeTemplateDraft({
    title: 'Weekly report',
    priority: 'high',
    tags: ['work', ' report '],
    estimateMin: 45,
    subtasks: [{ title: 'collect numbers' }, { title: 'write' }],
    note: 'use the Friday numbers',
    location: 'Office',
    repeat: 'weekly',
    reminderList: ['15m'],
    id: 'task_123',
    folderId: 'folder_1',
    pageId: 'page_9',
    done: true,
    createdAt: 123,
    completedOn: '2026-01-01',
    sectionId: 'sec_1',
    password: 'hunter2',
    token: 'abc',
  });
  assert.equal(d.title, 'Weekly report');
  assert.equal(d.priority, 'high');
  assert.deepEqual(d.tags, ['work', 'report']);
  assert.equal(d.estimateMin, 45);
  assert.deepEqual(d.subtasks, [{ title: 'collect numbers' }, { title: 'write' }]);
  assert.equal(d.note, 'use the Friday numbers');
  assert.equal(d.location, 'Office');
  assert.equal(d.repeat, 'weekly');
  assert.deepEqual(d.reminderList, ['15m']);
  for (const k of ['id', 'folderId', 'pageId', 'done', 'createdAt', 'completedOn', 'sectionId', 'password', 'token']) {
    assert.equal(Object.prototype.hasOwnProperty.call(d, k), false, `field ${k} must be dropped`);
  }
  for (const k of Object.keys(d)) assert.ok(TEMPLATE_DRAFT_FIELDS.includes(k), `unexpected field ${k}`);
});

test('draft rejects bad shapes without throwing', () => {
  assert.deepEqual(normalizeTemplateDraft(null), {});
  assert.deepEqual(normalizeTemplateDraft('x'), {});
  assert.deepEqual(normalizeTemplateDraft({ estimateMin: -5, tags: 'nope', subtasks: 'nope' }), {});
  assert.deepEqual(normalizeTemplateDraft({ estimateMin: 0 }), {});
});

test('template normalize requires id and name, clamps times', () => {
  assert.equal(normalizeTemplate(null, NOW), null);
  assert.equal(normalizeTemplate({ id: 'bad id!', name: 'x' }, NOW), null);
  assert.equal(normalizeTemplate({ id: 'tpl_a', name: '  ' }, NOW), null);
  const t = normalizeTemplate({ id: 'tpl_a', name: 'Morning', draft: { title: 'x' } }, NOW);
  assert.equal(t.createdAt, NOW);
  assert.equal(t.updatedAt, NOW);
});

test('map normalize drops entries whose key does not match the id', () => {
  const m = normalizeTemplateMap({ tpl_a: { id: 'tpl_b', name: 'x' }, tpl_c: { id: 'tpl_c', name: 'y' } }, NOW);
  assert.deepEqual(Object.keys(m), ['tpl_c']);
});

test('upsert inserts new and overwrites by name keeping id and createdAt', () => {
  let m = {};
  m = upsertTemplate(m, 'Morning', { title: 'v1' }, NOW, makeId);
  const first = Object.values(m)[0];
  assert.equal(first.draft.title, 'v1');
  m = upsertTemplate(m, 'morning', { title: 'v2' }, NOW + 1000, makeId);
  assert.equal(Object.keys(m).length, 1);
  const second = Object.values(m)[0];
  assert.equal(second.id, first.id);
  assert.equal(second.createdAt, first.createdAt);
  assert.equal(second.updatedAt, NOW + 1000);
  assert.equal(second.draft.title, 'v2');
  assert.equal(second.name, 'morning');
});

test('upsert evicts the oldest beyond MAX_TEMPLATES', () => {
  let m = {};
  for (let i = 0; i < MAX_TEMPLATES + 3; i++) m = upsertTemplate(m, `t${i}`, { title: 'x' }, NOW + i, makeId);
  assert.equal(Object.keys(m).length, MAX_TEMPLATES);
  assert.equal(templateNameTaken(m, 't0'), false, 'oldest evicted');
  assert.equal(templateNameTaken(m, `t${MAX_TEMPLATES + 2}`), true);
});

test('rename and remove work on clean maps only', () => {
  let m = upsertTemplate({}, 'a', { title: 'x' }, NOW, makeId);
  const id = Object.keys(m)[0];
  m = renameTemplate(m, id, 'b', NOW + 5);
  assert.equal(m[id].name, 'b');
  m = removeTemplate(m, id, NOW + 6);
  assert.equal(Object.keys(m).length, 0);
});

test('listTemplates sorts by name; templateNameTaken ignores case and self', () => {
  let m = upsertTemplate({}, 'b', {}, NOW, makeId);
  m = upsertTemplate(m, 'a', {}, NOW, makeId);
  assert.deepEqual(listTemplates(m).map((t) => t.name), ['a', 'b']);
  const idA = listTemplates(m)[0].id;
  assert.equal(templateNameTaken(m, 'A'), true);
  assert.equal(templateNameTaken(m, 'A', idA), false);
});
