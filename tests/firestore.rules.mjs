import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { DONE_PROJECT_STATUSES } from '../src/utils/projectStatus.js';

let environment;
let guest;
let owner;

const projects = (db, user = 'owner') => collection(db, 'profiles', user, 'projects');
const doneProjects = (db, user) => query(projects(db, user), where('status', 'in', DONE_PROJECT_STATUSES));
const profile = (db, user = 'owner') => doc(db, 'profiles', user);
const showcase = (db, user = 'owner') => doc(db, 'publicPortfolios', user);

before(async () => {
  environment = await initializeTestEnvironment({
    projectId: 'demo-scaffold',
    firestore: { rules: await readFile(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
  guest = environment.unauthenticatedContext().firestore();
  owner = environment.authenticatedContext('owner').firestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([
      setDoc(profile(db), { isPublic: true, email: 'private@example.test' }),
      setDoc(showcase(db), { fullName: 'Public Author' }),
      setDoc(doc(projects(db), 'done'), { status: 'Done' }),
      setDoc(doc(projects(db), 'legacy'), { status: 'Completed' }),
      setDoc(doc(projects(db), 'draft'), { status: 'In Progress' }),
      setDoc(profile(db, 'default-private'), { fullName: 'Draft Author' }),
      setDoc(showcase(db, 'default-private'), { fullName: 'Draft Author' }),
    ]);
  });
});

after(() => environment?.cleanup());

test('public browsing permits only the published showcase and completed project query', async () => {
  await assertSucceeds(getDoc(showcase(guest)));
  const result = await assertSucceeds(getDocs(doneProjects(guest)));
  assert.deepEqual(result.docs.map((project) => project.id).sort(), ['done', 'legacy']);
  await assertFails(getDocs(projects(guest)));
  await assertFails(getDoc(doc(projects(guest), 'draft')));
  await assertFails(getDoc(profile(guest)));
  await assertFails(getDocs(collection(guest, 'publicPortfolios')));
});

test('unpublished and never-published profiles deny signed-out and other signed-in users', async () => {
  await assertSucceeds(updateDoc(profile(owner), { isPublic: false }));
  try {
    const visitor = environment.authenticatedContext('other').firestore();
    for (const reader of [guest, visitor]) {
      await assertFails(getDoc(showcase(reader)));
      await assertFails(getDocs(doneProjects(reader)));
      await assertFails(getDoc(showcase(reader, 'default-private')));
    }
    await assertSucceeds(getDoc(profile(owner)));
    await assertSucceeds(getDocs(projects(owner)));
  } finally {
    await assertSucceeds(updateDoc(profile(owner), { isPublic: true }));
  }
});

test('only the owner can write a public profile and private fields are rejected', async () => {
  const other = environment.authenticatedContext('other').firestore();
  await assertFails(setDoc(showcase(other), { fullName: 'Other' }));
  await assertFails(setDoc(showcase(owner), { fullName: 'Public Author', email: 'private@example.test' }));
  await assertSucceeds(setDoc(showcase(owner), { fullName: 'Public Author' }));
});
