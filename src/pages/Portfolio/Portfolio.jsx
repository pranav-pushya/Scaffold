import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useProfile } from '../../hooks/useProfile.js';
import { useTracker } from '../../hooks/useTracker.js';
import { getProfile, getProjects, fetchWithTimeout } from '../../firebase/firestoreService.js';
import './portfolio.css';

export default function Portfolio() {
  const { userId: routeUserId } = useParams();
  const { currentUser } = useAuth();
  const { profile: contextProfile, loadProfile } = useProfile();
  const { projects: contextProjects, loadProjects } = useTracker();

  const isPublicView = Boolean(routeUserId);
  const targetUserId = routeUserId || currentUser?.uid;

  const [publicProfile, setPublicProfile] = useState(null);
  const [publicProjects, setPublicProjects] = useState([]);
  const [isSyncing, setIsSyncing] = useState(true);
  const [statusNotice, setStatusNotice] = useState(null);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const profile = isPublicView ? publicProfile : contextProfile;
  const projects = isPublicView ? publicProjects : contextProjects;

  useEffect(() => {
    let isMounted = true;

    if (!targetUserId) {
      setIsSyncing(false);
      return;
    }

    setIsSyncing(true);
    setStatusNotice({ type: 'loading', text: 'Syncing portfolio showcase from Firestore...' });

    // 3s soft loading notice
    const slowTimer = setTimeout(() => {
      if (isMounted) {
        setStatusNotice({ type: 'warning', text: 'Still loading, this may take a moment on slow connections...' });
      }
    }, 3000);

    // 20s soft timeout notice
    const softTimeoutTimer = setTimeout(() => {
      if (isMounted) {
        setStatusNotice({ type: 'warning', text: 'Still establishing Firestore connection...' });
      }
    }, 20000);

    const syncPromise = isPublicView
      ? fetchWithTimeout(Promise.all([getProfile(targetUserId), getProjects(targetUserId)]), 15000).then(
          ([profData, projData]) => {
            if (isMounted) {
              setPublicProfile(profData || {});
              setPublicProjects(Array.isArray(projData) ? projData : []);
            }
          }
        )
      : Promise.all([loadProfile(targetUserId), loadProjects(targetUserId)]);

    syncPromise
      .then(() => {
        if (isMounted) {
          clearTimeout(slowTimer);
          clearTimeout(softTimeoutTimer);
          setIsSyncing(false);
          setStatusNotice(null);
        }
      })
      .catch((err) => {
        if (isMounted) {
          clearTimeout(slowTimer);
          clearTimeout(softTimeoutTimer);
          setIsSyncing(false);
          console.error('Portfolio sync error:', err);
          setStatusNotice({
            type: 'error',
            text: `⚠️ Unable to sync live portfolio data — ${err.message || err}.`
          });
        }
      });

    return () => {
      isMounted = false;
      clearTimeout(slowTimer);
      clearTimeout(softTimeoutTimer);
    };
  }, [targetUserId, isPublicView, loadProfile, loadProjects]);

  const handleCopyPublicLink = () => {
    if (!targetUserId) return;
    const url = `${window.location.origin}/u/${targetUserId}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url);
    }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  // Derived user details
  const fullName = profile?.fullName || (!isPublicView ? currentUser?.displayName : '') || 'Developer';
  const targetRole = profile?.targetRole || 'Software Engineer & Developer';
  const email = profile?.email || (!isPublicView ? currentUser?.email : '') || '';

  // Dynamic Open Graph & Meta Tags for Shareable Public Link
  useEffect(() => {
    const originalTitle = document.title;
    const metaTitle = `${fullName} — ${targetRole} | Portfolio`;
    const metaDescription =
      profile?.tagline ||
      profile?.bio ||
      `Professional developer portfolio and career record of ${fullName}, ${targetRole}.`;
    const metaImage = profile?.photoUrl || '';

    document.title = metaTitle;

    const setMetaTag = (attr, key, content) => {
      if (!content) return;
      let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    setMetaTag('property', 'og:title', metaTitle);
    setMetaTag('property', 'og:description', metaDescription);
    setMetaTag('property', 'og:type', 'website');
    if (metaImage) {
      setMetaTag('property', 'og:image', metaImage);
    }

    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', metaTitle);
    setMetaTag('name', 'twitter:description', metaDescription);
    if (metaImage) {
      setMetaTag('name', 'twitter:image', metaImage);
    }

    return () => {
      document.title = originalTitle;
    };
  }, [fullName, targetRole, profile?.tagline, profile?.bio, profile?.photoUrl]);

  // Technical skills - memoized string splitting so re-renders (e.g. lightbox toggle, timer ticks) don't re-parse strings
  const { coreLangs, frameworks, devTools } = useMemo(() => {
    const parseList = (str) =>
      str ? str.split(',').map((s) => s.trim()).filter(Boolean) : [];
    return {
      coreLangs: parseList(profile?.coreLanguages),
      frameworks: parseList(profile?.frameworks),
      devTools: parseList(profile?.devTools),
    };
  }, [profile?.coreLanguages, profile?.frameworks, profile?.devTools]);

  const projectList = useMemo(() => (Array.isArray(projects) ? projects : []), [projects]);

  // Public route guards: private portfolio or nonexistent profile
  if (isPublicView && !isSyncing) {
    if (profile?.isPublic === false && currentUser?.uid !== routeUserId) {
      return (
        <div className="portfolio-wrapper">
          <div className="portfolio-container">
            <div className="portfolio-section-card text-center py-14 space-y-4">
              <i className="fas fa-lock text-4xl text-amber-400"></i>
              <h2 className="font-display font-bold text-2xl" style={{ color: 'var(--fg)' }}>
                This Portfolio is Private
              </h2>
              <p className="text-xs text-muted font-mono max-w-md mx-auto">
                The developer has set their Scaffold showcase to private draft mode.
              </p>
              <Link to="/" className="btn-secondary text-xs px-4 py-2 inline-flex items-center gap-2">
                <i className="fas fa-home"></i> Return to Scaffold Home
              </Link>
            </div>
          </div>
        </div>
      );
    }

    if (!statusNotice && (!profile || Object.keys(profile).length === 0) && projectList.length === 0) {
      return (
        <div className="portfolio-wrapper">
          <div className="portfolio-container">
            <div className="portfolio-section-card text-center py-14 space-y-4">
              <i className="fas fa-user-slash text-4xl text-muted"></i>
              <h2 className="font-display font-bold text-2xl" style={{ color: 'var(--fg)' }}>
                Developer Portfolio Not Found
              </h2>
              <p className="text-xs text-muted font-mono max-w-md mx-auto">
                No public developer record exists for ID <span className="text-emerald-400">{routeUserId}</span>.
              </p>
              <Link to="/" className="btn-primary text-xs px-4 py-2 inline-flex items-center gap-2" style={{ background: '#10b981', color: '#fff' }}>
                <i className="fas fa-home"></i> Go Home
              </Link>
            </div>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="portfolio-wrapper">
      <div className="portfolio-container">
        {/* Async Loading / Connection Error Status Indicator */}
        {statusNotice && (
          <div
            id="portfolioDataStatus"
            className="mb-6 p-3 rounded-lg border font-mono text-xs"
            style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
          >
            {statusNotice.type === 'loading' && (
              <span className="text-emerald-500">
                <i className="fas fa-circle-notch fa-spin mr-1"></i> {statusNotice.text}
              </span>
            )}
            {statusNotice.type === 'warning' && (
              <span className="text-amber-400">
                <i className="fas fa-circle-notch fa-spin mr-1"></i> {statusNotice.text}
              </span>
            )}
            {statusNotice.type === 'error' && (
              <span className="text-amber-400">{statusNotice.text}</span>
            )}
          </div>
        )}

        {/* Hero Banner */}
        <div className="portfolio-hero-card">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="flex items-center gap-3 flex-wrap">
                {profile?.jobStatus && (
                  <span
                    id="portJobStatus"
                    className="tag"
                    style={{
                      background: 'rgba(16, 185, 129, 0.1)',
                      color: '#059669',
                      borderColor: 'rgba(16, 185, 129, 0.3)'
                    }}
                  >
                    {profile.jobStatus}
                  </span>
                )}
                {profile?.location && (
                  <span id="portLocation" className="text-xs font-mono text-muted">
                    <i className="fas fa-map-marker-alt text-amber-500 mr-1"></i>
                    {profile.location}
                  </span>
                )}
              </div>

              <h1 id="portFullName" className="font-display font-extrabold text-4xl" style={{ color: 'var(--fg)' }}>
                {fullName}
              </h1>
              <h2 id="portTargetRole" className="font-mono text-lg font-bold text-emerald-500">
                {targetRole}
              </h2>
              {profile?.tagline && (
                <p id="portTagline" className="text-sm text-muted leading-relaxed">
                  {profile.tagline}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full md:w-auto justify-between md:justify-end">
              {!isPublicView && targetUserId && (
                <button
                  type="button"
                  onClick={handleCopyPublicLink}
                  className="btn-secondary text-xs px-3.5 py-2.5 rounded-xl inline-flex items-center gap-2 font-mono font-bold transition-all"
                  title="Copy public shareable portfolio URL"
                >
                  <i className={`fas ${linkCopied ? 'fa-check text-emerald-400' : 'fa-share-nodes'}`}></i>
                  <span>{linkCopied ? 'Link Copied!' : 'Share Public URL'}</span>
                </button>
              )}
              {!isPublicView && (
                <Link
                  to="/resume"
                  className="btn-primary text-xs px-4 py-2.5 rounded-xl inline-flex items-center gap-2 font-mono font-bold shadow-md hover:scale-105 transition-all"
                  style={{ background: '#10b981', color: '#fff' }}
                  title="View and download printable ATS resume"
                >
                  <i className="fas fa-file-download"></i> Download Resume
                </Link>
              )}
              <div id="portPhotoBox">
                {profile?.photoUrl ? (
                  <div
                    id="portPhotoClickBox"
                    className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 border-emerald-500/40 shrink-0 shadow-lg cursor-pointer group relative transition-transform duration-200 hover:scale-105 hover:border-emerald-400"
                    title="Click to view full photo"
                    onClick={() => setPhotoModalOpen(true)}
                  >
                    <img src={profile.photoUrl} alt={fullName} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-base">
                      <i className="fas fa-search-plus"></i>
                    </div>
                  </div>
                ) : (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <i className="fas fa-user-code text-4xl text-emerald-500"></i>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Social & Contact Links - Prominent Clickable Buttons near top */}
          <div
            id="portSocialLinks"
            className="flex items-center gap-2.5 flex-wrap pt-5 mt-5 border-t font-mono text-xs"
            style={{ borderColor: 'var(--border)' }}
          >
            {email && (
              <a
                href={`mailto:${email}`}
                className="btn-secondary text-xs px-3 py-2 rounded-lg flex items-center gap-2 transition-all hover:border-emerald-500 hover:text-emerald-400"
                style={{ background: 'var(--bg)', borderColor: 'var(--border-strong)' }}
              >
                <i className="fas fa-envelope text-emerald-500"></i>
                <span>{email}</span>
              </a>
            )}
            {profile?.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs px-3 py-2 rounded-lg flex items-center gap-2 transition-all hover:border-emerald-500 hover:text-emerald-400"
                style={{ background: 'var(--bg)', borderColor: 'var(--border-strong)' }}
              >
                <i className="fab fa-github"></i>
                <span>GitHub ↗</span>
              </a>
            )}
            {profile?.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs px-3 py-2 rounded-lg flex items-center gap-2 transition-all hover:border-blue-500 hover:text-blue-400"
                style={{ background: 'var(--bg)', borderColor: 'var(--border-strong)' }}
              >
                <i className="fab fa-linkedin text-blue-500"></i>
                <span>LinkedIn ↗</span>
              </a>
            )}
            {profile?.websiteUrl && (
              <a
                href={profile.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs px-3 py-2 rounded-lg flex items-center gap-2 transition-all hover:border-cyan-500 hover:text-cyan-400"
                style={{ background: 'var(--bg)', borderColor: 'var(--border-strong)' }}
              >
                <i className="fas fa-globe text-cyan-500"></i>
                <span>Website ↗</span>
              </a>
            )}
            {profile?.phone && (
              <a
                href={`tel:${profile.phone}`}
                className="btn-secondary text-xs px-3 py-2 rounded-lg flex items-center gap-2 transition-all hover:border-amber-500 hover:text-amber-400"
                style={{ background: 'var(--bg)', borderColor: 'var(--border-strong)' }}
              >
                <i className="fas fa-phone text-amber-500"></i>
                <span>{profile.phone}</span>
              </a>
            )}
          </div>
        </div>

        {/* Brief About & Professional Summary (Placed above Featured Projects) */}
        <div id="portAboutSection" className="portfolio-section-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-xl flex items-center gap-2" style={{ color: 'var(--fg)' }}>
              <i className="fas fa-user-check text-emerald-500"></i> About &amp; Professional Summary
            </h3>
            {profile?.expLevel && (
              <span
                className="tag text-[10px]"
                style={{
                  background: 'rgba(16, 185, 129, 0.1)',
                  color: '#059669',
                  borderColor: 'rgba(16, 185, 129, 0.3)'
                }}
              >
                {profile.expLevel}
              </span>
            )}
          </div>

          <div className="p-4 rounded-xl border space-y-2.5" style={{ background: 'rgba(var(--accent-rgb), 0.02)', borderColor: 'var(--border)' }}>
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-500">
              {targetRole}
            </div>
            <p className="text-sm font-medium leading-relaxed" style={{ color: 'var(--fg-dim)' }}>
              {profile?.tagline || `${fullName} is a dedicated ${targetRole} focused on building scalable, reliable software systems.`}
            </p>
            {profile?.bio && (
              <p id="portBioText" className="text-xs text-muted leading-relaxed whitespace-pre-line border-t pt-2.5" style={{ borderColor: 'var(--border)' }}>
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        {/* Featured Projects (Case-Study Format) */}
        <div className="portfolio-section-card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-display font-bold text-xl flex items-center gap-2" style={{ color: 'var(--fg)' }}>
              <i className="fas fa-folder-open text-emerald-500"></i> Featured Projects (
              <span id="portProjectCount">{projectList.length}</span>)
            </h3>
            {!isPublicView && (
              <Link to="/tracker" className="btn-secondary text-xs px-3 py-1.5">
                <i className="fas fa-tasks mr-1"></i> Manage in Tracker
              </Link>
            )}
          </div>

          <div id="portProjectsGrid">
            {isSyncing && projectList.length === 0 ? (
              <div
                className="text-center py-10 border border-dashed rounded-xl"
                style={{ borderColor: 'var(--border)' }}
              >
                <i className="fas fa-circle-notch fa-spin text-2xl text-emerald-500 mb-3"></i>
                <p className="text-xs text-muted">Syncing project portfolio...</p>
              </div>
            ) : projectList.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6">
                {projectList.map((p) => {
                  const pTags = (p.techStack || p.tech || '')
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean);

                  const problemSolved = p.description || p.problem || 'Engineered to solve key developer workflow friction and automate data tracking.';

                  return (
                    <div key={p.id || p.title} className="portfolio-project-card space-y-3.5 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        {/* Header: Title + Status Badge */}
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display font-bold text-lg leading-snug" style={{ color: 'var(--fg)' }}>
                            {p.title || p.name || 'Untitled Project'}
                          </h4>
                          <span
                            className="tag text-[10px] shrink-0"
                            style={{
                              background:
                                p.status === 'Done'
                                  ? 'rgba(16, 185, 129, 0.1)'
                                  : p.status === 'In Progress'
                                  ? 'rgba(59, 130, 246, 0.1)'
                                  : 'rgba(107, 114, 128, 0.1)',
                              color:
                                p.status === 'Done'
                                  ? '#059669'
                                  : p.status === 'In Progress'
                                  ? '#2563eb'
                                  : '#6b7280',
                              borderColor:
                                p.status === 'Done'
                                  ? 'rgba(16, 185, 129, 0.3)'
                                  : p.status === 'In Progress'
                                  ? 'rgba(59, 130, 246, 0.3)'
                                  : 'rgba(107, 114, 128, 0.3)'
                            }}
                          >
                            {p.status || 'Active'}
                          </span>
                        </div>

                        {/* Case Study: One-line What Problem It Solves */}
                        <div className="p-2.5 rounded-lg border text-xs leading-relaxed" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
                          <span className="font-mono text-[10px] font-bold text-emerald-500 uppercase tracking-wider block mb-1">
                            <i className="fas fa-lightbulb text-[9px] mr-1"></i>Problem Solved
                          </span>
                          <p className="line-clamp-2 text-xs" style={{ color: 'var(--fg-dim)' }}>
                            {problemSolved}
                          </p>
                        </div>

                        {/* Tech Stack Tags */}
                        {pTags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {pTags.map((t, idx) => (
                              <span
                                key={idx}
                                className="tech-tag"
                                style={{ fontSize: '0.7rem', padding: '2px 7px' }}
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Action Links */}
                      <div className="flex items-center gap-3 text-xs font-mono pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                        {p.repoUrl ? (
                          <a
                            href={p.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover-link text-emerald-500 flex items-center gap-1"
                          >
                            <i className="fab fa-github text-xs"></i> Repo ↗
                          </a>
                        ) : (
                          <span className="text-muted text-[11px]">Private Repo</span>
                        )}
                        {p.deployUrl && (
                          <a
                            href={p.deployUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover-link text-cyan-400 flex items-center gap-1"
                          >
                            <i className="fas fa-external-link-alt text-[10px]"></i> Live Demo ↗
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                className="text-center py-10 border border-dashed rounded-xl"
                style={{ borderColor: 'var(--border)' }}
              >
                <i className="fas fa-project-diagram text-3xl text-muted mb-3"></i>
                <p className="text-sm text-muted mb-4">
                  {isPublicView ? 'No projects published in this portfolio yet.' : 'No projects logged in your Tracker yet.'}
                </p>
                {!isPublicView && (
                  <Link to="/tracker" className="btn-primary text-xs px-4 py-2">
                    Add Projects in Tracker
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Categorized Technical Competencies */}
        <div id="portSkillsSection" className="portfolio-section-card">
          <h3 className="font-display font-bold text-xl mb-6 flex items-center gap-2" style={{ color: 'var(--fg)' }}>
            <i className="fas fa-code text-emerald-500"></i> Technical Competencies
          </h3>

          <div id="portSkillsContainer" className="space-y-5">
            {isSyncing && !coreLangs.length && !frameworks.length && !devTools.length ? (
              <div className="text-xs text-muted font-mono italic">
                <i className="fas fa-circle-notch fa-spin mr-1 text-emerald-500"></i> Syncing technical competencies...
              </div>
            ) : coreLangs.length || frameworks.length || devTools.length ? (
              <>
                {coreLangs.length > 0 && (
                  <div>
                    <div className="font-mono text-xs text-muted mb-2 font-bold">CORE LANGUAGES &amp; FUNDAMENTALS</div>
                    <div className="flex flex-wrap gap-2">
                      {coreLangs.map((lang, idx) => (
                        <span key={idx} className="tech-tag">
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {frameworks.length > 0 && (
                  <div>
                    <div className="font-mono text-xs text-muted mb-2 font-bold">
                      FRAMEWORKS, LIBRARIES &amp; DATABASES
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {frameworks.map((fw, idx) => (
                        <span
                          key={idx}
                          className="tech-tag"
                          style={{ background: 'rgba(59, 130, 246, 0.12)', color: '#2563eb' }}
                        >
                          {fw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {devTools.length > 0 && (
                  <div>
                    <div className="font-mono text-xs text-muted mb-2 font-bold">
                      DEVELOPER TOOLS &amp; PLATFORMS
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {devTools.map((tool, idx) => (
                        <span
                          key={idx}
                          className="tech-tag"
                          style={{ background: 'rgba(168, 85, 247, 0.12)', color: '#9333ea' }}
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-xs text-muted font-mono italic">No skills listed yet in Profile OS.</div>
            )}
          </div>
        </div>

        {/* Work Experience */}
        {profile?.experience && (
          <div id="portExpSection" className="portfolio-section-card">
            <h3 className="font-display font-bold text-xl mb-4 flex items-center gap-2" style={{ color: 'var(--fg)' }}>
              <i className="fas fa-briefcase text-emerald-500"></i> Work Experience &amp; Past Roles
            </h3>
            <p id="portExpText" className="text-sm text-muted leading-relaxed whitespace-pre-line">
              {profile.experience}
            </p>
          </div>
        )}

        {/* Academic Credentials & Achievements */}
        {(profile?.degree || profile?.institution || profile?.achievements) && (
          <div id="portEduSection" className="portfolio-section-card">
            <h3 className="font-display font-bold text-xl mb-4 flex items-center gap-2" style={{ color: 'var(--fg)' }}>
              <i className="fas fa-graduation-cap text-emerald-500"></i> Education &amp; Achievements
            </h3>
            <div id="portEduContainer" className="space-y-4 font-mono text-sm">
              {(profile?.degree || profile?.institution) && (
                <div>
                  <div className="font-bold text-base" style={{ color: 'var(--fg)' }}>
                    {profile.degree || 'Degree'}
                  </div>
                  <div className="text-muted text-xs">
                    {profile.institution || 'University'}{' '}
                    {profile.gradYear ? `• Class of ${profile.gradYear}` : ''}{' '}
                    {profile.cgpa ? `(${profile.cgpa})` : ''}
                  </div>
                  {profile.coursework && (
                    <div className="text-xs text-muted pt-1">Coursework: {profile.coursework}</div>
                  )}
                  {profile.certifications && (
                    <div className="text-xs text-muted pt-1">Certifications: {profile.certifications}</div>
                  )}
                </div>
              )}

              {profile?.achievements && (
                <div className="pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                  <div className="font-bold text-xs text-muted mb-2">KEY ACHIEVEMENTS &amp; HONORS</div>
                  <p className="text-xs text-muted leading-relaxed whitespace-pre-line">
                    {profile.achievements}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom Navigation Bar */}
        {!isPublicView && (
          <div
            className="flex items-center justify-between flex-wrap gap-4 pt-4 border-t"
            style={{ borderColor: 'var(--border)' }}
          >
            <Link to="/profile" className="btn-secondary text-xs px-4 py-2.5">
              <i className="fas fa-user-edit mr-1"></i> Edit Profile Data
            </Link>
            <Link
              to="/resume"
              className="btn-primary text-xs px-5 py-2.5"
              style={{ background: '#10b981', color: '#fff' }}
            >
              <i className="fas fa-file-invoice mr-1"></i> Generate Printable ATS Resume →
            </Link>
          </div>
        )}
      </div>

      {/* Portfolio Photo Lightbox Modal */}
      {photoModalOpen && (
        <div
          id="portPhotoModal"
          className="fixed inset-0 w-screen h-screen z-[99999] flex items-center justify-center bg-black/80 backdrop-blur-md transition-all duration-300"
          onClick={() => setPhotoModalOpen(false)}
        >
          <div
            className="p-6 rounded-2xl max-w-md w-full mx-4 shadow-2xl border text-center relative space-y-4"
            style={{ background: 'var(--card)', borderColor: 'var(--border-strong)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              id="closePortPhotoModalBtn"
              className="absolute top-4 right-4 text-muted hover:text-white transition-colors text-lg"
              title="Close"
              onClick={() => setPhotoModalOpen(false)}
            >
              <i className="fas fa-times"></i>
            </button>
            <div className="flex justify-center my-2">
              <img
                id="portModalImage"
                src={profile?.photoUrl}
                alt="Full Profile Photo"
                className="max-w-full max-h-[60vh] rounded-xl border-2 border-emerald-500/40 object-cover shadow-2xl"
              />
            </div>
            <div className={`flex items-center ${isPublicView ? 'justify-end' : 'justify-between'} pt-2 border-t`} style={{ borderColor: 'var(--border)' }}>
              {!isPublicView && (
                <Link to="/profile" className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1">
                  <i className="fas fa-crop-alt"></i> Edit in Profile
                </Link>
              )}
              <button
                type="button"
                id="closePortPhotoModalBtn2"
                className="btn-primary text-xs px-4 py-1.5"
                style={{ background: '#10b981', color: '#fff' }}
                onClick={() => setPhotoModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
