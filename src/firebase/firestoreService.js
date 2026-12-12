import { 
    doc, 
    setDoc, 
    getDoc,
    getDocFromServer,
    collection, 
    addDoc, 
    getDocs,
    getDocsFromServer,
    updateDoc, 
    deleteDoc,
    query,
    runTransaction,
    where,
    writeBatch
} from 'firebase/firestore';
import { db } from './firebaseConfig.js';
import { DONE_PROJECT_STATUSES } from '../utils/projectStatus.js';

const publicProfileFields = [
    'fullName', 'photoUrl', 'tagline', 'targetRole', 'bio',
    'githubUrl', 'linkedinUrl', 'websiteUrl', 'coreLanguages', 'frameworks',
    'devTools', 'degree', 'institution', 'achievements', 'experience'
];

function publicProfileData(profile) {
    return Object.fromEntries(publicProfileFields
        .filter((field) => typeof profile[field] === 'string')
        .map((field) => [field, profile[field]]));
}

// Safety timeout margin for Firestore network handshakes
export function fetchWithTimeout(promise, ms = 20000) {
    let timeoutId;
    const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
            reject(new Error(`Firestore request timed out after ${ms} ms.`));
        }, ms);
    });
    return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
}

export async function saveProfile(userId, profileData) {
    if (!userId) return null;
    try {
        const docRef = doc(db, 'profiles', userId);
        const { isPublic, ...profileFields } = profileData;
        const data = { ...profileFields, updatedAt: new Date().toISOString() };
        const showcaseFields = publicProfileData(profileFields);
        const batch = writeBatch(db);
        batch.set(docRef, data, { merge: true });
        if (Object.keys(showcaseFields).length > 0) {
            batch.set(doc(db, 'publicPortfolios', userId), showcaseFields, { merge: true });
        }
        await batch.commit();
        return data;
    } catch (err) {
        console.error('Firestore saveProfile RAW ERROR:', err);
        throw err;
    }
}

export async function getPortfolioVisibility(userId) {
    const owner = doc(db, 'profiles', userId);
    const showcase = doc(db, 'publicPortfolios', userId);
    return runTransaction(db, async (transaction) => {
        const profile = (await transaction.get(owner)).data();
        if (profile?.isPublic !== true) return false;
        if (!(await transaction.get(showcase)).exists()) {
            transaction.set(showcase, publicProfileData(profile));
        }
        return true;
    });
}

export async function setPortfolioPublished(userId, isPublic) {
    const owner = doc(db, 'profiles', userId);
    if (!isPublic) {
        await setDoc(owner, { isPublic: false }, { merge: true });
        return;
    }

    await runTransaction(db, async (transaction) => {
        const profile = await transaction.get(owner);
        transaction.set(owner, { isPublic: true }, { merge: true });
        transaction.set(doc(db, 'publicPortfolios', userId), publicProfileData(profile.data() || {}));
    });
}

export async function getPublicPortfolio(userId) {
    const profile = await getDocFromServer(doc(db, 'publicPortfolios', userId));
    if (!profile.exists()) return null;

    const projects = await getDocsFromServer(query(
        collection(db, 'profiles', userId, 'projects'),
        where('status', 'in', DONE_PROJECT_STATUSES)
    ));
    return {
        profile: profile.data(),
        projects: projects.docs.map((project) => ({ ...project.data(), id: project.id }))
    };
}

export async function getProfile(userId) {
    if (!userId) return {};
    try {
        const docRef = doc(db, 'profiles', userId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data();
        }
    } catch (err) {
        console.error('Firestore getProfile RAW ERROR:', err, 'Code:', err.code, 'Message:', err.message);
        throw err; // Re-throw so caller/fetchWithTimeout catches the actual error
    }
    return {};
}

export async function saveProject(userId, projectData) {
    if (!userId) return null;
    try {
        const colRef = collection(db, 'profiles', userId, 'projects');
        const data = {
            ...projectData,
            createdAt: new Date().toISOString()
        };
        const docRef = await addDoc(colRef, data);
        return { id: docRef.id, ...data };
    } catch (err) {
        console.error('Firestore saveProject RAW ERROR:', err);
        throw err;
    }
}

export async function getProjects(userId) {
    if (!userId) return [];
    try {
        const colRef = collection(db, 'profiles', userId, 'projects');
        const snapshot = await getDocs(colRef);
        const projects = [];
        snapshot.forEach(docSnap => {
            projects.push({ id: docSnap.id, ...docSnap.data() });
        });
        return projects;
    } catch (err) {
        console.error('Firestore getProjects RAW ERROR:', err, 'Code:', err.code, 'Message:', err.message);
        throw err; // Re-throw so caller/fetchWithTimeout catches the actual error
    }
}

export async function updateProject(userId, projectData) {
    if (!userId || !projectData.id) return null;
    try {
        const docRef = doc(db, 'profiles', userId, 'projects', projectData.id);
        const { id, ...dataToUpdate } = projectData;
        await updateDoc(docRef, dataToUpdate);
        return { id, ...dataToUpdate };
    } catch (err) {
        console.error('Firestore updateProject RAW ERROR:', err);
        throw err;
    }
}

export async function deleteProject(userId, projectId) {
    if (!userId || !projectId) return false;
    try {
        const docRef = doc(db, 'profiles', userId, 'projects', projectId);
        await deleteDoc(docRef);
        return true;
    } catch (err) {
        console.error('Firestore deleteProject RAW ERROR:', err);
        throw err;
    }
}
